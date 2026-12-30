#!/usr/bin/env node
// Read-only diagnosis of a Claude Code / Codex setup. It never writes, and it never
// prints env values, tokens, headers, instruction files or parser errors (they quote content).
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, isAbsolute, join, normalize, resolve, sep } from "node:path";

const USAGE = `Usage: node checkup.mjs [--home DIR] [--json] [--help]

Read-only checkup of your Claude Code / Codex setup.
  --home DIR  inspect DIR instead of your home (ignores CLAUDE_CONFIG_DIR and CODEX_HOME)
  --json      machine-readable output
  --help      this text

Levels: ok, aviso (warning, worth fixing), info (context, your call).
Exit code: 0 when the checkup ran (whatever it found), 2 on wrong usage.`;

function fail(message) {
  console.error(`${message}\n\n${USAGE}`);
  process.exit(2);
}

const argv = process.argv.slice(2);
let homeArg;
let asJson = false;
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--help" || argv[i] === "-h") {
    console.log(USAGE);
    process.exit(0);
  } else if (argv[i] === "--json") asJson = true;
  else if (argv[i] === "--home") {
    homeArg = argv[++i];
    if (!homeArg || homeArg.startsWith("--")) fail("--home needs a directory");
  } else fail(`Unknown argument: ${argv[i]}`);
}
const home = resolve(homeArg ?? homedir());
if (!statSync(home, { throwIfNoEntry: false })?.isDirectory()) fail("--home is not a directory");

const envDir = (name) => (!homeArg && process.env[name] ? resolve(process.env[name]) : null);
const claudeDir = envDir("CLAUDE_CONFIG_DIR") ?? join(home, ".claude");
const codexDir = envDir("CODEX_HOME") ?? join(home, ".codex");
const claudeJsonPath = envDir("CLAUDE_CONFIG_DIR") ? join(claudeDir, ".claude.json") : join(home, ".claude.json");

function show(path) {
  const p = normalize(path);
  const short = p === home || p.startsWith(home + sep) ? "~" + p.slice(home.length) : p;
  return short.replace(/[\x00-\x1f\x7f-\x9f]/g, "?");
}
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const safeName = (s) => (/^[\w.:/[\]-]{1,80}$/.test(s) ? s : "(unprintable name)");

function readText(path) {
  try {
    if (!statSync(path).isFile()) return null; // a FIFO would block forever
    return readFileSync(path, "utf8").replace(/^\uFEFF/, "");
  } catch {
    return null;
  }
}

function readJson(path) {
  const text = readText(path);
  if (text === null) return { data: {}, problem: `${show(path)} is missing or unreadable` };
  try {
    const data = JSON.parse(text);
    if (isObject(data)) return { data };
  } catch {
    // the parser message quotes the file, so it is dropped on purpose
  }
  return { data: {}, problem: `${show(path)} is not a valid JSON object` };
}

const settings = readJson(join(claudeDir, "settings.json"));
const cfg = settings.data;
const overrides = isObject(cfg.skillOverrides) ? cfg.skillOverrides : {};

const ok = (found) => ({ level: "ok", found });
const info = (found, fix = "") => ({ level: "info", found, fix });
const warn = (found, fix) => ({ level: "aviso", found, fix });
const unread = (file) => info(`${file.problem}; not checked`);

function subagentCacheTtl() {
  if (settings.problem) return unread(settings);
  const env = isObject(cfg.env) ? cfg.env : {};
  const on = (name) => String(env[name]) === "1";
  // Claude Code's order: force 5m, the variable, the setting, enable 1h. Values other than 5m/1h are ignored.
  const [name, ttl] = (on("FORCE_PROMPT_CACHING_5M")
    ? []
    : [
        ["CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL", env.CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL],
        ["subagentPromptCacheTtl", cfg.subagentPromptCacheTtl],
        ["ENABLE_PROMPT_CACHING_1H", on("ENABLE_PROMPT_CACHING_1H") ? "1h" : ""],
      ]
  ).find(([, value]) => value === "5m" || value === "1h") ?? [];
  if (ttl !== "1h") return ok("settings.json does not ask for a 1h subagent cache (shell variables not checked)");
  return warn(
    `${name} asks for a 1h subagent cache`,
    (name === "ENABLE_PROMPT_CACHING_1H"
      ? 'Set "subagentPromptCacheTtl": "5m" in settings.json'
      : `Remove "${name}" from settings.json`) + ", unless your subagents often sit idle for more than 5 minutes.",
  );
}

// <root>/<name>/SKILL.md; dirent types are skipped so symlinked skill folders count.
function skillsIn(root) {
  let names;
  try {
    names = readdirSync(root);
  } catch {
    return [];
  }
  return names
    .filter((name) => name !== "synced")
    .map((name) => ({ name, text: readText(join(root, name, "SKILL.md")) }))
    .filter((skill) => skill.text !== null);
}

