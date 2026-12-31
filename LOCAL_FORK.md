# Local fork notes

This repo is a fork of [pingdotgg/t3code](https://github.com/pingdotgg/t3code).

Branch `local/pr-28191` is upstream `main` plus the local changes below. The genui cards MCP server and its Pi support are on branch `local/genui-mcp`, not on this branch.

`scripts/local-fork.sh` is the source of truth for the update, build, and checks. This file tells what is local, why, and how to remove it.

## Local changes

| Change                                                                                                                                                      | Why, and how to remove                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Composer block caret (`caret-shape: block` on `.composer-tiptap` in `local-fork/videorc-theme.css`)                                                         | Local preference. Applies only during IME input. Needs Chromium 144 or later.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Smooth block caret (`composer-smooth-caret.ts`, `composer-smooth-caret.css`, `ComposerPromptEditorTiptap.tsx`)                                              | Local preference. The caret glides like [Incipit](https://github.com/caelyreth/incipit) and blinks at 30 fps. The blink stops when upstream sets `data-idle-caret` (15 s idle). To undo only that stop: `git revert 846c3fa1242`, then `build`. Themes can set `--composer-caret-color` and `--composer-caret-text`. Remove: delete the two files, then the import and the array entry.                                                                                                                                                                                                                              |
| Allo font features (`local-fork/videorc-theme.css`, `--font-*-features` in `apps/web/src/index.css`, `appearanceFonts.ts`)                                  | Dotted zero and open figures for the [Allo](https://allo.joshpuckett.me/) font. Code and diffs reset to `normal`. Intel One Mono slots get its ligature features.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| No hover title on HTML documents (`aria-label` on the `<iframe>` in `BrowserDocumentFrame.tsx`)                                                             | Local preference. An `<iframe>` `title` shows as a tooltip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Thread details hidden by default (`rightPanelStore.ts`)                                                                                                     | Local preference.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Electron `45.2.3` (`apps/desktop/package.json`), `node-abi` `4.40.0` (`pnpm-workspace.yaml`)                                                                | Electron 44 draws a typed `->` as `>`. `sync` keeps the pins. `upstream-status` tells when to remove them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Videorc look (`local-fork/`)                                                                                                                                | Published as environment themes. No app code. See [Videorc themes](#videorc-themes).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| J3 themes (`local-fork/themes/j3/`, the `j3Dir` loop in `local-fork/videorc-themes.ts`)                                                                     | J3 and J3 Glass from [J3 Code](https://github.com/jeremy-prt/j3-code), without the Videorc CSS. No app code. J3 Glass needs the glass window. Remove: delete the folder and the loop, then `themes --apply`.                                                                                                                                                                                                                                                                                                                                                                                                         |
| pstack-pi setup (`pstack-pi/`, ignored by `vp fmt` and `vp lint` in `vite.config.ts`)                                                                       | Local tooling. No app code. See `pstack-pi/README.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Glass themes (`local-fork/glass.css`, `local-fork/themes/environment/<id>-glass.css`)                                                                       | The Drafting Glass themes blur the composer and its banners. No app code. See [Glass theme](#glass-theme).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Glass window (`MACOS_GLASS_OPTIONS` and `glassWindows` in `apps/desktop/src/window/DesktopWindow.ts`)                                                       | macOS only. The main window and thread pop-outs show the blurred desktop where a theme is transparent, as in [J3 Code](https://github.com/jeremy-prt/j3-code). Opaque themes cover it. The connecting splash stays opaque. Remove: `git revert $(git log --format=%h --grep "macOS glass window")`, then `build`.                                                                                                                                                                                                                                                                                                    |
| Composer wave (`ComposerWave.tsx`, mounted in `ComposerSurface.tsx` and `ChatComposer.tsx`)                                                                 | Hidden strips that `local-fork/drafting.css` shows and moves with `transform` while the agent works. CSS alone repaints the gradients on each frame, which costs much more renderer CPU. Remove: delete the file, its import, and `{composerWave}` in the two files, then the `composer-wave` rules in `drafting.css`. To get the old CSS-only wave back: `git revert 02c80fa294f`, then `build` and `themes --apply`.                                                                                                                                                                                               |
| Composer focus (`composer.focus` in contracts, `ChatView.tsx`, `KeybindingsSettings.logic.ts`)                                                              | Puts focus in the prompt box. No default key. Cmd+W puts focus in the prompt box when no right panel surface is left.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| First working thread (`thread.firstWorking` in contracts, `packages/shared/src/keybindings.ts`, `Sidebar.tsx`)                                              | `mod+shift+w` goes to the first thread in the Working section.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Latest turn diff (`diff.latestTurn` in contracts, `useRightPanelActions.ts`)                                                                                | Opens Changes on the latest turn. No default key, because `mod+shift+d` is dictation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Pele diagram look (`.pele` in `apps/web/src/index.css`, `MermaidDiagram.tsx`, `apps/mobile/src/native/MermaidCodeBlock.tsx`)                                | Local preference. Do not set `--pele-font` on `.pele`: a font that differs from the container makes Pele lay out each diagram two times. Keep web and mobile colors the same. Remove: `git revert 309ad68ac4 e1d0ad67b8`.                                                                                                                                                                                                                                                                                                                                                                                            |
| Boxed markdown tables (`MarkdownTable.tsx`, `.chat-markdown-table-container` in `apps/web/src/index.css`)                                                   | From upstream branch `maria/redesign/6-workspace-panes`, web only. When upstream merges the redesign, take upstream's files. Remove: `git revert 536850fa0d 8f244dfd29`.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| No `*` on the right of a `:has()` (Tailwind `4.3.5` in `pnpm-workspace.yaml`; `autocomplete.tsx`, `combobox.tsx`, `input-group.tsx`, `ComposerSurface.tsx`) | With a `:root:has()` rule, `A:has(b) *` makes Chrome restyle the full page. Tailwind `4.3.5` compiles `group-has-*` without `*`. `has-*:*:`, `has-*:**:`, `group-has-*:**:` and `not-group-has-*` still compile with `*`, so write `[&:has(b)_.c]:` or `[:where(.g):has(b)_&_.c]:`. `sync` keeps the pin. `guards` finds these variants in `apps/web/src` and `apps/desktop/src`, and a `*` on the right of a `:has()` or a `:root:has()` rule in web, desktop, and `local-fork/` CSS, nested rules included. For another frontend clone, run `guards ../better-t3`. `upstream-status` tells when to remove the pin. |

A new command needs a label in `KeybindingsSettings.logic.ts` and its key in each `apps/web/src/i18n/translations/*.json`. Get the key from `vp run @t3tools/web#i18n:generate`, add only the new key, then run `vp run i18n:check`.

| Remote     | URL                                              |
| ---------- | ------------------------------------------------ |
| `origin`   | `git@github.com-personal:shebbar93/T3-Clone.git` |
| `upstream` | `https://github.com/pingdotgg/t3code.git`        |

The app is installed at `~/Applications/T3 Code (Beta).app`. It has no update feed. Quit `T3 Code (Nightly)` before you open it, because both use the bundle id `com.t3tools.t3code`.

## Prerequisites

- Vite+ (`vp`): `curl -fsSL https://vite.plus | bash`.
- `bun`, for `themes`.
- Code-signing certificate `T3 Local Signing` in the login keychain. Create it once: **Keychain Access > Certificate Assistant > Create a Certificate…**, Identity Type **Self Signed Root**, Certificate Type **Code Signing**. With the same identity on each build, macOS does not ask again for the "t3code Safe Storage" item. `CSSMERR_TP_NOT_TRUSTED` in `security find-identity` is correct.

## Update

Run `scripts/local-fork.sh` with no command to see all commands.

1. `scripts/local-fork.sh sync`
2. `scripts/local-fork.sh check`
3. `scripts/local-fork.sh push`
4. `scripts/local-fork.sh build`
5. `scripts/local-fork.sh themes --apply`
6. Open the app and check the look tables below.

`push` also fast-forwards `origin/main` to the upstream commit in the branch, so [PR #1](https://github.com/shebbar93/T3-Clone/pull/1) shows only local changes. Do not add commits to `origin/main`.

`scripts/local-fork.sh upstream-status` prints `REMOVE` when upstream has a local change. For each `REMOVE`, remove that change.

## Better T3 frontend

[Better T3](https://github.com/paolo-auletta/better-t3) is an optional custom frontend for the installed app. It is a separate clone at `../better-t3`, and no code from it is in this branch. It replaces only the web build. The server and the desktop app still come from this repo.

- **Turn on:** **View > Use Custom Frontend…**, paste `/Users/srinidhi.hebbar/Documents/Github/personal/better-t3/apps/web/dist`, then **Trust and Use**.
- **Turn off:** **View > Restore Bundled Frontend**.

| Remote in `../better-t3` | Use                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------- |
| `origin`                 | `paolo-auletta/better-t3`. Read only for this account                                 |
| `fork`                   | `shebbar93/T3-Clone`. Local branch `local/custom` pushes to branch `better-t3/custom` |

While it is on, the app does not show the web changes in this repo. Branch `local/custom` has copies of the smooth caret, the font features, the HTML document title change, thread details hidden by default, the composer wave, the `composer.focus`, `thread.firstWorking`, and `diff.latestTurn` keys, the Pele look, the boxed tables, and the `:has()` changes with the Tailwind pin. When you change one of these here, change it there too, and in `../j3-code` (see [J3 frontend](#j3-frontend)).

`scripts/local-fork.sh build` does not build or change Better T3. To update it:

1. In `../better-t3`, on `local/custom`: `git fetch origin`, `git merge origin/main`, then `vp i`.
2. In this repo: `scripts/local-fork.sh guards ../better-t3`.
3. In `../better-t3/apps/web`: `vp build --outDir /tmp/better-t3-dist --emptyOutDir`. Do not build into `dist` while the app uses it.
4. In the same folder: `rm -rf /tmp/better-t3-dist-prev && mv dist /tmp/better-t3-dist-prev && mv /tmp/better-t3-dist dist`. The app watches `dist` and reloads. To go back, move the previous build into place again.
5. In `../better-t3`: `git push fork local/custom:better-t3/custom`.

After each update of this fork, turn Better T3 off and check the look tables below. Then turn it on, open a thread, and send a short message. If this fails, the server is too new for it: turn it off, and update Better T3.

## J3 frontend

[J3 Code](https://github.com/jeremy-prt/j3-code) is a second optional custom frontend. It is a separate clone at `../j3-code`, and no code from the clone is in this branch. It replaces only the web build, as Better T3 does. It was examined at commit `a50427060`, which is based on T3 `v0.1.18`.

- **Turn on:** **View > Use Custom Frontend…**, paste `/Users/srinidhi.hebbar/Documents/Github/personal/j3-code/apps/web/dist`, then **Trust and Use**.
- **Turn off:** **View > Restore Bundled Frontend**.
- **Compare with J3 without the local changes:** paste `/Users/srinidhi.hebbar/Documents/Github/personal/j3-code-dist-baseline`.

| Remote in `../j3-code` | Use                                                             |
| ---------------------- | --------------------------------------------------------------- |
| `origin`               | `jeremy-prt/j3-code`, branch `j3`. Read only for this account   |
| `better-t3`            | The local clone `../better-t3`, the source of the local changes |

Local branch `local/custom` is not pushed anywhere, so this Mac has the only copy. It has the same local changes as Better T3. The composer wave shows only with the Drafting themes. The activity pill labels and shimmer are not there: J3 has no pill and has its own shimmer.

These do not work here:

- The subchat tree and the update notice. They need the J3 desktop app.
- J3 Glass transparency in thread pop-outs. J3 has the same limit.

Do not run `j3/installer.sh` or `j3/theme.sh` in `../j3-code`. They write to `~/.j3-code`.

`scripts/local-fork.sh build` does not build or change J3. To update it:

1. In `../j3-code`, on `local/custom`: `git fetch origin`, `git merge origin/j3`, then `vp i`.
2. In this repo: `scripts/local-fork.sh guards ../j3-code`.
3. In `../j3-code/apps/web`: `vp build --outDir /tmp/j3-dist --emptyOutDir`. Do not build into `dist` while the app uses it.
4. In the same folder: `rm -rf /tmp/j3-dist-prev && mv dist /tmp/j3-dist-prev && mv /tmp/j3-dist dist`. The app watches `dist` and reloads. To go back, move the previous build into place again.

After each update of this fork, do the same check as for Better T3. If it fails, turn J3 off, and update J3.

## Videorc look

`local-fork/videorc-theme.css` restyles components with CSS selectors. If upstream renames a selector, the style stops with no error. `selectors` finds a removed selector, but not a wrong look. After a merge, check these in the app:

| Look                                    | Depends on                                                                                                |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Chrome primary and destructive buttons  | `[data-slot="button"]` with `.bg-primary` or `.bg-destructive`                                            |
| Chrome switch, checkbox, bead knob      | `[data-slot="switch"]`, `[data-slot="switch-thumb"]`, `[data-slot="checkbox-indicator"]`                  |
| Glass chips, keycaps                    | `.bg-popover`, `.bg-secondary`, `.bg-background` on buttons, toggles, badges; `[data-slot="kbd"]`         |
| Floating panel rims                     | `menu-popup`, `select-popup`, `popover-popup`, `tooltip-popup`, `dialog-popup` slots                      |
| Chromatic Send button                   | Classes `isolate overflow-hidden rounded-full` in `ComposerPrimaryActions.tsx`                            |
| Prompt rim and drop                     | `composer-shell`, `composer-host` slots; `--chat-composer-outline`                                        |
| Prompt raised look (dark), 10px corners | `composer-host` `::after` outline; `data-chat-composer-main-surface`, `data-chat-composer-surface`        |
| Banner rims                             | `[data-composer-banner-surface]`, `--chat-composer-attached-outline`                                      |
| No Allo font features in the prompt     | `.composer-tiptap.ProseMirror` uses `--font-composer-features`, with `normal` as fallback                 |
| Chrome plate                            | `.bg-sidebar-row-active`, `[role="treeitem"][aria-selected="true"]`, `[data-slot="toggle"][data-pressed]` |

## Videorc themes

Upstream has no CSS for all themes, so `themes --apply` publishes the Drafting and Glass environment themes with the Videorc CSS in `~/.t3/userdata/themes/`. The J3 themes get no Videorc CSS. The server watches the folder. `themes` without `--apply` changes nothing and exits with code 2 if a change is waiting. The publish code is `local-fork/videorc-themes.ts`. It validates each theme and refuses remote CSS, duplicate ids, and more than 32 files.

| Input in git                                        | Published as                                                                                               |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `local-fork/videorc-theme.css`                      | The base `css` of each theme below                                                                         |
| `local-fork/themes/environment/*.json`              | The same file name, with the CSS added                                                                     |
| `local-fork/themes/environment/<id>.css` (optional) | Added after the Videorc CSS                                                                                |
| `local-fork/themes/j3/*.json`                       | The same file name, no CSS added, `__LOCAL_ENVIRONMENT_ID__` replaced with `~/.t3/userdata/environment-id` |
| `drafting-flat.css`, `rune-buttons.css`             | Added to each Drafting and Glass theme, before `<id>.css`                                                  |
| `drafting.css`, then `rune-elevation.css`           | Added to each Drafting and Glass theme, after `<id>.css` (and `glass.css`)                                 |

Change a theme:

1. Edit the input file in `local-fork/`. For an environment theme, copy it into `local-fork/themes/environment/`.
2. Run `scripts/local-fork.sh themes`, then `scripts/local-fork.sh themes --apply`.
3. Commit the file.

To remove a theme, delete its input file and run `themes --apply`. Do not edit files in `~/.t3/userdata/themes/` and do not **Duplicate** a Videorc theme: `--apply` writes over them, and a copy gets no updates.

`drafting.css` gives sharp corners, corner ticks, and the [Quicksilver](https://github.com/kristianbonnici/t3-quicksilver-theme) (MIT) composer edge, which shows only while the agent works. `rune-elevation.css` and `rune-buttons.css` use the `v2-elevation-*` and `v2-overlay-*` values from [Rune](https://github.com/anomalyco/rune) (MIT) `themes/opencode/assets/theme.json`. To check for Rune changes, pull `../rune` and compare those values.

Stillwater Drafting has no star and glow layers in the sidebar. The twinkle animation made Chromium blur the sidebar again on each frame. Remove them again when you paste a new upstream Stillwater CSS.

After a merge, check these in a Drafting theme:

| Look                                             | Depends on                                                                                                                                                                                                              |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3px corners on Tailwind `rounded-xl` and larger  | `--radius-xl`, `--radius-2xl`, `--radius-3xl`, `--control-radius`, and the `.rounded-xl`, `.rounded-2xl`, `.rounded-3xl` classes                                                                                        |
| Wave only while the agent works                  | `[data-slot="composer-wave"]` as a direct child of `composer-host` and `data-chat-composer-main-surface`; button labels `Stop generation`, `Stopping`, `Queue message`, `Steer message` in `ComposerPrimaryActions.tsx` |
| Edge on the input area when a banner is attached | `[data-composer-banner-surface="attached"]` inside `composer-host`; `data-chat-composer-main-surface`                                                                                                                   |
| Banner corners                                   | `[data-composer-banner-surface]::before`, `composer-banner-attachment` slot                                                                                                                                             |
| Corner ticks                                     | `[data-user-message-bubble]`, `[data-thread-item] [data-sidebar-row][aria-current="page"]`                                                                                                                              |
| Rune raised message bubble                       | `[data-user-message-bubble]`                                                                                                                                                                                            |
| Rune floating and overlay shadows                | The popup slots in the [Videorc look](#videorc-look) table                                                                                                                                                              |
| Rune input shadow                                | `[data-slot="input-control"].border:not(.shadow-none)`, `[data-slot="select-trigger"].bg-background`                                                                                                                    |

## Glass theme

"Carbonfox Drafting Glass", "Stillwater Drafting Glass", and "T3 Code Drafting Glass" are CSS only. `themes --apply` publishes `<id>-glass.json` for each `local-fork/themes/environment/<id>-glass.css`, with `local-fork/glass.css` added after `<id>.css`. `glass.css` turns off the stock blur layer on the composer (`::before`) and blurs the composer host, the attached banners, and the input area itself, with `--dg-glass` as the tint.

The themes once bent the reply text at the composer rim with the [Glisse](https://github.com/0kzh/glisse) library (`glisse@1.0.0`), a patch to it, and four mount points in app code. That was removed because the look was close to the blur alone. The patch raised the glass size limit, drew one displacement ray, and fixed a filter leak. The Glisse glass layers were `GlassLayer.tsx` and `useGlassTheme.ts`, mounted in `ComposerSurface.tsx`, `ChatComposer.tsx`, `ComposerBanner.tsx`, and `TimelineOverlays.tsx`.

To bring it back:

1. Run `git revert $(git log --format=%h --grep "remove Glisse")`. This restores the code, the patch, the `glisse` pins in `pnpm-workspace.yaml` and `scripts/local-fork.sh`, the lockfile, and the old `glass.css`. If it conflicts after a `sync`, take the old files from that commit with `git show <hash>^:<path>`.
2. Run `vp i`, then `scripts/local-fork.sh build`.
3. Run `scripts/local-fork.sh themes --apply`.

After a merge, check these in a Glass theme:

| Look                                   | Depends on                                                                       |
| -------------------------------------- | -------------------------------------------------------------------------------- |
| Blurred composer, no stock blur layer  | `[data-slot="composer-host"]`, `[data-slot="composer-shell"]` `::before`         |
| Blur on attached banner and input area | `[data-composer-banner-surface="attached"]`, `[data-chat-composer-main-surface]` |

## Performance check

Measure a look or motion change in Electron on the hardware GPU. Headless Chromium uses SwiftShader, so the CPU does the GPU work and the numbers are too high. Headless Chrome is correct only for style recalculation, such as a slow `:has()` selector.

1. Start `vp run dev`. Copy the themes to test from `~/.t3/userdata/themes/` to `~/.t3/dev/themes/`. Do not start a server against `~/.t3/userdata`.
2. Outside the repo, make a small Electron app that sets `remote-debugging-port` `9333` and opens one `BrowserWindow` with `backgroundThrottling: false` on the display with the highest refresh rate.
3. Start it with the repo Electron binary and `env -u ELECTRON_RUN_AS_NODE`. Pi and T3 set that variable, and Electron then runs as Node.
4. Connect with `chromium.connectOverCDP` from `scripts/node_modules/playwright-core`. Make sure `SystemInfo.getInfo` shows a hardware GPU and `gpu_compositing: enabled`.
5. Compare the two themes in the same build, in the order A B B A. Measure `SystemInfo.getProcessInfo` CPU for the renderer and GPU, idle paints with `Tracing`, and running animations.

## Keybinding SchemaError from another build

All T3 Code builds on this machine share `~/.t3/userdata/keybindings.json`. A build from another branch adds commands that Beta does not know, and Beta shows `SchemaError: Expected "..." at ["command"]` at startup. Run `scripts/local-fork.sh keybindings` to list the unknown commands. Back up the file, remove those entries, then open Beta again. To prevent it, do not open a build from another branch with `~/.t3/userdata`.
