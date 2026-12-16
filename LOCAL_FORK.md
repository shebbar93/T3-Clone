# Local fork notes

This repo is a fork of [pingdotgg/t3code](https://github.com/pingdotgg/t3code).

Branch `local/pr-28191` is upstream `main` plus the local changes below. The genui cards MCP server and its Pi support are on branch `local/genui-mcp`, not on this branch.

`scripts/local-fork.sh` is the source of truth for the update, build, and checks. This file tells what is local, why, and how to remove it.

## Local changes

| Change                                                                                                                                                      | Why, and how to remove                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Composer block caret (`caret-shape: block` on `.composer-tiptap` in `local-fork/videorc-theme.css`)                                                         | Local preference. Applies only during IME input. Needs Chromium 144 or later.                                                                                                                                                                                                                                                                                                            |
| Smooth block caret (`composer-smooth-caret.ts`, `composer-smooth-caret.css`, `ComposerPromptEditorTiptap.tsx`)                                              | Local preference. The caret glides like [Incipit](https://github.com/caelyreth/incipit) and blinks at 30 fps. Themes can set `--composer-caret-color` and `--composer-caret-text`. Remove: delete the two files, then the import and the array entry.                                                                                                                                    |
| Allo font features (`local-fork/videorc-theme.css`, `--font-*-features` in `apps/web/src/index.css`, `appearanceFonts.ts`)                                  | Dotted zero and open figures for the [Allo](https://allo.joshpuckett.me/) font. Code and diffs reset to `normal`. Intel One Mono slots get its ligature features.                                                                                                                                                                                                                        |
| No hover title on HTML documents (`aria-label` on the `<iframe>` in `BrowserDocumentFrame.tsx`)                                                             | Local preference. An `<iframe>` `title` shows as a tooltip.                                                                                                                                                                                                                                                                                                                              |
| Thread details hidden by default (`rightPanelStore.ts`)                                                                                                     | Local preference.                                                                                                                                                                                                                                                                                                                                                                        |
| Electron `45.2.3` (`apps/desktop/package.json`), `node-abi` `4.40.0` (`pnpm-workspace.yaml`)                                                                | Electron 44 draws a typed `->` as `>`. `sync` keeps the pins. `upstream-status` tells when to remove them.                                                                                                                                                                                                                                                                               |
| Videorc look (`local-fork/`)                                                                                                                                | Published as environment themes. No app code. See [Videorc themes](#videorc-themes).                                                                                                                                                                                                                                                                                                     |
| pstack-pi setup (`pstack-pi/`, ignored by `vp fmt` and `vp lint` in `vite.config.ts`)                                                                       | Local tooling. No app code. See `pstack-pi/README.md`.                                                                                                                                                                                                                                                                                                                                   |
| Glass composer (`GlassLayer.tsx`, `useGlassTheme.ts`, `ComposerSurface.tsx`, `ChatComposer.tsx`, `ComposerBanner.tsx`, `TimelineOverlays.tsx`, `glisse`)    | The Drafting Glass themes bend the reply text under the composer. See [Glass theme](#glass-theme).                                                                                                                                                                                                                                                                                       |
| Composer focus (`composer.focus` in contracts, `ChatView.tsx`, `KeybindingsSettings.logic.ts`)                                                              | Puts focus in the prompt box. No default key. Cmd+W puts focus in the prompt box when no right panel surface is left.                                                                                                                                                                                                                                                                    |
| Thread cycle (`resolveAdjacentThreadId` in `Sidebar.logic.ts`)                                                                                              | `thread.previous` and `thread.next` go around the list.                                                                                                                                                                                                                                                                                                                                  |
| First working thread (`thread.firstWorking` in contracts, `packages/shared/src/keybindings.ts`, `Sidebar.tsx`)                                              | `mod+shift+w` goes to the first thread in the Working section.                                                                                                                                                                                                                                                                                                                           |
| Latest turn diff (`diff.latestTurn` in contracts, `useRightPanelActions.ts`)                                                                                | Opens Changes on the latest turn. No default key, because `mod+shift+d` is dictation.                                                                                                                                                                                                                                                                                                    |
| Pele diagram look (`.pele` in `apps/web/src/index.css`, `MermaidDiagram.tsx`, `apps/mobile/src/native/MermaidCodeBlock.tsx`)                                | Local preference. Do not set `--pele-font` on `.pele`: a font that differs from the container makes Pele lay out each diagram two times. Keep web and mobile colors the same. Remove: `git revert 309ad68ac4 e1d0ad67b8`.                                                                                                                                                                |
| Selection toolbar at the end of the selection (`AssistantSelectionToolbar.tsx`, `resolveAssistantCitationEndRect` in `assistantTextSelection.ts`)           | Local preference. Remove: `git revert e92a8c3726`.                                                                                                                                                                                                                                                                                                                                       |
| Boxed markdown tables (`MarkdownTable.tsx`, `.chat-markdown-table-container` in `apps/web/src/index.css`)                                                   | From upstream branch `maria/redesign/6-workspace-panes`, web only. When upstream merges the redesign, take upstream's files. Remove: `git revert 536850fa0d 8f244dfd29`.                                                                                                                                                                                                                 |
| No `:root:has()` for the minimap audio wave (`apps/web/src/index.css`, `audiblePlaybackEvents` in `documentActivity.ts`, each `<audio>` component)          | Upstream's `:has(audio:playing ...)` rule makes Chrome restyle the full page after each DOM change. A new `<audio>` must spread `audiblePlaybackEvents` and call `setMediaAudible(element, false)` on unmount. `guards` checks this.                                                                                                                                                     |
| No `*` on the right of a `:has()` (Tailwind `4.3.5` in `pnpm-workspace.yaml`; `autocomplete.tsx`, `combobox.tsx`, `input-group.tsx`, `ComposerSurface.tsx`) | With a `:root:has()` rule, `A:has(b) *` makes Chrome restyle the full page. Tailwind `4.3.5` compiles `group-has-*` without `*`. `has-*:*:`, `has-*:**:`, `group-has-*:**:` and `not-group-has-*` still compile with `*`, so write `[&:has(b)_.c]:` or `[:where(.g):has(b)_&_.c]:`. `sync` keeps the pin. `guards` finds these variants. `upstream-status` tells when to remove the pin. |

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

Upstream has no CSS for all themes, so `themes --apply` publishes one environment theme for each palette with the Videorc CSS in `~/.t3/userdata/themes/`. The server watches the folder. `themes` without `--apply` changes nothing and exits with code 2 if a change is waiting. The publish code is `local-fork/videorc-themes.ts`. It validates each theme and refuses remote CSS, duplicate ids, and more than 32 files.

| Input in git                                              | Published as                                                               |
| --------------------------------------------------------- | -------------------------------------------------------------------------- |
| `local-fork/videorc-theme.css`                            | The `css` of each theme below                                              |
| Built-in palettes from `apps/web/src/themePalette.ts`     | `<name>-videorc.json`, "&lt;Name&gt; Videorc"                              |
| `local-fork/themes/custom/*.json` (exported from the app) | `<name>-videorc.json`, "&lt;Name&gt; Videorc"                              |
| `local-fork/themes/environment/*.json`                    | The same file name, with the CSS added                                     |
| `local-fork/themes/environment/<id>.css` (optional)       | Added after the Videorc CSS                                                |
| `drafting-flat.css`, `rune-buttons.css`                   | Added to each Drafting and Glass theme, before `<id>.css`                  |
| `drafting.css`, then `rune-elevation.css`                 | Added to each Drafting and Glass theme, after `<id>.css` (and `glass.css`) |

Change a theme:

1. Edit the input file in `local-fork/`. For a custom theme, download it from **Settings > Appearance** into `local-fork/themes/custom/`. For an environment theme, copy it into `local-fork/themes/environment/`.
2. Run `scripts/local-fork.sh themes`, then `scripts/local-fork.sh themes --apply`.
3. Commit the file.

To remove a theme, delete its input file and run `themes --apply`. Do not edit files in `~/.t3/userdata/themes/` and do not **Duplicate** a Videorc theme: `--apply` writes over them, and a copy gets no updates.

`drafting.css` gives sharp corners, corner ticks, and the [Quicksilver](https://github.com/kristianbonnici/t3-quicksilver-theme) (MIT) composer edge, which shows only while the agent works. `rune-elevation.css` and `rune-buttons.css` use the `v2-elevation-*` and `v2-overlay-*` values from [Rune](https://github.com/anomalyco/rune) (MIT) `themes/opencode/assets/theme.json`. To check for Rune changes, pull `../rune` and compare those values.

Stillwater Drafting has no star and glow layers in the sidebar. The twinkle animation made Chromium blur the sidebar again on each frame. Remove them again when you paste a new upstream Stillwater CSS.

After a merge, check these in a Drafting theme:

| Look                                             | Depends on                                                                                                                       |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 3px corners on Tailwind `rounded-xl` and larger  | `--radius-xl`, `--radius-2xl`, `--radius-3xl`, `--control-radius`, and the `.rounded-xl`, `.rounded-2xl`, `.rounded-3xl` classes |
| Wave only while the agent works                  | Composer button labels `Stop generation`, `Stopping`, `Queue message`, `Steer message` in `ComposerPrimaryActions.tsx`           |
| Edge on the input area when a banner is attached | `[data-composer-banner-surface="attached"]` inside `composer-host`; `data-chat-composer-main-surface`                            |
| Banner corners                                   | `[data-composer-banner-surface]::before`, `composer-banner-attachment` slot                                                      |
| Corner ticks                                     | `[data-user-message-bubble]`, `[data-thread-item] [data-sidebar-row][aria-current="page"]`                                       |
| Rune raised message bubble                       | `[data-user-message-bubble]`                                                                                                     |
| Rune floating and overlay shadows                | The popup slots in the [Videorc look](#videorc-look) table                                                                       |
| Rune input shadow                                | `[data-slot="input-control"].border:not(.shadow-none)`, `[data-slot="select-trigger"].bg-background`                             |

## Glass theme

"Carbonfox Drafting Glass" and "Stillwater Drafting Glass" are the only local themes with app code, because theme CSS cannot bend the page. `useGlassTheme.ts` mounts a Glisse `Glass` layer only when `<html data-theme-id>` is in `GLASS_THEME_IDS`. A new Glass theme needs its id there. `themes --apply` publishes `<id>-glass.json` for each `local-fork/themes/environment/<id>-glass.css`, with `local-fork/glass.css` added after `<id>.css`.

`patches/glisse@1.0.0.patch` is necessary. Without it, the composer shows only blur, with no error. `sync` puts the pin back and `build` stops if it is missing. The patch:

- Raises the glass size limit from 80,000 px² to 400,000 px². The composer is about 82,000 px².
- Draws one displacement ray when `--lg-glass-dispersion` is `0`. Three rays dropped 120 Hz to about 105 fps.
- Removes unused backdrop filters and limits the map caches. Glisse leaked one filter for each composer size.

Two rules keep the Scroll to end motion on the compositor:

- Put the entrance `scale` animation on `.chat-scroll-to-bottom`, not on the pill. A finished animation on an element blocks a later `scale` transition on it.
- Fade with `opacity` only on the glass and the button. An ancestor with `opacity` below 1 stops the glass from bending the page.

After a merge, check these in a Glass theme:

| Look                                    | Depends on                                                                                   |
| --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Reply text bends at the composer rim    | `Host` in `ComposerSurface.tsx`, the `data-theme-id` attribute on `<html>`, the Glisse patch |
| Scroll to end button is glass, no blur  | `ScrollToEndButton` in `TimelineOverlays.tsx`, `[data-scroll-to-end="true"]`                 |
| Scroll to end grows when pressed        | `.chat-scroll-to-bottom` > wrapper > glass + button in `TimelineOverlays.tsx`                |
| No blur layer above the glass           | `[data-slot="composer-host"]`, `[data-slot="composer-shell"]` `::before`                     |
| No glass rim while the agent works      | Composer button labels `Stop generation`, `Stopping`, `Queue message`, `Steer message`       |
| Glass on attached banner and input area | `[data-composer-banner-surface="attached"]`, `[data-chat-composer-main-surface]`             |

## Performance check

Measure a look or motion change in Electron on the hardware GPU. Headless Chromium uses SwiftShader, so the CPU does the GPU work and the numbers are too high. Headless Chrome is correct only for style recalculation, such as a slow `:has()` selector.

1. Start `vp run dev`. Copy the themes to test from `~/.t3/userdata/themes/` to `~/.t3/dev/themes/`. Do not start a server against `~/.t3/userdata`.
2. Outside the repo, make a small Electron app that sets `remote-debugging-port` `9333` and opens one `BrowserWindow` with `backgroundThrottling: false` on the display with the highest refresh rate.
3. Start it with the repo Electron binary and `env -u ELECTRON_RUN_AS_NODE`. Pi and T3 set that variable, and Electron then runs as Node.
4. Connect with `chromium.connectOverCDP` from `scripts/node_modules/playwright-core`. Make sure `SystemInfo.getInfo` shows a hardware GPU and `gpu_compositing: enabled`.
5. Compare the two themes in the same build, in the order A B B A. Measure `SystemInfo.getProcessInfo` CPU for the renderer and GPU, idle paints with `Tracing`, and running animations.

## Keybinding SchemaError from another build

All T3 Code builds on this machine share `~/.t3/userdata/keybindings.json`. A build from another branch adds commands that Beta does not know, and Beta shows `SchemaError: Expected "..." at ["command"]` at startup. Run `scripts/local-fork.sh keybindings` to list the unknown commands. Back up the file, remove those entries, then open Beta again. To prevent it, do not open a build from another branch with `~/.t3/userdata`.
