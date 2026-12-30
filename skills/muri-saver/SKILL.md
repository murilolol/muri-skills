---
name: muri-saver
description: Aggressive saving mode for tokens, cost and plan limits (5h/weekly) in coding-agent work. Activate on "muri saver", "muri-saver", "/muri-saver" or an explicit request to save tokens/cost/context/limits; stays active until the user turns it off.
---

# muri-saver (3.5)

Sticky mode: valid for the whole conversation after activation. Don't reload
this skill on repeated mentions. It ends only on "sair do muri-saver",
"desativar muri-saver" or an explicit request to turn it off. Keep the user's
language. If the global instructions (CLAUDE.md/AGENTS.md/GEMINI.md) already
cover a rule below, apply it once; don't restate it.

This skill works on its own. **[kit]** marks what only exists with the full
[muri-saver kit](https://github.com/murilolol/muri-saver) installed (hooks,
status line, delegator, reports). Without it, skip those lines.

The usual cost drivers: **marathon sessions**, **rereading the same file**,
**high effort for everything**, **screenshots instead of page text** and
**reloading tool schemas**. On activation, classify the task (profiles below)
and apply them together with the universal rules.

## Universal rules

- **Answers**: no preamble, no recap, close in 1-2 sentences. Don't repeat
  code or output already shown. Don't offer options nobody asked for.
- **Reading**: search before reading; read excerpts. **Never reread** a file
  you already read unless you edited it or there's concrete sign of external
  change. Query memory (if there is one) before a large reread or asking the
  user to repeat context. Surgical edits.
- **Tool calls**: batch independent calls. Load deferred tool schemas once,
  all together.
- **Effort before model**: never switch on your own; suggest it in one
  sentence. On Fable 5.1+, Opus/Sonnet 5.5+ and Haiku 5.5, `/effort`
  mid-session keeps the prompt cache (subscription or API key; see Claude
  Code's prompt-caching doc), while `/model` always drops it. On older models
  both drop it, so pick at the start. Sonnet 5.6: start at `medium`.
- **Session (the biggest lever)**: task done + unrelated next request →
  suggest a fresh session. Every turn re-reads the whole context, and
  resuming after the cache expired writes it again. At a natural cut-off
  point, close even if "it could continue". Large context: a pointed question
  → memory query; otherwise close with a handoff.
- **Auto-compact**: the recommended window is `auto` (400k on current 1M
  models). Details in [settings](references/settings.md).
- **[kit] Context guard** (`guarda-contexto.py`): above 40% of the compaction
  point, it holds the first prompt once after 55 min idle (1h cache TTL) or only
  warns after 5 min idle (5m TTL); it suggests a fresh session at 70% and
  90% of that point and warns at 70% and 90% of the weekly quota. When
  `[guarda-contexto]` shows up, offer the handoff. Off: `MURI_GUARDA=0`.
- **Never** skip a needed test, drop a requirement or stop early to save tokens.

## Task profiles

- **Backend**: grep by signature/route; run only the relevant test; big log →
  grep the useful lines.
- **Frontend**: screenshot only at the end of a block; a theme/CSS file
  already read is in context.
- **Browser/QA**: screenshots only for visual questions, never for "did it
  load/click?"; batch browser actions; long visual QA → fresh session
  (images stay in the context until compaction).
- **Docs**: edit the right section without rereading the whole doc.
- **Git**: `status`/`diff` once; short `log`.
- **Debug**: reproduce once and analyze before rerunning; surgical logging.
- **Scaffold**: plan the tree and generate at once. **Refactor**: grep all
  usages once, edit in batch.

## Subagents and delegation

- **Delegate only when a separate context pays off**: a wide search, a long
  log, independent fronts. One or two tool calls stay in the main thread.
- **Cheapest model that does the job**: in Claude Code, research, sweeps and
  QA → Sonnet at `medium`; Opus only for synthesis, decisions and risk
  (security, money, data). Elsewhere, the host's mid tier and top tier. Set the model explicitly; effort too where the host allows it.
- **Self-contained brief**: the subagent doesn't see this conversation. Give
  `Goal:` · `Done when:` · `May touch:` · `Do not touch:` · `Check:`.
- The main thread runs the check **once** at the end. No verifier per front.
- **[kit] Another provider's quota**: `muri-delegate.mjs <gemini|codex>` for
  sweeps, summaries, a second opinion or well-specified implementation.
  Writing (`codex --write`) needs the user's OK first.

How to split, delegate options and exit codes:
[references/delegation.md](references/delegation.md).

## Skills under trigger

Invoke only when the trigger really matches and the skill is installed (they
are installed separately).

| Situation | Skill |
|---|---|
| A capability that probably exists as a skill | `find-skills` |
| Feature/bugfix before implementing | `tdd` |
| Validate a state model or layout before building | `prototype` |
| Formalize requirements for a big change | `openspec` |
| Architecture / "how does this code connect" | `graphify` |
| "muri saver" **alone**, no task | `grill-me` aimed at this skill + global instructions |
| Natural pause in a long project | **offer** `grill-me` (or `grill-with-docs` for an ADR); never interrupt work |

## References (load only when needed)

- [Settings](references/settings.md): Claude Code, Codex and ai-memory keys
  that change what every session costs: why, how and how to undo.
- [Memory](references/memory.md): scope resolution, a retrieval miss, durable
  writes or session handoff.
- [ai-memory upgrade](references/ai-memory-upgrade.md): upgrading the server;
  rehearse first with `scripts/ai-memory-ensaio.mjs`.
- [Agents](references/agents.md): host differences and **[kit]** background
  jobs and setup.
- [Delegation](references/delegation.md): subagents and `muri-delegate.mjs`.
- [Audit](references/audit.md): diagnosis, measured consumption and savings
  comparison.

If a reference is missing, use the available tool documentation; don't
invent capabilities or block ordinary work. Obsidian is optional; respect a
configured vault and never assume its location.

## Periodic review

Suggest a review every few weeks or when consumption changes for no obvious
reason. Start with `node <this skill's folder>/scripts/checkup.mjs`
(read-only diagnosis; `--home DIR`, `--json`), then the host's usage view and,
**[kit]**, `muri-economy-report.py`. Skills listed but never used weigh on
every session: suggest `skillOverrides` or the `/skills` menu. Propose setting
changes; apply them only when the user asks. A new actionable finding becomes
a one-line rule in the right place: always-on → global instructions; used on
most activations → this file; rare detail → a reference.
