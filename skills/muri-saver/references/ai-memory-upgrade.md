# Upgrading ai-memory with a rehearsal

[ai-memory](https://github.com/akitaonrails/ai-memory) is an independent
project. On start, a new version migrates the SQLite schema, and an older binary
refuses to open the migrated data. So: rehearse on a copy, keep the old
binary, keep a clone of the data. Commands were checked against `--help` of
ai-memory 3.8.4; check yours, it moves fast.

An agent runs the steps up to 3 on request. Steps 4 to 6 and the rollback touch
live data or the service: show the exact commands and get an explicit yes first.

The blocks share variables, and a new terminal or a new agent shell call starts
without them. Write down `TAG`, `NEW`, `DATA`, `BACKUP`, `CLONE`, `LINK` and `OLD`
as you go and set the ones a block uses before running it, the rollback included.

## Which installs this fits

A native binary from GitHub Releases that you unpacked in its own versioned
folder and reach through a symlink on `PATH`. Everything else follows the
project's own [update guide](https://github.com/akitaonrails/ai-memory/blob/main/docs/install.md#keeping-ai-memory-up-to-date):

- Homebrew, AUR and other package managers: use the manager.
- Docker: pull the image and recreate the container.
- cargo or a source build: rebuild as documented there.
- Release binary without a symlink: `ai-memory upgrade` checks the `.sha256`,
  replaces the binary in place and refreshes the hooks. Steps 2 and 3 are still
  worth running first.

The shell blocks are for macOS and Linux. The rehearsal script was run on macOS
only; Windows has not been tried.

## 1. Download and verify

Read the release notes between your version and the new one. Pick the asset for
your system (`gh release view <tag> -R akitaonrails/ai-memory` lists them). `gh`
needs `gh auth login`; without it, download the asset and its `.sha256` from the
[Releases page](https://github.com/akitaonrails/ai-memory/releases).

```bash
TAG=vX.Y.Z; ASSET=ai-memory-macos-aarch64.tar.gz   # or ai-memory-linux-x86_64.tar.gz, ...
NEW="$HOME/Applications/ai-memory-$TAG"            # a new, versioned folder
mkdir -p "$NEW" && cd "$NEW"
gh release download "$TAG" -R akitaonrails/ai-memory -p "$ASSET" -p "$ASSET.sha256"
shasum -a 256 -c "$ASSET.sha256" && tar -xzf "$ASSET"   # Linux: sha256sum -c
./ai-memory --version
```

Stop if the checksum does not say `OK`. It comes from the same release, so it
catches a broken download, not a compromised release.

## 2. Back up with the server running

```bash
ai-memory status                              # note data-dir, pages, sessions, observations
DATA="<data-dir from status>"
BACKUP="$HOME/ai-memory-$(date +%Y%m%d-%H%M).tar.gz"
ai-memory backup --to "$BACKUP"
```

`backup` asks the running server for a consistent snapshot of `wiki/`, `db/` and
`config.toml`. It goes to the configured server address: `--data-dir` alone does
not select another server. The file holds private history and possibly
credentials, so keep it out of git and shared folders. Logs, `raw/`, tokens and
a config kept outside the data directory are not in it.

## 3. Rehearse on a copy

```bash
node <this skill's folder>/scripts/ai-memory-ensaio.mjs --backup "$BACKUP" --bin "$NEW/ai-memory"
```

The script extracts the backup into a new temporary folder, starts the new
binary there on port 49399, waits for the migrations, stops it and compares row
counts and schema version. Then it runs `pragma quick_check` and deletes the
folder. Exit 0 means no count went down and the check passed; anything else is
exit 1. Read the last line too: `NO MIGRATION RAN` means the schema version did not
change, which is normal when the release has no migration and otherwise points to
the wrong `--bin`.

- It refuses port 49374 (the ai-memory default). If your server uses another
  port, `--port` must differ from that one too.
- The backup's `config.toml` is set aside and the server gets a fake home and
  no `*_API_KEY`, `*_TOKEN` or `AI_MEMORY_*` variables: no LLM calls and no
  model download. So the rehearsal does not test your own config.
- If you created native API keys, the server needs `[auth].token_pepper` and
  refuses to start without it. The rehearsal then fails for that reason alone;
  read the log it prints.
- It needs free disk for the uncompressed copy. Set `TMPDIR` if `/tmp` is small.
- `--keep` leaves the folder for inspection. Delete it afterwards. The same goes
  for an `ai-memory-ensaio-*` folder left in the temporary directory by a forced
  kill or a power cut: it is a private copy of your data.
- It needs Node 22.13+ or the `sqlite3` command.

Exit 1: stop here. The live data has not been touched.

## 4. Clone the data directory

This is the quick way back. Keep it on the same disk as the data.

macOS (APFS), copy-on-write, with the server running:

```bash
CLONE="${DATA:?}.before-${TAG:?}"
if [ -e "$CLONE" ]; then echo "already exists, pick another name"
else cp -cRp "$DATA" "$CLONE" && sqlite3 "$CLONE/db/memory.sqlite" "pragma quick_check"; fi   # must print ok
```

Linux: stop the server first (see step 5) and confirm it is down, then:

```bash
CLONE="${DATA:?}.before-${TAG:?}"
if [ -e "$CLONE" ]; then echo "already exists, pick another name"
else cp -a "$DATA" "$CLONE" && sqlite3 "$CLONE/db/memory.sqlite" "pragma quick_check"; fi   # must print ok
```

`cp -c` clones file by file, so a write in the middle can leave the database and
its `-wal` file out of step. If the check does not print `ok`, move that clone
aside and repeat, or stop the server first as on Linux. The backup from step 2
remains the consistent copy.

## 5. Point the symlink at the new binary, then restart

Swap the link **before** stopping the server. A hook or service manager can
start it again right after it stops, and with the old link that would be the
old binary.

```bash
LINK="$(command -v ai-memory)"
OLD="$(readlink "$LINK")"; echo "$OLD"      # empty: not a symlink, stop. Write it down for the rollback
[ -n "$OLD" ] && [ -x "${NEW:?}/ai-memory" ] && ln -sfn "$NEW/ai-memory" "$LINK"
readlink "$LINK"                            # must show the new binary
```

Restart the way your server is started:

- launchd: `launchctl kickstart -k "gui/$(id -u)/com.github.akitaonrails.ai-memory"`
- systemd: `systemctl --user restart ai-memory.service`
- by hand or by a session hook: find the PID with `pgrep -fl 'ai-memory.* serve'`,
  `kill` that PID, then start it as usual or open a new agent session.

To only stop it: `launchctl bootout` with the same target (start again with
`launchctl bootstrap "gui/$(id -u)" <plist>`), or `systemctl --user stop`.

If the service file, the agents' hooks or the `mcp-bridge` entry in
`~/.claude.json` name the old versioned path instead of the symlink, the swap does
not reach them. Fix the path. A binary swapped by hand
also leaves installed hook files at the old version; refresh each agent you use:

```bash
ai-memory install-hooks --agent <agent> --apply
```

With the [muri-saver kit](https://github.com/murilolol/muri-saver), run
`node bin/install.mjs --update` and `node bin/doctor.mjs` in its checkout next.

## 6. Compare

```bash
ai-memory status
```

Server and client must both show the new version. Compare pages, sessions and
observations with step 2: equal or higher is expected. The retention sweep can
remove expired rows later, so compare right after the restart. Then search for
something you know is there: `ai-memory search --global "<term>"`
(without `--global` it only looks in the project of the current folder).

Keep the old binary, the clone and the backup until you have used the new version
for a few days.

## Rollback

Schema migrations only go forward. Swapping just the binary back does not work:
the old one refuses the migrated database. You need the old binary **and** the
old data. Everything captured since the clone is lost from the active store.

```bash
ln -sfn "${OLD:?}" "${LINK:?}"      # first, for the same reason as in step 5
"$LINK" --version                   # must show the old version
```

Stop the server and confirm it is down, then:

```bash
[ -d "${CLONE:?}" ] && mv "${DATA:?}" "$DATA.failed-${TAG:?}" && [ ! -e "$DATA" ] && cp -Rp "$CLONE" "$DATA"
```

Start the server and run `ai-memory status`.

If `$DATA` already exists after the `mv`, something restarted the server. Stop
it, move that folder aside too and repeat the copy.

Without a good clone, restore the tarball with the **old** binary, because a newer
one migrates the backup while restoring it. The link already points to it:

```bash
"$LINK" restore --from "$BACKUP" --data-dir "$DATA" --force
```

`restore` refuses to run while any other `ai-memory` process is alive: the server, a
rehearsal, and the `mcp-bridge` of each open agent session registered with
`--session-aware`. Stop the server, close those sessions (including the one guiding
you) and run it from a plain terminal. `--force` overwrites the current `wiki/`
and `db/`, so copy the folder aside before it. Your live `config.toml` stays unless
you pass `--with-config`.
