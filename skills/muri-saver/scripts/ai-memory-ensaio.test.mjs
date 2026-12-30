// Runs the script as a process against a fake ai-memory binary and a tiny database created here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./ai-memory-ensaio.mjs', import.meta.url));
const sqlite = await import('node:sqlite').then((m) => m.DatabaseSync, () => null);
const skip = !sqlite ? 'needs node:sqlite (Node 22.13+)'
  : process.platform === 'win32' ? 'the fake binary is a shebang script, which Windows cannot spawn' : false;

const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

function fixture(t, { onServe = '', migration = 9, prepare = () => {}, tarArgs = ['.'] } = {}) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ensaio-test-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const src = path.join(dir, 'src');
  const tmp = path.join(dir, 'tmp');
  for (const d of [path.join(src, 'db'), path.join(src, 'wiki'), tmp]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(src, 'config.toml'), 'llm_provider = "real-provider"\n');
  if (sqlite) {
    const db = new sqlite(path.join(src, 'db/memory.sqlite'));
    db.exec(`create table pages(id); create table sessions(id); create table observations(id);
      create table refinery_schema_history(version integer);
      insert into pages values (1),(2); insert into sessions values (1); insert into observations values (1);
      insert into refinery_schema_history values (7);`);
    db.close();
  }
  prepare(src, dir);
  const backup = path.join(dir, 'b.tar.gz');
  assert.equal(spawnSync('tar', ['-czf', backup, ...tarArgs], { cwd: src }).status, 0);
  const seen = path.join(dir, 'seen.json');
  const bin = path.join(dir, 'fake-ai-memory');
  fs.writeFileSync(bin, `#!${process.execPath}
const fs = require('node:fs'), net = require('node:net'), { DatabaseSync } = require('node:sqlite');
const a = process.argv.slice(2), data = a[a.indexOf('--data-dir') + 1];
fs.writeFileSync(${JSON.stringify(seen)}, JSON.stringify({ a, data, pid: process.pid, env: process.env, config: fs.readFileSync(data + '/config.toml', 'utf8') }));
const db = new DatabaseSync(data + '/db/memory.sqlite');
db.exec('insert into refinery_schema_history values (${migration})');
${onServe}
db.close();
net.createServer().listen(Number(a[a.indexOf('--bind') + 1].split(':')[1]), '127.0.0.1');
`, { mode: 0o755 });
  const run = (port, ...extra) => spawnSync(process.execPath, [SCRIPT, '--backup', backup, '--bin', bin, '--port', String(port), ...extra],
    { encoding: 'utf8', timeout: 60_000, env: { ...process.env, TMPDIR: tmp, SOME_API_KEY: 'x', GH_TOKEN: 'x', AI_MEMORY_DATA_DIR: '/real' } });
  return { dir, tmp, run, seen: () => JSON.parse(fs.readFileSync(seen, 'utf8')), started: () => fs.existsSync(seen) };
}

test('passes on a clean migration, isolates the server and deletes the copy', { skip }, async (t) => {
  const f = fixture(t);
  const port = await freePort();
  const r = f.run(port);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /pages\s+2 -> 2/);
  assert.match(r.stdout, /schema\s+7 -> 9/);
  assert.match(r.stdout, /PASS: the copy migrated/);
  const s = f.seen();
  assert.ok(s.data.startsWith(f.tmp));
  assert.deepEqual(s.a.slice(2), ['serve', '--transport', 'http', '--bind', `127.0.0.1:${port}`, '--no-watcher']);
  assert.deepEqual(Object.keys(s.env).filter((k) => /_API_KEY$|_TOKEN$|^AI_MEMORY_/.test(k)), []);
  assert.ok(s.env.HOME.startsWith(f.tmp));
  assert.equal(s.config, `bind = "127.0.0.1:${port}"\nembedding_provider = "none"\n`);
  assert.throws(() => process.kill(s.pid, 0), { code: 'ESRCH' });
  assert.deepEqual(fs.readdirSync(f.tmp), []);
});

test('says so when the binary ran no migration', { skip }, async (t) => {
  const r = fixture(t, { migration: 7 }).run(await freePort());
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /NO MIGRATION RAN/);
});

test('fails when a wrapper leaves the server running', { skip }, async (t) => {
  // The parent starts the real listener detached and exits on SIGTERM, like a shell script without exec.
  const f = fixture(t, { onServe: `if (!process.env.INNER) {
    db.close();
    require('node:child_process').spawn(process.execPath, [__filename, ...a], { env: { ...process.env, INNER: '1' }, detached: true, stdio: 'ignore' });
    return setInterval(() => {}, 1000);
  }` });
  const r = f.run(await freePort());
  process.kill(f.seen().pid);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /still answers on port/);
});

test('fails when rows disappear, and --keep leaves the copy', { skip }, async (t) => {
  const f = fixture(t, { onServe: "db.exec('delete from pages where id = 1');" });
  const r = f.run(await freePort(), '--keep');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /pages\s+2 -> 1\s+LOWER/);
  const [kept] = fs.readdirSync(f.tmp);
  assert.match(fs.readFileSync(path.join(f.tmp, kept, 'data/config.toml.from-backup'), 'utf8'), /real-provider/);
});

test('fails with the server log when the binary dies, and still cleans up', { skip }, async (t) => {
  const f = fixture(t, { onServe: "console.error('migration exploded'); process.exit(3);" });
  const r = f.run(await freePort());
  assert.equal(r.status, 1);
  assert.match(r.stderr, /code 3[\s\S]*migration exploded/);
  assert.deepEqual(fs.readdirSync(f.tmp), []);
});

test('refuses archives that could write outside the folder', { skip }, async (t) => {
  const cases = {
    'unsafe path': { prepare: (_, dir) => fs.writeFileSync(path.join(dir, 'evil'), 'x'), tarArgs: ['-P', '.', '../evil'] },
    'unsafe path /': { tarArgs: ['-P', '.', SCRIPT] },
    'not a file or directory': { prepare: (src) => fs.symlinkSync('/', path.join(src, 'wiki/link')) },
  };
  for (const [message, options] of Object.entries(cases)) {
    const f = fixture(t, options);
    const r = f.run(await freePort());
    assert.equal(r.status, 1);
    assert.ok(r.stderr.includes(message), r.stderr);
    assert.equal(f.started(), false);
    assert.deepEqual(fs.readdirSync(f.tmp), []);
  }
});

test('refuses a port taken on 0.0.0.0', { skip }, async (t) => {
  const server = net.createServer();
  await new Promise((r) => server.listen(0, '0.0.0.0', r));
  t.after(() => server.close());
  const f = fixture(t);
  const r = f.run(server.address().port);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /in use/);
  assert.equal(f.started(), false);
});

test('refuses the live port, a busy port and missing arguments', async (t) => {
  const cli = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { encoding: 'utf8' });
  const files = ['--backup', SCRIPT, '--bin', SCRIPT];
  assert.equal(cli('--help').status, 0);
  const server = net.createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  for (const [args, message] of [
    [[], /usage:/],
    [[...files, '--port', '49374'], /live server/],
    [[...files, '--port', '80x'], /invalid port/],
    [[...files, '--port', String(server.address().port)], /in use/],
    [['--backup', `${SCRIPT}.nope`, '--bin', SCRIPT], /file not found/],
  ]) {
    const r = cli(...args);
    assert.equal(r.status, 1);
    assert.match(r.stderr, message);
  }
});
