import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "checkup.mjs");
const temps = [];
after(() => temps.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

// files: { "relative/path": string | object }
function fakeHome(files = {}) {
  const home = mkdtempSync(join(tmpdir(), "checkup-"));
  temps.push(home);
  for (const [path, content] of Object.entries(files)) {
    const target = join(home, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, typeof content === "string" ? content : JSON.stringify(content));
  }
  return home;
}

const run = (args, env) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", env: env ?? process.env });

function checks(home) {
  const r = run(["--home", home, "--json"]);
  assert.equal(r.status, 0, r.stderr);
  return Object.fromEntries(JSON.parse(r.stdout).checks.map((c) => [c.id, c]));
}

const settings = (data) => checks(fakeHome({ ".claude/settings.json": data }));
const skill = (description, extra = "") => `---\nname: x\ndescription: ${description}\n${extra}---\nbody\n`;

test("usage: help exits 0, wrong usage exits 2", () => {
  assert.equal(run(["--help"]).status, 0);
  assert.equal(run(["--nope"]).status, 2);
  assert.equal(run(["--home"]).status, 2);
  assert.equal(run(["--home", join(tmpdir(), "checkup-does-not-exist")]).status, 2);
});

test("empty home and broken JSON still run", () => {
  const empty = checks(fakeHome());
  assert.equal(Object.keys(empty).length, 7);
  assert.equal(empty["subagent-cache-ttl"].level, "info");
  assert.equal(empty["ai-memory-transport"].level, "info");

  const broken = checks(fakeHome({ ".claude/settings.json": "{ nope", ".claude.json": "[1]" }));
  assert.equal(broken["hook-scripts"].level, "info");
  assert.match(broken["hook-scripts"].found, /not a valid JSON/);
  assert.equal(broken["ai-memory-transport"].level, "info");
});

test("subagent cache ttl", () => {
  assert.equal(settings({ subagentPromptCacheTtl: "1h" })["subagent-cache-ttl"].level, "aviso");
  assert.equal(settings({ subagentPromptCacheTtl: "5m" })["subagent-cache-ttl"].level, "ok");
  const withEnv = (env, ttl) => settings({ env, subagentPromptCacheTtl: ttl })["subagent-cache-ttl"].level;
  assert.equal(withEnv({ CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL: "1h" }, "5m"), "aviso");
  assert.equal(withEnv({ ENABLE_PROMPT_CACHING_1H: "1" }), "aviso");
  assert.equal(withEnv({ ENABLE_PROMPT_CACHING_1H: "1" }, "5m"), "ok");
  assert.equal(withEnv({ FORCE_PROMPT_CACHING_5M: "1" }, "1h"), "ok");
});

test("synced skills", () => {
  const files = { ".claude/skills/synced/account/pdf/SKILL.md": skill("Reads PDF") };
  assert.equal(checks(fakeHome({ ...files, ".claude/settings.json": {} }))["synced-skills"].level, "info");
  const off = checks(fakeHome({ ...files, ".claude/settings.json": { syncClaudeAiSkills: false } }));
  assert.equal(off["synced-skills"].level, "ok");
  assert.equal(off["skill-listing"].level, "ok");
  assert.equal(settings({})["synced-skills"].level, "ok");
});

test("AGENTS.md duplicate", () => {
  const rules = "# Rules for Claude Code\n\n- read ~/.claude/x\n- be brief\n- test it\n";
  const copy = rules.replace("Claude Code", "Codex").replace(".claude", ".Codex");
  const files = { ".claude/CLAUDE.md": rules, "AGENTS.md": copy };

  const on = checks(
    fakeHome({ ...files, ".codex/config.toml": "[desktop]\r\nexternal-agent-import-sync-enabled = true\r\n" }),
  )["agents-md-duplicate"];
  assert.equal(on.level, "aviso");
  assert.match(on.found, /sync: on/);
  assert.match(on.fix, /external-agent-import-sync-enabled = false/);

  const quoted = checks(
    fakeHome({ ...files, ".codex/config.toml": 'x = [\n  ["a"],\n]\n[ "desktop" ]\n"external-agent-import-sync-enabled" = true\n' }),
  )["agents-md-duplicate"];
  assert.match(quoted.found, /sync: on/);

  const claudeOnly = { pluginConfigs: { "cc-plugin-agents-md@builtin": { options: { instructionFiles: "claude-md" } } } };
  assert.equal(checks(fakeHome({ ...files, ".claude/settings.json": claudeOnly }))["agents-md-duplicate"].level, "ok");

  const otherSection = checks(
    fakeHome({ ...files, ".codex/config.toml": "[other]\nexternal-agent-import-sync-enabled = true\n" }),
  )["agents-md-duplicate"];
  assert.match(otherSection.found, /sync: not found/);

  const different = checks(fakeHome({ ".claude/CLAUDE.md": rules, "AGENTS.md": "# Other\n- something else\n" }));
  assert.equal(different["agents-md-duplicate"].level, "ok");
  assert.equal(checks(fakeHome({ ".claude/CLAUDE.md": rules }))["agents-md-duplicate"].level, "ok");
  assert.equal(checks(fakeHome({ ...files, "CLAUDE.md": "x" }))["agents-md-duplicate"].level, "info");
});

test("AGENTS.md: one file behind a symlink is not a duplicate", { skip: process.platform === "win32" }, () => {
  const home = fakeHome({ "AGENTS.md": "- be brief\n", ".claude/settings.json": {} });
  symlinkSync("../AGENTS.md", join(home, ".claude", "CLAUDE.md"));
  assert.equal(checks(home)["agents-md-duplicate"].level, "ok");
});

test("a FIFO in place of a file does not block", { skip: process.platform === "win32" }, () => {
  const home = fakeHome({ ".claude/x": "" });
  assert.equal(spawnSync("mkfifo", [join(home, ".claude", "settings.json")]).status, 0);
  const r = spawnSync(process.execPath, [SCRIPT, "--home", home], { encoding: "utf8", timeout: 20_000 });
  assert.equal(r.status, 0);
});

test("ai-memory transport", () => {
  const level = (server) => checks(fakeHome({ ".claude.json": { mcpServers: { "ai-memory": server } } }))["ai-memory-transport"].level;
  assert.equal(level({ type: "http", url: "http://127.0.0.1:1/mcp" }), "aviso");
  assert.equal(level({ type: "stdio", command: "ai-memory", args: ["mcp-bridge"] }), "ok");
  assert.equal(level({ command: "ai-memory", args: ["mcp-bridge", "--no-session-id"] }), "aviso");
  assert.equal(level({ command: "npx", args: ["mcp-remote", "http://127.0.0.1:1/mcp"] }), "aviso");

  const project = checks(
    fakeHome({ ".claude.json": { projects: { "/private/client-x": { mcpServers: { "ai-memory": { type: "http", url: "u" } } } } } }),
  )["ai-memory-transport"];
  assert.equal(project.level, "aviso");
  assert.match(project.found, /user scope: 0, project entries: 1/);
  assert.ok(!JSON.stringify(project).includes("client-x"));
});

test("auto compact window", () => {
  const of = (data) => settings(data)["auto-compact-window"];
  const hit = of({ autoCompactWindow: 250000, modelSettings: { "claude-opus-5-5": { autoCompactWindow: "auto" } } });
  assert.equal(hit.level, "info");
  assert.match(hit.found, /claude-opus-5-5=auto/);
  assert.equal(of({ autoCompactWindow: 250000, modelSettings: { m: { effortLevel: "high" } } }).level, "ok");
  assert.equal(of({ modelSettings: { m: { autoCompactWindow: "auto" } } }).level, "ok");
});

test("hook scripts: flags only files known to be missing", () => {
  const home = fakeHome({ "hooks/here.mjs": "", "my hooks/here.sh": "" });
  const hooksFor = (...hooks) => {
    mkdirSync(join(home, ".claude"), { recursive: true });
    writeFileSync(join(home, ".claude", "settings.json"), JSON.stringify({ hooks: { Stop: [{ hooks }] } }));
    return checks(home)["hook-scripts"];
  };
  const shell = (command) => ({ type: "command", command });
  const gone = join(home, "hooks", "gone.mjs");

  const fine = hooksFor(
    shell(`node "${join(home, "hooks", "here.mjs")}" --out /nope/output`),
    shell("node ~/hooks/here.mjs 2>/dev/null || true"),
    shell(`"${process.execPath.replace(/\.exe$/i, "")}" ~/hooks/here.mjs`), // Windows adds .exe itself
    shell('"$HOME/my hooks/here.sh" --data-dir /nope'),
    shell("node '$HOME/hooks/gone.mjs'"),
    shell('node "$CLAUDE_PROJECT_DIR/hooks/gone.mjs"'),
    shell("node hooks/gone.mjs"),
    shell('if [ -f /nope/a ]; then /nope/a; fi'),
    shell("bash -c '/nope/a b'"),
    shell("node ~/hooks/*.mjs"),
    shell("some-tool-on-path --x"),
    { type: "command", command: "node", args: ["${CLAUDE_PROJECT_DIR}/gone.js"] },
    { type: "prompt", prompt: "/nope/a" },
  );
  assert.equal(fine.level, "ok", fine.found);
  assert.match(fine.found, /8 hook\(s\) not verified/);

  for (const hook of [
    shell(`node "${gone}"`),
    shell("node ~/hooks/gone.mjs"),
    shell("python3 ${HOME}/hooks/gone.mjs"),
    shell(`MODE=x "${gone}" --flag`),
    shell("\n/usr/bin/env node ~/hooks/gone.mjs"),
    shell("python3.12 ~/hooks/gone.mjs"),
    { type: "command", command: "node", args: [gone] },
  ]) {
    const result = hooksFor(hook);
    assert.equal(result.level, "aviso", JSON.stringify(hook));
    assert.match(result.found, /Stop -> .*gone\.mjs/);
  }

  writeFileSync(
    join(home, ".claude", "settings.json"),
    JSON.stringify({ disableAllHooks: true, hooks: { Stop: [{ hooks: [shell(gone)] }] } }),
  );
  assert.equal(checks(home)["hook-scripts"].level, "ok");
});

test("skill listing counts only what reaches the list", () => {
  const found = checks(
    fakeHome({
      ".claude/settings.json": { skillOverrides: { b: "off", c: "name-only", body: "off" } },
      ".claude/skills/a/SKILL.md": skill("12345"),
      ".claude/skills/b/SKILL.md": skill("off"),
      ".claude/skills/c/SKILL.md": skill("name only"),
      ".claude/skills/d/SKILL.md": skill("manual", "disable-model-invocation: true\n"),
      ".claude/skills/e/SKILL.md": "---\ndescription: >-\n  abc\n  def\n---\nname: body\n",
    }),
  )["skill-listing"];
  assert.equal(found.level, "info");
  assert.match(found.found, /^3 user\/synced skill\(s\) listed, 13 characters/);
  assert.equal(settings({})["skill-listing"].level, "ok");
});

test("never leaks secrets and never writes", () => {
  const secret = "sk-PLANTED-SECRET-123";
  const home = fakeHome({
    ".claude/settings.json": {
      env: { API_KEY: secret },
      subagentPromptCacheTtl: "1h",
      autoCompactWindow: secret,
      hooks: { Stop: [{ hooks: [
        { type: "command", command: `TOKEN=${secret} node /nope/x.js --key ${secret}` },
        // a whole command in one word: the "path" carries the arguments
        { type: "command", command: `/nope/a --token ${secret}`, args: [] },
        { type: "command", command: `"$HOME/a.sh --token=${secret}"` },
        { type: "command", command: `node "$HOME/a.mjs?token=${secret}"` },
        { type: "command", command: "/nope/\u001b[2J" },
      ] }] },
    },
    ".claude.json": { mcpServers: { "ai-memory": { type: "http", url: `http://x/?t=${secret}`, headers: { a: secret } } } },
    ".claude/CLAUDE.md": `${secret}\n`,
    "AGENTS.md": `${secret}\n`,
    ".codex/config.toml": `token = "${secret}"\n`,
    ".claude/skills/a/SKILL.md": skill(secret),
  });
  const snapshot = () => readdirSync(home).map((n) => `${n}:${statSync(join(home, n)).mtimeMs}`).join();
  const before = snapshot();
  for (const args of [["--home", home], ["--home", home, "--json"]]) {
    const r = run(args);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!(r.stdout + r.stderr).includes("PLANTED"), r.stdout);
    assert.ok(!r.stdout.includes("\u001b"));
  }
  assert.equal(snapshot(), before);

  // a parser error would quote the file
  const bad = fakeHome({ ".claude/settings.json": `{"env": ${secret}`, ".claude.json": secret });
  assert.ok(!run(["--home", bad]).stdout.includes("PLANTED"));
});

test("without --home, CLAUDE_CONFIG_DIR is honored", () => {
  const home = fakeHome({ "other/settings.json": { subagentPromptCacheTtl: "1h" } });
  const env = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: join(home, "other"), CODEX_HOME: "" };
  const r = run(["--json"], env);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).checks[0].level, "aviso");
});
