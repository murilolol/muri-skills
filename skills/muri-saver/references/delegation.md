# Delegation

## Subagents (no kit needed)

- **When**: only when a separate context pays off (wide sweep, long log,
  independent fronts). One or two tool calls, or nuance that lives in this
  conversation, stay in the main thread.
- **Who**: in Claude Code, research, sweeps and QA → Sonnet at `medium`; Opus for
  synthesis, decisions and risk. Elsewhere, the host's mid tier and top tier.
- **Brief**: self-contained (the subagent sees none of this conversation):
  goal, done when, what it may and may not touch, check command. Ask for a
  short answer with `path:line`, not file dumps.
- **Close**: the main thread runs the check once at the end, with at most one
  retry carrying the error.

## [kit] muri-delegate.mjs

Needs the full [muri-saver kit](https://github.com/murilolol/muri-saver).

`node ~/.claude/scripts/muri-delegate.mjs <gemini|codex> [options] "<brief>"`
(or `echo "<brief>" | ... -`). The delegate runs headless on **its own
quota**: `gemini` through the Antigravity CLI (`agy`, a Gemini model picked
by `--effort`), `codex` through `codex exec` (real sandbox). Only a short
answer comes back into your context.

| Option | Meaning |
|---|---|
| `--write` | codex only: `workspace-write` sandbox; requires a clean `git status` |
| `--mcp` | codex: keep its MCP servers (off by default); only when the brief needs one |
| `--cd DIR` | working directory (default: current) |
| `--model M` | force a model (gemini: an `agy models` id; codex: `-m`) |
| `--effort E` | `low` / `medium` (default) / `high` |
| `--file F` | append a file to the brief (repeatable; logs, excerpts; 200 KB cap each) |
| `--lines N` | max lines returned (default 60) |
| `--timeout S` | kill after S seconds (default 900) |

Exit codes: `0` ok · `2` usage/precondition · `3` the delegate changed files
in a read-only task (`git status` before and after is printed) · `64` recursion refused ·
`75` the delegate's quota ran out → switch gemini↔codex or use a cheap
subagent · `142` timeout.

The delegate ends with
`STATUS: DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT`, shown in the header:
on DONE read only the summary; on BLOCKED/NEEDS_CONTEXT resend with what was
missing.

### Playbooks

- **Scout-then-build**: unfamiliar code → `gemini --effort low` maps it
  (path:line), then `codex --write` builds.
- **Cascade**: mechanical change → `codex --write` plus the `Check:`; on
  failure, one retry with the error in the brief.
- **Review gate**: a read-only `codex` review only when the diff is over ~80
  lines or touches security or money.

### Briefs

- **Self-contained**: goal, paths, constraints and what "done" means. The
  delegate can't see this conversation.
- **Don't delegate**: 1-2 tool calls of work, nuance that lives in this
  conversation, secrets or `.env` contents, destructive operations, production
  servers.
- `gemini` is read-only by contract: the script compares `git status` before
  and after and fails with exit 3 if it changed. Edits to files already modified
  or ignored, and folders outside git, are not detected.
- Writing only through `codex --write`: clean tree required, no commit. Review
  with `git diff --stat` and targeted excerpts, not by rereading whole files.
- Plan quota (5h window) at 75% or more → delegate more.
- With `MURI_DELEGATE=1` in the environment **you** are the delegate: don't
  delegate again (the script refuses with exit 64).

Every call is logged in `~/.claude/scripts/.delegations.log` (TSV: time,
agent, model, effort, mode, seconds, exit code, bytes returned, directory,
status) and shows up in the weekly economy report.