function syncedSkills() {
  const root = join(claudeDir, "skills", "synced");
  let accounts;
  try {
    accounts = readdirSync(root);
  } catch {
    return [];
  }
  return accounts.filter((a) => !a.startsWith(".")).flatMap((a) => skillsIn(join(root, a)));
}

function syncedSkillsCheck() {
  const count = syncedSkills().length;
  if (cfg.syncClaudeAiSkills === false) return ok("syncClaudeAiSkills is false");
  if (!count) return ok("no synced claude.ai skills on disk");
  if (settings.problem) return unread(settings);
  return info(
    `${count} skill(s) synced from claude.ai on disk and syncClaudeAiSkills is not false`,
    'If you do not use them in the terminal, set "syncClaudeAiSkills": false in your user settings.json (downloaded copies can be moved to a .trash folder).',
  );
}

// Codex's import rewrites "Claude Code"/"claude" to "Codex", so both collapse to one token.
function instructionLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/claude code|claude|codex/gi, "x").replace(/\s+/g, " ").trim().toLowerCase())
    .filter(Boolean);
}

function codexSyncOn() {
  let section = "";
  for (const line of (readText(join(codexDir, "config.toml")) ?? "").split(/\r?\n/)) {
    const header = line.match(/^\s*\[+([^[\]]+)\]+\s*(#.*)?$/);
    if (header) section = header[1].replace(/["'\s]/g, "");
    const entry = line.match(/^\s*["']?([\w.-]+)["']?\s*=\s*true\s*(#.*)?$/);
    if (!entry) continue;
    const key = section ? `${section}.${entry[1]}` : entry[1];
    if (key === "desktop.external-agent-import-sync-enabled") return true;
  }
  return false;
}

function agentsDuplicate() {
  const agentsPath = join(home, "AGENTS.md");
  const claudePath = join(claudeDir, "CLAUDE.md");
  const agents = readText(agentsPath);
  if (agents === null) return ok("no readable ~/AGENTS.md");
  const claudeMd = readText(claudePath);
  if (claudeMd === null) return ok("~/AGENTS.md exists, but there is no readable user CLAUDE.md to duplicate");
  // Renaming one of them would leave the other as a dangling link.
  if (realpathSync(agentsPath) === realpathSync(claudePath)) {
    return ok("~/AGENTS.md and the user CLAUDE.md are the same file through a symlink, keep both");
  }
  const plugins = cfg.pluginConfigs;
  const mode = (plugins?.["cc-plugin-agents-md@builtin"] ?? plugins?.["agents-md@builtin"])?.options?.instructionFiles;
  if (mode === "claude-md" || mode === "managed-only") return ok(`instructionFiles is ${mode}, so Claude Code does not read AGENTS.md`);
  const a = instructionLines(agents);
  const c = instructionLines(claudeMd);
  const shared = (from, to) => {
    const set = new Set(to);
    return from.length ? from.filter((line) => set.has(line)).length / from.length : 0;
  };
  if (shared(a, c) < 0.8 || shared(c, a) < 0.8) return ok("~/AGENTS.md differs from the user CLAUDE.md");
  if (["CLAUDE.md", "CLAUDE.local.md"].some((f) => existsSync(join(home, f)))) {
    return info("~/AGENTS.md is nearly a copy of the user CLAUDE.md, but a CLAUDE.md in your home stops it from loading by default");
  }
  const sync = codexSyncOn();
  return warn(
    `~/AGENTS.md is nearly a copy of the user CLAUDE.md (Codex desktop import sync: ${sync ? "on" : "not found"})`,
    "Check that ~/AGENTS.md has no rule of its own (other agents may read it too). " +
      (sync
        ? "Set external-agent-import-sync-enabled = false under [desktop] in the Codex config.toml, "
        : "If you use the Codex desktop app, look for external-agent-import-sync-enabled in its config.toml first, ") +
      "then rename ~/AGENTS.md to ~/AGENTS.md.bak.",
  );
}

function aiMemoryTransport() {
  const file = readJson(claudeJsonPath);
  if (file.problem) return unread(file);
  const servers = (owner) =>
    Object.entries(isObject(owner?.mcpServers) ? owner.mcpServers : {})
      .filter(([name, server]) => /ai[-_]?memory/i.test(name) && isObject(server))
      .map(([, server]) => server);
  const user = servers(file.data);
  // Local scope, the default of "claude mcp add": same file, under each project.
  const local = Object.values(isObject(file.data.projects) ? file.data.projects : {}).flatMap(servers);
  if (!user.length && !local.length) return ok("no ai-memory MCP server in the user's .claude.json");
  const sessionless = (s) =>
    ["http", "streamable-http", "sse"].includes(s.type) ||
    (s.url && !s.command) ||
    (Array.isArray(s.args) && s.args.some((a) => a === "--no-session-id" || /^mcp-remote(@|$)/.test(a)));
  const counts = [user, local].map((list) => list.filter(sessionless).length);
  if (!counts[0] && !counts[1]) return ok("ai-memory is not registered over plain HTTP");
  return warn(
    `ai-memory is registered without the session bridge (user scope: ${counts[0]}, project entries: ${counts[1]})`,
    "Preview: ai-memory install-mcp --client claude-code --session-aware. Repeat with --apply to write it. " +
      "Without --server-url <url> it can point a remote server at this machine, and a renamed entry needs --name <name>; add --auth-token if the server asks for one." +
      (counts[1] ? " A project entry wins over the user one: remove it in that project with claude mcp remove <name> -s local." : ""),
  );
}

function autoCompactWindow() {
  if (settings.problem) return unread(settings);
  const valid = (v) => v === "auto" || Number.isFinite(v);
  const global = cfg.autoCompactWindow;
  if (!valid(global)) return ok("no global autoCompactWindow to override");
  const winners = Object.entries(isObject(cfg.modelSettings) ? cfg.modelSettings : {})
    .filter(([, m]) => valid(m?.autoCompactWindow) && m.autoCompactWindow !== global)
    .map(([model, m]) => `${safeName(model)}=${m.autoCompactWindow}`);
  if (!winners.length) return ok("no modelSettings entry overrides the global autoCompactWindow");
  return info(
    `global autoCompactWindow=${global} does not apply to: ${winners.join(", ")}`,
    "Keep one of the two: edit modelSettings.<model>.autoCompactWindow or drop the global key.",
  );
}

// Words of the first simple command. "unsure" marks anything a shell would rewrite that we don't.
function shellWords(command) {
  const words = [];
  let word = null;
  let quote = "";
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (!quote && /[;|&<>()\r\n]/.test(ch)) break;
    if (!quote && /\s/.test(ch)) {
      if (word) words.push(word);
      word = null;
      continue;
    }
    word ??= { text: "", unsure: false };
    if (ch === quote) quote = "";
    else if (!quote && (ch === '"' || ch === "'")) quote = ch;
    else {
      const variable = quote !== "'" && command.slice(i).match(/^(\$HOME(?!\w)|\$\{HOME\})/);
      if (variable) {
        word.text += home;
        i += variable[0].length - 1;
        continue;
      }
      if (!quote && ch === "~" && !word.text && /^~([/\s]|$)/.test(command.slice(i))) {
        word.text = home;
        continue;
      }
      if (/[$`%]/.test(ch) || (!quote && /[*?[{]/.test(ch))) word.unsure = true;
      if (ch === "\\" && process.platform !== "win32") word.unsure = true;
      word.text += ch;
    }
  }
  if (word) words.push(word);
  return quote ? [] : words;
}

function checkable(word) {
  if (!word || word.unsure || !isAbsolute(word.text)) return false;
  // Git Bash style /c/... paths cannot be resolved from Node on Windows.
  return process.platform !== "win32" || /^([a-z]:|[\\/]{2})/i.test(word.text);
}

function missing(path) {
  try {
    statSync(path);
    return false;
  } catch (error) {
    // Windows runs "C:/x/node" as node.exe, but statSync does not add the extension.
    if (process.platform === "win32" && !/\.exe$/i.test(path)) return missing(`${path}.exe`);
    return error.code === "ENOENT" || error.code === "ENOTDIR";
  }
}

// The executable and, for interpreters, the script right after it (undefined when a flag comes first).
function scriptWords(hook) {
  const words = Array.isArray(hook.args)
    ? [hook.command, ...hook.args].map((a) => ({ text: String(a), unsure: String(a).includes("${") }))
    : shellWords(hook.command.trim());
  while (words.length && /^([A-Za-z_]\w*=|([\w/]*\/)?env$)/.test(words[0].text)) words.shift();
  if (!words.length) return [];
  const program = basename(words[0].text.replace(/\\/g, "/")).replace(/\.exe$/i, "").toLowerCase();
  if (/^(node|bun|python[\d.]*|py|bash|sh|zsh)$/.test(program)) {
    return [words[0], words[1]?.text.startsWith("-") ? undefined : words[1]];
  }
  if (/^(pwsh|powershell)$/.test(program)) {
    const flag = words.findIndex((w) => w.text.toLowerCase() === "-file");
    return [words[0], flag > 0 ? words[flag + 1] : undefined];
  }
  return [words[0]];
}

function hookScripts() {
  if (settings.problem) return unread(settings);
  if (cfg.disableAllHooks === true) return ok("disableAllHooks is true in settings.json, so its hooks do not run");
  const broken = new Set();
  let unverified = 0;
  for (const [event, groups] of Object.entries(isObject(cfg.hooks) ? cfg.hooks : {})) {
    for (const group of Array.isArray(groups) ? groups : []) {
      for (const hook of Array.isArray(group?.hooks) ? group.hooks : []) {
        if (typeof hook?.command !== "string") continue;
        const words = hook.shell === "powershell" && !Array.isArray(hook.args) ? [] : scriptWords(hook);
        if (!checkable(words.at(-1))) unverified++;
        for (const word of words) {
          if (!checkable(word) || !missing(word.text)) continue;
          // A whole command quoted as one word carries its arguments, maybe a token: keep only the start.
          broken.add(`${safeName(event)} -> ${show(word.text).replace(/[\s?=&#].*$/s, "...")}`);
        }
      }
    }
  }
  const rest = unverified ? ` (${unverified} hook(s) not verified: flags, variables, relative paths or compound commands)` : "";
  if (!broken.size) return ok(`no hook in settings.json points to a file known to be missing${rest}`);
  return warn(
    `hook(s) pointing to a missing file: ${[...broken].join("; ")}${rest}`,
    "Restore the file or remove that hook from settings.json.",
  );
}

// Length of description + when_to_use, capped like the skill listing (1,536 characters).
function descriptionLength(front) {
  let total = 0;
  let wanted = false;
  for (const line of front.split(/\r?\n/)) {
    const key = line.match(/^([\w-]+):\s*(.*)$/);
    if (key) wanted = key[1] === "description" || key[1] === "when_to_use";
    if (!wanted) continue;
    const value = (key ? key[2] : line).trim();
    if (!/^[>|][+-]?$/.test(value)) total += value.replace(/^["']|["']$/g, "").length + (key ? 0 : 1);
  }
  return Math.min(total, 1536);
}

function skillListing() {
  const synced = cfg.syncClaudeAiSkills === false ? [] : syncedSkills();
  const enabled = new Map();
  for (const skill of [...skillsIn(join(claudeDir, "skills")), ...synced]) {
    const front = skill.text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
    if (/^disable-model-invocation:\s*true\s*$/m.test(front)) continue; // leaves the context entirely
    const declared = front.match(/^name:(.*)$/m)?.[1].trim().replace(/^["']|["']$/g, "");
    const mode = overrides[skill.name] ?? overrides[declared] ?? "on";
    if (mode === "off" || mode === "user-invocable-only") continue;
    enabled.set(skill.name, mode === "name-only" ? 0 : descriptionLength(front));
  }
  if (!enabled.size) return ok("no user or synced skills enabled");
  const chars = [...enabled.values()].reduce((sum, n) => sum + n, 0);
  return info(
    `${enabled.size} user/synced skill(s) listed, ${chars} characters of descriptions (plugin, project and bundled skills not counted)` +
      (settings.problem ? `; ${settings.problem}, so skillOverrides was ignored` : ""),
    'Turn off the ones you do not use: "skillOverrides": { "<name>": "off" } in settings.json.',
  );
}

const CHECKS = [
  ["subagent-cache-ttl", subagentCacheTtl, "A 1h cache write costs 2x the input price, a 5m write 1.25x; subagents default to 5m."],
  ["synced-skills", syncedSkillsCheck, "Synced skills join the skill list of every terminal session; disableClaudeAiConnectors does not cover them."],
  ["agents-md-duplicate", agentsDuplicate, "Without a project CLAUDE.md, Claude Code also reads AGENTS.md, so the same rules enter the context twice."],
  ["ai-memory-transport", aiMemoryTransport, "Without the bridge no session id is sent, so calls without workspace/project can land in the wrong project."],
  ["auto-compact-window", autoCompactWindow, "modelSettings.<model>.autoCompactWindow wins over the global autoCompactWindow."],
  ["hook-scripts", hookScripts, "A hook whose script is gone fails every time its event fires."],
  ["skill-listing", skillListing, "Every listed skill adds its name and description to the context."],
];

const results = CHECKS.map(([id, check, why]) => {
  let result;
  try {
    result = check();
  } catch {
    result = info("this check could not run on this setup");
  }
  return { id, level: result.level, found: result.found, why, fix: result.fix ?? "" };
});

if (asJson) console.log(JSON.stringify({ checks: results }, null, 2));
else {
  console.log("muri-saver checkup (read-only, nothing was changed)");
  for (const r of results) {
    console.log(`\n[${r.level}] ${r.id}: ${r.found}`);
    if (r.level === "ok") continue;
    console.log(`  why: ${r.why}`);
    if (r.fix) console.log(`  fix: ${r.fix}`);
  }
}
