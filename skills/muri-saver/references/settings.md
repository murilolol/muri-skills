# Settings that change what every session costs

Checked 2026-12-30 against Claude Code 2.1.358. Keys and prices change:
confirm in the [settings reference](https://code.claude.com/docs/en/settings-reference)
and the [pricing page](https://platform.claude.com/docs/en/about-claude/pricing)
before relying on a value. Show the user the change, back up the file and edit
only when asked. `scripts/checkup.mjs` diagnoses without writing anything.

## `subagentPromptCacheTtl` (Claude Code)

- **Why**: requests outside the main conversation (subagents, workflows)
  default to a 5-minute cache. A 1-hour write is billed at
  2x the input price, a 5-minute write at 1.25x. `"1h"` only pays off if a
  subagent sits idle for more than 5 minutes.
- **How**: remove the key from `settings.json`, or set `"5m"`. The
  `CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL` environment variable wins over it.
- **Undo**: `"subagentPromptCacheTtl": "1h"`.

## `syncClaudeAiSkills` (Claude Code)

- **Why**: skills enabled on your claude.ai account are downloaded into
  terminal sessions and listed in every one of them.
  `disableClaudeAiConnectors` does not cover them.
- **How**: `"syncClaudeAiSkills": false` in `~/.claude/settings.json` (a value
  in a shared project `.claude/settings.json` is ignored). Already downloaded
  skills can be moved to a `.trash/` folder that Claude Code cleans up.
- **Undo**: remove the key.

## `skillOverrides` (Claude Code)

- **Why**: a newly installed skill starts on, and its description goes into
  the skill list.
- **How**: `"skillOverrides": { "<name>": "off" }`, or `"name-only"` to keep
  the name without the description; `/skills` does it from the menu. Plugin
  skills are managed in `/plugin` instead.
- **Undo**: remove the entry or set `"on"`.

## `autoCompactWindow` and `modelSettings` (Claude Code)

- **Why**: the window decides how large the context gets before compaction,
  and every turn re-reads it. `auto` is what the docs recommend (400k on
  current 1M models). `modelSettings.<model>.autoCompactWindow` (what
  `/autocompact` saves) wins over the top-level `autoCompactWindow` in the same
  file.
- **How**: drop an old top-level number to get the default, or set
  `modelSettings.<model>.autoCompactWindow` to `"auto"`. To compact earlier,
  `/autocompact 250k` (minimum 100k). The
  `CLAUDE_CODE_AUTO_COMPACT_WINDOW` environment variable wins over both.
- **Undo**: `/autocompact auto` clears the current model's saved size; restore
  the old key from your backup.
- **[kit]** `install.mjs --apply-compact` writes a per-plan number, only if you
  have no value of your own.

## Instructions loaded twice (`AGENTS.md`)

- **Why**: Claude Code reads `AGENTS.md` when there is no `CLAUDE.md` in the
  working folder or above it (`~/.claude/CLAUDE.md` does not count). The Codex
  desktop app, with `external-agent-import-sync-enabled = true`, copies
  `~/.claude/CLAUDE.md` to `~/AGENTS.md`, so the same rules load twice.
- **How**: in `~/.codex/config.toml`, under `[desktop]`, set
  `external-agent-import-sync-enabled = false`; then, after checking that
  `~/AGENTS.md` is only a copy, move it elsewhere.
- **Undo**: set it back to `true` and restore the file.

## ai-memory registered as `"type": "http"`

- **Why**: the HTTP entry in `~/.claude.json` sends no session id, so a call
  without `workspace`/`project` can land in the wrong project.
- **How**: preview with
  `ai-memory install-mcp --client claude-code --session-aware`, then repeat with
  `--apply`. It registers a stdio bridge (`ai-memory mcp-bridge --server-url ...`)
  and writes a backup of the config. It replaces the entry named `ai-memory` and,
  unless you configured another server, points it at this machine: for a remote or
  renamed entry add `--server-url <url> --name <name>`, plus `--auth-token` if the
  server asks for one (it is saved in the config file).
- **Undo**: the same command without `--session-aware`, or restore the backup.

## Updating global skills

`npx skills update -g` does not warn that a global copy was edited by hand.
Back up your edited skills and update one by name:
`npx skills update <name> -g`.
