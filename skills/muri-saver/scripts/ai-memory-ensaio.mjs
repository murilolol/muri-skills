#!/usr/bin/env node
// Rehearses an ai-memory upgrade on a throwaway copy extracted from a backup tarball.
// It never opens the real data directory. Runbook: ../references/ai-memory-upgrade.md
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const USAGE = 'usage: node ai-memory-ensaio.mjs --backup <ai-memory-backup.tar.gz> --bin <new ai-memory binary> [--port 49399] [--keep] [--help]';
const LIVE_PORT = 49374; // ai-memory's default port
const START_LIMIT_MS = 10 * 60_000; // shortcut: fixed limit, raise it if a huge store migrates slower than this
const STOP_LIMIT_MS = 30_000;
const COUNTS = {
  pages: 'select count(*) from pages',
  sessions: 'select count(*) from sessions',
  observations: 'select count(*) from observations',
  schema: 'select max(version) from refinery_schema_history',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const running = (p) => p && p.exitCode === null && p.signalCode === null;

let base, child, keep = false;
process.on('exit', () => {
  if (running(child)) child.kill('SIGKILL');
  if (!base) return;
  if (keep) return console.log(`kept: ${base} (private data, delete it when you are done)`);
  try {
    fs.rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch (e) {
    console.error(`could not delete ${base}: ${e.message}. It holds private data, delete it by hand.`);
    process.exitCode = 1;
  }
});
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGQUIT']) process.on(s, () => process.exit(1));

async function openSqlite() {
  try {
    const { DatabaseSync } = await import('node:sqlite');
    return (file, sql) => {
      const db = new DatabaseSync(file);
      try { return String(Object.values(db.prepare(sql).get())[0]); } finally { db.close(); }
    };
  } catch { /* Node without node:sqlite */ }
  const cli = (...args) => spawnSync('sqlite3', ['-init', os.devNull, '-batch', '-list', '-noheader', ...args], { encoding: 'utf8' });
  if (cli(':memory:', 'select 1').status !== 0) throw new Error('no SQLite reader: use Node 22.13+ or install the sqlite3 command');
  return (file, sql) => {
    const r = cli(file, sql);
    if (r.status !== 0) throw new Error(`sqlite3: ${r.stderr.trim()}`);
    return r.stdout.trim();
  };
}

// The archive goes in through stdin: GNU tar reads "C:\..." as a remote host.
function tar(archive, flags, cwd) {
  const fd = fs.openSync(archive, 'r');
  const r = spawnSync('tar', [flags, '-'], { cwd, stdio: [fd, 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: Infinity });
  fs.closeSync(fd);
  if (r.error || r.status !== 0) throw new Error(`tar ${flags} failed: ${r.error?.message ?? r.stderr.trim().slice(-500)}`);
  return r.stdout.split(/\r?\n/).filter(Boolean);
}

function extract(archive, dir) {
  const unsafe = tar(archive, '-tzf', dir).find((n) => /^([\\/]|[A-Za-z]:)/.test(n) || n.split(/[\\/]/).includes('..'));
  if (unsafe) throw new Error(`refusing the archive: unsafe path ${unsafe}`);
  // A backup holds only files and directories; a link could redirect a later entry outside the folder.
  const special = tar(archive, '-tvzf', dir).find((l) => !/^[-d]/.test(l));
  if (special) throw new Error(`refusing the archive: entry is not a file or directory: ${special}`);
  tar(archive, '-xzf', dir);
}

const portIsFree = (port) => new Promise((resolve) => {
  const s = net.createServer().once('error', () => resolve(false));
  s.listen(port, '127.0.0.1', () => s.close(() => resolve(true)));
});
const accepts = (port) => new Promise((resolve) => {
  const s = net.connect(port, '127.0.0.1');
  s.once('connect', () => { s.destroy(); resolve(true); }).once('error', () => resolve(false));
});

async function startAndStop(bin, data, port) {
  const logFile = path.join(base, 'serve.log');
  const home = path.join(base, 'home');
  fs.mkdirSync(home);
  const env = Object.fromEntries(Object.entries(process.env)
    .filter(([k]) => !/(_API_KEY|_TOKEN)$|^(AI_MEMORY|XDG)_/i.test(k) && !/^(HOME|USERPROFILE|APPDATA|LOCALAPPDATA)$/i.test(k)));
  Object.assign(env, { HOME: home, USERPROFILE: home, APPDATA: home, LOCALAPPDATA: home });
  const log = fs.openSync(logFile, 'w');
  child = spawn(bin, ['--data-dir', data, 'serve', '--transport', 'http', '--bind', `127.0.0.1:${port}`, '--no-watcher'],
    { env, cwd: base, stdio: ['ignore', log, log] });
  fs.closeSync(log);
  let spawnError;
  child.once('error', (e) => { spawnError = e; });
  const fail = (why) => new Error(`${why}\n--- end of the server log\n${fs.readFileSync(logFile, 'utf8').trim().split('\n').slice(-15).join('\n')}`);

  const limit = Date.now() + START_LIMIT_MS;
  for (;;) {
    const up = await accepts(port);
    if (spawnError) throw new Error(`could not run ${bin}: ${spawnError.message}`);
    if (!running(child)) throw fail(`the new binary exited before it was ready (${child.signalCode ?? `code ${child.exitCode}`})`);
    if (up) break;
    if (Date.now() > limit) throw fail(`port ${port} did not open in ${START_LIMIT_MS / 60_000} min`);
    await sleep(250);
  }
  child.kill('SIGTERM');
  const stopBy = Date.now() + STOP_LIMIT_MS;
  while (running(child) && Date.now() < stopBy) await sleep(100);
  if (running(child)) throw fail(`the new binary did not stop in ${STOP_LIMIT_MS / 1000}s`);
  // A wrapper script dies alone and leaves the real server behind.
  if (await accepts(port)) throw new Error(`something still answers on port ${port} after the stop: end that process and pass the real binary to --bin`);
}

async function main() {
  let opts;
  try {
    opts = parseArgs({ options: { backup: { type: 'string' }, bin: { type: 'string' }, port: { type: 'string', default: '49399' }, keep: { type: 'boolean', default: false }, help: { type: 'boolean', short: 'h' } } }).values;
  } catch (e) { throw new Error(`${e.message}\n${USAGE}`); }
  if (opts.help) { console.log(USAGE); return 0; }
  if (!opts.backup || !opts.bin) throw new Error(USAGE);
  const [backup, bin, port] = [path.resolve(opts.backup), path.resolve(opts.bin), Number(opts.port)];
  for (const f of [backup, bin]) if (!fs.statSync(f, { throwIfNoEntry: false })?.isFile()) throw new Error(`file not found: ${f}`);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error(`invalid port: ${opts.port}`);
  if (port === LIVE_PORT) throw new Error(`port ${LIVE_PORT} belongs to the live server, pick another one`);
  // On macOS the bind alone succeeds next to a listener on 0.0.0.0, and that server would pass for the new binary.
  if (await accepts(port) || !await portIsFree(port)) throw new Error(`port ${port} is in use, pick another one with --port`);
  const query = await openSqlite();

  keep = opts.keep;
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-memory-ensaio-'));
  const data = path.join(base, 'data');
  fs.mkdirSync(data);
  console.log(`extracting the backup into ${data}`);
  extract(backup, data);
  const db = path.join(data, 'db', 'memory.sqlite');
  if (!fs.existsSync(db)) throw new Error('the archive has no db/memory.sqlite, is it an "ai-memory backup" file?');

  // The real config may name LLM providers, webhooks and commands. Without "none", serve downloads an embedding model.
  const config = path.join(data, 'config.toml');
  if (fs.existsSync(config)) fs.renameSync(config, `${config}.from-backup`);
  fs.writeFileSync(config, `bind = "127.0.0.1:${port}"\nembedding_provider = "none"\n`);

  const count = () => Object.fromEntries(Object.entries(COUNTS).map(([k, sql]) => [k, Number(query(db, sql))]));
  const before = count();
  console.log(`starting the new binary on 127.0.0.1:${port} (migrations run now)`);
  await startAndStop(bin, data, port);
  const after = count();
  const check = query(db, 'pragma quick_check');

  let ok = check === 'ok';
  for (const k of Object.keys(COUNTS)) {
    const good = after[k] >= before[k];
    ok &&= good;
    console.log(`${k.padEnd(13)}${before[k]} -> ${after[k]}${good ? '' : '  LOWER THAN BEFORE'}`);
  }
  console.log(`quick_check  ${check}`);
  if (!ok) console.log('FAIL: do not upgrade the live data with this binary yet');
  else if (after.schema > before.schema) console.log('PASS: the copy migrated and nothing went missing');
  else console.log('PASS, BUT NO MIGRATION RAN: the schema did not change. Fine if this release has none; otherwise check --bin');
  return ok ? 0 : 1;
}

try {
  process.exitCode = await main();
} catch (e) {
  console.error(`FAIL: ${e.message}`);
  process.exitCode = 1;
}
