# Native shell plan: replace Electron with a scriptc + Cocoa shell (macOS)

Branch: `native-shell` (made from `local/glisse-selection-toolbar` at `1bf5d4cb64`).
Source: [jasonkneen/n3code](https://github.com/jasonkneen/n3code), branch `n3-code`.

## Rules for the agent that runs this plan

1. Do the phases in order. Do not skip a "Check" step. If a check fails, stop and report.
2. Use the scripts in this file. Do not write the native code by hand. We copy it with `git cherry-pick`.
3. Run every command from the repo root: `/Users/srinidhi.hebbar/Documents/Github/personal/t3code`.
4. Do not start a server against `~/.t3/userdata`. Use the test home in Phase 5.
5. Do not change `~/Applications/T3 Code (Beta).app`. That is the live Electron app.
6. Do not push. Do not make a PR.
7. When you pipe a command into `tail`, `head`, or `grep`, start it with `set -o pipefail;`.

| Phase                   | Model                 | Hand work                                     |
| ----------------------- | --------------------- | --------------------------------------------- |
| 0 Setup                 | haiku                 | none                                          |
| 1 Cherry-pick 8 commits | haiku                 | none (scripted)                               |
| 2 Branding              | haiku                 | none (`sed`)                                  |
| 3 Install and checks    | haiku                 | fix type errors only if they occur            |
| 4 Build the app         | haiku                 | none                                          |
| 5 Test in WebKit        | sonnet + capture seat | look at the UI                                |
| 6 Local fork tools      | sonnet                | edit `scripts/local-fork.sh`, `LOCAL_FORK.md` |

## Phase 0: Setup

```bash
set -euo pipefail
git branch --show-current            # must print: native-shell
git status --porcelain | grep -v -E '^\?\? (\.agents/skills/glisse/|skills-lock\.json)$' && { echo "tree is dirty: stop"; exit 1; } || true
git remote get-url n3code 2>/dev/null || git remote add n3code https://github.com/jasonkneen/n3code.git
git fetch n3code n3-code
xcode-select -p                      # must print a path
uname -m                             # must print: arm64
command -v scriptc || npm i -g scriptc@0.5.2
scriptc --version
mkdir -p "$HOME/.cache/scriptc-libnode" && cd "$HOME/.cache/scriptc-libnode" \
  && npm pack @scriptc/libnode-darwin-arm64@0.5.2 && tar xzf scriptc-libnode-darwin-arm64-0.5.2.tgz && cd -
ls "$HOME/.cache/scriptc-libnode/package/libnode.137.dylib"
```

Note: the generated file `apps/desktop/src/preview/AnnotationStyles.generated.ts` was stashed as
`pre-native-shell: generated AnnotationStyles`. It is a build output. Do not pop it on this branch.

## Phase 1: Cherry-pick the 8 feature commits

Do not take the n3code branding commits (`08d8246059`, `f684259948`, `a1fa3f3809`) or merges.

| #   | Commit                                     | What it does                            | Conflicts on this branch             |
| --- | ------------------------------------------ | --------------------------------------- | ------------------------------------ |
| 1   | `f0e192519c439cd1f273b4f4c55e7cfd9ec73dfd` | Remove Electron, add native shell       | 12, scripted below                   |
| 2   | `53e52aada94e4389b8c203f7b8d189d0776e0dd5` | Native previews                         | 0                                    |
| 3   | `2f5c9c00e3cad3e31fd6c5f26746f71c5892562b` | Preview fix                             | 0                                    |
| 4   | `c609f22b13c2927ad4ac9537aeb01dc1a67f9276` | Bundle native server (`n3-server`)      | 0                                    |
| 5   | `741ce38c7cd99383f4a0d291d558fd35e135e292` | Honor `T3CODE_PORT`                     | 0                                    |
| 6   | `3e4216bf6f0e469da91a4d9302e1c3106a355c9c` | ACP model name rewrite                  | 0                                    |
| 7   | `5fb11982f1c4c9b07df4accd652fdef537322a01` | Menus, custom frontend, network, speech | 0                                    |
| 8   | `308a6d080282426f526208c21fb21cdb681a43e2` | Native fonts + i18n                     | 11 translation files, scripted below |

### Step 1.1: Commit 1 (Electron removal)

Rules: delete the old Electron files, take n3code's `apps/desktop/package.json`, keep our `pnpm-lock.yaml` (Phase 3 makes it again).

```bash
set -uo pipefail
C=f0e192519c439cd1f273b4f4c55e7cfd9ec73dfd
git cherry-pick "$C" || true
git diff --name-only --diff-filter=U | while read -r f; do
  case "$f" in
    apps/desktop/src/*) git rm -q -f "$f" ;;
    apps/desktop/package.json) git checkout --theirs -- "$f" && git add "$f" ;;
    pnpm-lock.yaml) git checkout --ours -- "$f" && git add "$f" ;;
    *) echo "UNEXPECTED CONFLICT: $f" ;;
  esac
done
test -z "$(git diff --name-only --diff-filter=U)" && git commit --no-verify -C "$C"
```

Check: `git log -1 --format=%s` prints `feat(desktop): replace Electron with native scriptc macOS shell`.
Check: `git ls-files apps/desktop/src` prints nothing.

### Step 1.2: Commits 2 to 7 (no conflicts)

```bash
set -euo pipefail
for C in \
  53e52aada94e4389b8c203f7b8d189d0776e0dd5 \
  2f5c9c00e3cad3e31fd6c5f26746f71c5892562b \
  c609f22b13c2927ad4ac9537aeb01dc1a67f9276 \
  741ce38c7cd99383f4a0d291d558fd35e135e292 \
  3e4216bf6f0e469da91a4d9302e1c3106a355c9c \
  5fb11982f1c4c9b07df4accd652fdef537322a01; do
  git cherry-pick "$C" || { echo "conflict in $C: stop"; git diff --name-only --diff-filter=U; exit 1; }
done
```

If a commit hook stops a pick, run `git commit --no-verify -C <that sha>`, then run the loop again from the next commit.

### Step 1.3: Commit 8 (translations)

Rule: keep our translation files. Add only the keys that commit 8 itself added (6 keys per language).
The script appends lines, so our file format stays the same.

```bash
set -uo pipefail
C=308a6d080282426f526208c21fb21cdb681a43e2
git cherry-pick "$C" || true
git diff --name-only --diff-filter=U | while read -r f; do
  case "$f" in
    apps/web/src/i18n/translations/*.json)
      node -e '
        const { execSync } = require("node:child_process");
        const fs = require("node:fs");
        const [f, c] = process.argv.slice(1);
        const show = (r) => execSync(`git show ${r}:${f}`, { maxBuffer: 1e9 }).toString();
        const before = JSON.parse(show(`${c}^`));
        const after = JSON.parse(show(c));
        const oursText = show("HEAD");
        const ours = JSON.parse(oursText);
        const add = Object.keys(after).filter((k) => !(k in before) && !(k in ours));
        let text = oursText.trimEnd().replace(/\}$/, "").trimEnd();
        if (add.length) text += ",\n" + add.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(after[k])}`).join(",\n");
        fs.writeFileSync(f, text + "\n}\n");
        console.log(f, "+", add.length);
      ' "$f" "$C" && git add "$f" ;;
    *) echo "UNEXPECTED CONFLICT: $f" ;;
  esac
done
test -z "$(git diff --name-only --diff-filter=U)" && git commit --no-verify -C "$C"
```

Check: each file printed `+ 6`.
Check: `for f in apps/web/src/i18n/translations/*.json; do node -e 'JSON.parse(require("fs").readFileSync(process.argv[1]))' "$f" || echo "BAD $f"; done` prints no `BAD`.

## Phase 2: Branding (sed only)

Change the user-visible names to T3 Code and point the update check at our fork.
Keep the internal names `n3-server`, `N3_*` env vars, and `~/.cache/n3code`. They match in many files, and a change there can break the build.

```bash
set -euo pipefail
FILES=$(git ls-files apps/desktop/macos apps/desktop/scripts apps/desktop/package.json apps/server/native/core/src)
sed -i '' -E \
  -e 's/N3 Code/T3 Code/g' \
  -e 's/N3Code/T3Code/g' \
  -e 's/N3\+Code/T3+Code/g' \
  -e 's#jasonkneen/n3code#shebbar93/T3-Clone#g' \
  $FILES
git add -A apps/desktop apps/server/native
git commit --no-verify -m "chore(local): T3 Code names in the native shell"
```

Check: `rg -n 'N3 Code|N3Code|N3\+Code|jasonkneen' apps/desktop apps/server/native` prints nothing.

## Phase 3: Install and checks

```bash
set -euo pipefail
vp i
git add pnpm-lock.yaml
git commit --no-verify -m "chore(local): lockfile without Electron desktop deps" || true
vp run i18n:check
(cd packages/provider-acp-registry && vp run typecheck)
(cd apps/desktop && vp run typecheck)
vp run typecheck
```

Notes:

- `vp run typecheck` is the repo-wide typecheck. Run it here only once, because many packages change.
- If a type error is in a file the 8 commits changed, fix it with the smallest edit. Commit as `fix(local): <what>`.
- If a type error is in our own local code (glass, composer, themes), stop and report. Do not change the look.

## Phase 4: Build the app

```bash
set -euo pipefail
export SCRIPTC_LIBNODE="$HOME/.cache/scriptc-libnode/package"
(cd apps/web && vp run build)
vp run --filter t3 build
node apps/server/scripts/build-native.mjs
ls -lh "$HOME/.cache/n3code/libnode-darwin-arm64/libnode.137.dylib"
(cd apps/desktop && vp run build)
ls -d apps/desktop/dist/T3Code.app
(cd apps/desktop && vp run test)
```

Check: `apps/desktop/dist/T3Code.app` exists and `vp run test` in `apps/desktop` passes (it checks strict codesign).

## Phase 5: Test in WebKit (the main risk)

Use an isolated home. The app's default home is `~/Library/Application Support/T3Code-Native`; we set our own.

```bash
set -euo pipefail
TEST_HOME="$PWD/.t3/native-test"
mkdir -p "$TEST_HOME/userdata/themes"
cp ~/.t3/userdata/statev2.sqlite "$TEST_HOME/userdata/statev2.sqlite"
bun --preload ./local-fork/bun-url-stub.ts local-fork/videorc-themes.ts apply "$TEST_HOME/userdata/themes"
T3CODE_HOME="$TEST_HOME" apps/desktop/dist/T3Code.app/Contents/MacOS/T3Code
```

Copy `statev2.sqlite`. Do not symlink it. Stop the app with Cmd+Q in the app or by its own PID only.

Give screenshots to a capture seat, then a review seat. Check each row:

| #   | Check                                                                            | Pass              |
| --- | -------------------------------------------------------------------------------- | ----------------- |
| 1   | App opens, connects, shows threads                                               | yes/no            |
| 2   | Carbonfox Drafting Glass: composer glass bends the page or only frosts           | note which        |
| 3   | Glass selection toolbar and citation popup                                       | look correct      |
| 4   | Glass Scroll to end button press motion                                          | looks correct     |
| 5   | Composer block caret (`caret-shape: block`)                                      | block or thin bar |
| 6   | Type `->` then a space: arrow ligature stays                                     | yes/no            |
| 7   | Rune and Stillwater Drafting themes                                              | look correct      |
| 8   | Terminal opens and runs `ls`                                                     | yes/no            |
| 9   | Browser preview opens a URL, element picker works                                | yes/no            |
| 10  | Settings, command palette, keybindings open                                      | yes/no            |
| 11  | Pair a phone or browser (Connections settings)                                   | yes/no            |
| 12  | Activity Monitor: idle CPU of T3Code plus its WebContent process, Glass theme on | number            |

Decision:

- Rows 1, 8, 9, 10, 11 fail: stop. Report. Keep Electron.
- Rows 2 to 7 fail: report them. The user decides if the WebKit look is acceptable.

## Phase 6: Local fork tools (only after Phase 5 passes)

Model: sonnet. These are the only hand edits.

1. `scripts/local-fork.sh`:
   - Remove `MIN_ELECTRON`, `MIN_NODE_ABI`, `pin_electron`, `pin_node_abi`, and the Electron lines in `pin_check`, `cmd_verify`, and `cmd_upstream_status`.
   - Remove `check_dev_watcher` (there is no `dev-electron.mjs` now).
   - `cmd_build`: replace the zip build with the Phase 4 commands, then `ditto apps/desktop/dist/T3Code.app "$HOME/Applications/T3Code.app"` and `codesign --force --deep -s "$CERT"`.
   - `APP`: set to `$HOME/Applications/T3Code.app`.
   - `cmd_verify`: check that the app exists, print `CFBundleShortVersionString`, and run `codesign --verify --strict`.
   - `resolve_conflicts` in `cmd_sync`: on an upstream merge, conflicts in `apps/desktop/src/*` and Electron scripts must resolve by delete (`git rm`), as in Step 1.1.
2. `LOCAL_FORK.md`: remove the Electron `45.2.3` / `node-abi` row and the "Electron on the hardware GPU" section. Add one row: native shell from n3code, the 8 commits, and this file.
3. Run `bash -n scripts/local-fork.sh` and `scripts/local-fork.sh check`.
4. Commit: `chore(local): local-fork tools build the native shell`.

## Known gaps (do not fix in this plan)

- Windows and Linux desktop builds do not work on this branch.
- Root scripts `dist:desktop:*`, `dist:gnome-extension`, and `.github/workflows` still name Electron. n3code also keeps them. We do not use them.
- Electron entries stay in `pnpm-workspace.yaml` catalogs. They are harmless.
- Future upstream merges will bring Electron changes into `apps/desktop/src`. Resolve them by delete (Phase 6, item 1).

## Undo

```bash
git switch local/glisse-selection-toolbar
git branch -D native-shell
git stash list | grep pre-native-shell   # pop it on the old branch if you want the generated file back
```
