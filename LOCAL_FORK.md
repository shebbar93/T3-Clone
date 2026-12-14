# Local fork notes

This repo is a fork of [pingdotgg/t3code](https://github.com/pingdotgg/t3code).

Branch `local/pr-28191` is upstream `main` plus these local changes. The genui cards MCP server and its Pi support are on branch `local/genui-mcp`, not on this branch.

| Change                                                                                                                                                                                                                                          | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Composer block caret (`caret-shape: block` on `.composer-tiptap` in `local-fork/videorc-theme.css`)                                                                                                                                             | Local preference. Part of the [Videorc themes](#videorc-themes). Needs Chromium 144 or later (Electron 45 has Chromium 156).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Smooth block caret (`composer-smooth-caret.ts`, `composer-smooth-caret.css`, `ComposerPromptEditorTiptap.tsx`)                                                                                                                                  | Local preference. The prompt box draws its own block caret. The caret glides to each new place, like [Incipit](https://github.com/caelyreth/incipit). The native caret returns during IME input. The `caret-shape: block` rules apply only during IME input. The caret fades in and out when it blinks. After 30 minutes with no change, it stops blinking and stays solid (`BLINK_CYCLES` in `composer-smooth-caret.ts`). The caret is gold `#c4a489` in all themes. A theme can change it with `--composer-caret-color` and `--composer-caret-text`. The variables are safe to leave in the themes. To remove the caret, delete the two `composer-smooth-caret` files. Then delete the import and the array entry in `ComposerPromptEditorTiptap.tsx`. Then delete this row.                                                                                                                                                                                                                                                                                                                                                                                              |
| Allo font features (`font-feature-settings: "cv05", "ss03"` on `html` in `local-fork/videorc-theme.css`, `--font-*-features` in `apps/web/src/index.css`)                                                                                       | Dotted zero and open figures for the [Allo](https://allo.joshpuckett.me/) Interface font. `.font-mono` and `--diffs-font-features` reset to `normal`, so code and diffs do not get them. When a font slot is Intel One Mono, `appearanceFonts.ts` sets `--font-sans-features`, `--font-mono-features`, or `--font-composer-features` to `"ss01", "ss02", "ss03"`. These replace the Allo features and turn on the Intel One Mono code ligatures (`->`, `=>`, `<=`). `apps/web/src/index.css` reads the variables in every theme: `--font-sans-features` on `html`, `--font-mono-features` on `pre`, `code`, `kbd`, `samp`, `.font-mono` and in `--diffs-font-features`, and `--font-composer-features` on `.composer-tiptap.ProseMirror`. Each one falls back to `normal`. Plain-text `pre` sets `--font-mono-features` to `normal`.                                                                                                                                                                                                                                                                                                                                        |
| No hover title on HTML documents (`aria-label` on the `<iframe>` in `HtmlRenderDocument`, `BrowserDocumentFrame.tsx`)                                                                                                                           | Local preference. An `<iframe>` `title` shows as a tooltip on hover over a rendered HTML file, such as a diagram. `aria-label` keeps the name for screen readers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Thread details hidden by default (`rightPanelStore.ts`, `rightPanelStore.test.ts`)                                                                                                                                                              | Local preference.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Electron `45.2.3` (`apps/desktop/package.json`), `node-abi` `4.40.0` (`pnpm-workspace.yaml`)                                                                                                                                                    | Electron 44 (Chromium 152) draws a typed `->` as `>` after the next space. Electron 45 (Chromium 156) draws the arrow correctly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Rune look (`local-fork/rune-theme.css`, published as "Stillwater Rune" and "Carbonfox Rune")                                                                                                                                                    | Components in the style of [Rune](https://github.com/anomalyco/rune). No app code change. See [Rune themes](#rune-themes).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Videorc look (`local-fork/`, published as environment themes)                                                                                                                                                                                   | Light skeuomorphic style from [Videorc UI](https://ui.videorc.com). No app code change. See [Videorc themes](#videorc-themes).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| pstack-pi setup (`pstack-pi/`, ignored by `vp fmt` and `vp lint` in `vite.config.ts`)                                                                                                                                                           | Local tooling for pstack with pi, herdr, Rex, and T3 Code. No app code. See `pstack-pi/README.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Glass composer (`GlassLayer.tsx`, `useGlassTheme.ts`, `ComposerSurface.tsx`, `ChatComposer.tsx`, `ComposerBanner.tsx`, `TimelineOverlays.tsx`, `glisse` in `apps/web/package.json`, `patches/glisse@1.0.0.patch`)                               | In "Carbonfox Drafting Glass" and "Stillwater Drafting Glass", the composer, its attached banners, and the Scroll to end button bend the reply text below them with [Glisse](https://github.com/0kzh/glisse) `Glass`. These are the only themes with app code. See [Glass theme](#glass-theme).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Composer focus (`ChatView.tsx`, `KeybindingsSettings.logic.ts`, `composer.focus` in `packages/contracts/src/keybindings.ts`, `ChatView.composerFocus.browser.test.tsx` and its entry in `oxlint-plugin-t3code/legacy-mock-soup-allowlist.json`) | The `composer.focus` command puts focus in the prompt box. It has no default key. Bind Ctrl+L in Settings > Keybindings. Cmd+W closes the selected right panel tabs. When no right panel surface is left, Cmd+W also puts focus in the prompt box.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Thread cycle (`resolveAdjacentThreadId` in `Sidebar.logic.ts`)                                                                                                                                                                                  | `thread.previous` and `thread.next` go around from the first thread to the last, and from the last to the first.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| First working thread (`thread.firstWorking` in contracts, `packages/shared/src/keybindings.ts`, `Sidebar.tsx`)                                                                                                                                  | `mod+shift+w` goes to the first thread in the Working section. If that thread is open, it stays open. Settings > Keybindings shows it as "Thread: First Working".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Latest turn diff (`diff.latestTurn` in contracts, `useRightPanelActions.ts`)                                                                                                                                                                    | Opens Changes on the latest turn of the thread. With no turn checkpoints, Changes opens on the branch view. It has no default key, because `mod+shift+d` stays on dictation. Bind `mod+shift+d` in Settings > Keybindings as "Diff: Open Latest Turn" and replace dictation. The turn list comes from upstream `readThreadCheckpointSummaries` in `entities.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Pele diagram look (`.pele` and `.chat-markdown-mermaid` in `apps/web/src/index.css`, `PELE_COLOR_VARIABLES` in `MermaidDiagram.tsx`, `PELE_SERIES` in `apps/mobile/src/native/MermaidCodeBlock.tsx`)                                            | Local preference. Mermaid diagrams use the card color as the diagram surface, 6px corners, heading weight 600, the app mono font, and 8 muted series colors. Dark mode has a lighter set of the same 8 colors. Only style values change. The diagram parse and layout do not change. Web sets the values as CSS variables. `PELE_COLOR_VARIABLES` copies them into the image for expand and export, because a standalone image cannot read the page CSS. Do not set `--pele-font` or `--pele-font-mono` on `.pele`. Pele measures labels with the font of the mount container. When the SVG has a different font, Pele lays out each diagram a second time, and the first render was 23% slower. `--pele-font-mono` is on `.chat-markdown-mermaid`, so the container and the SVG get the same value. Pele already gets the app sans font from the container. Mobile has no CSS, so `MermaidCodeBlock.tsx` sets the same values in the style object and picks the light or dark set from `themeAppearance`. Keep the web and mobile colors the same. To remove the look, run `git revert` on the two `feat(local)` and `perf(local)` Pele commits, then delete this row.     |
| Selection toolbar at the end of the selection (`AssistantSelectionToolbar.tsx`, `resolveAssistantCitationEndRect` in `assistantTextSelection.ts`, `AssistantCitationChip.tsx`)                                                                  | Local preference. Upstream puts the Cite and Ask in side chat toolbar at the left edge of the message. On a selection at the right, the toolbar is far from the selection. Here the right edge of the toolbar is at the end of the last selected line, the same point as the citation comment popup. The toolbar stays above the selection, and goes below only when there is no space above. The toolbar and the comment popup use one helper, `resolveAssistantCitationEndRect`. `AssistantSelectionToolbar.tsx` passes `anchorRight` minus the toolbar width as `anchorLeft`, so the shared upstream `resolveSelectionToolbarPosition` does not change. To remove the change, run `git revert e92a8c3726`, fix the conflict in `AssistantSelectionToolbar.tsx`, then delete this row.                                                                                                                                                                                                                                                                                                                                                                                    |
| Boxed markdown tables (`MarkdownTable.tsx`, `.chat-markdown-table-container` rules in `apps/web/src/index.css`)                                                                                                                                 | Local preference. The table look from the upstream redesign branch `maria/redesign/6-workspace-panes` (`maria-redesign` locally), for web and desktop only. A chat markdown table is in a box with 8px corners (`rounded-lg`, the same as code blocks) and a 1px `--border` rim. The header row has a fill and weight 500. Thin lines separate the rows and the columns. The edge fade shows only when the table is wider than the chat lane. A `ResizeObserver` compares the table width with the scroll viewport width. The redesign uses its own surface tokens (`surface-well`, `--well-fill`, `--table-header-fill`, `--hairline`) and surface styles (flat, aqua). This branch does not have them, so the fills are tints of `--foreground`. Thus the table follows each theme and the user message bubble. The redesign also changes `ui/table.tsx`, `VirtualTablePreview.tsx`, and the mobile tables. These are not here, because they need the redesign tokens and components. When upstream merges the redesign, take upstream's version of both files, then delete this row. To remove the change, run `git revert 536850fa0d 8f244dfd29`, then delete this row. |

A new command needs a label in `KeybindingsSettings.logic.ts` and its key in each `apps/web/src/i18n/translations/*.json`, or `KeybindingsSettings.logic.test.ts` fails. Get the key from `vp run @t3tools/web#i18n:generate`. Upstream uses GT v12, so the key is not the old hash. Do not commit the full output. It also changes many keys that are not local. Add only the new key, then run `vp run i18n:check`. After a merge that changes the GT version, take upstream catalogs and add the local keys again.

| Remote     | URL                                              |
| ---------- | ------------------------------------------------ |
| `origin`   | `git@github.com-personal:shebbar93/T3-Clone.git` |
| `upstream` | `https://github.com/pingdotgg/t3code.git`        |

The local app is installed at `~/Applications/T3 Code (Beta).app`.
It has no update feed, so it does not auto-update to upstream code.
Quit `T3 Code (Nightly)` before you open it. Both apps use the bundle id `com.t3tools.t3code`.

## Prerequisites

- Vite+ (`vp`). Install: `curl -fsSL https://vite.plus | bash`, then open a new terminal.
- Code-signing certificate `T3 Local Signing` in the login keychain. Create it once in Keychain Access: menu bar **Keychain Access > Certificate Assistant > Create a Certificate…**, Identity Type **Self Signed Root**, Certificate Type **Code Signing**. The install step signs with it, so the app keeps the same identity after each rebuild and macOS does not ask again for the "t3code Safe Storage" keychain item. `security find-identity -p codesigning` shows it as `CSSMERR_TP_NOT_TRUSTED`. This is correct, and `codesign` still uses it.

## Script

`scripts/local-fork.sh` does the update, build, and checks. Run `scripts/local-fork.sh` with no command to see the commands. If a command fails and its error does not tell you the fix, use the [manual steps](#manual-steps) for that part.

| Command                 | What it does                                                                                                                                                                                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sync`                  | Merges `upstream/main`. It takes upstream's file for conflicts in `pnpm-lock.yaml`, `apps/desktop/package.json`, and `pnpm-workspace.yaml`. Then it puts back the Electron and `node-abi` minimum versions, runs `vp i`, commits, and runs `selectors` and `themes`. |
| `sync --continue`       | Use this after you resolve other conflicts by hand and `git add` them.                                                                                                                                                                                               |
| `check`                 | Typecheck and focused tests in `apps/web`, including the tests for each local change.                                                                                                                                                                                |
| `push`                  | Pushes the branch, then fast-forwards `origin/main` to `upstream/main`, so [PR #1](https://github.com/shebbar93/T3-Clone/pull/1) shows only local changes. It stops if this is not a fast-forward.                                                                   |
| `build [--allow-dirty]` | Stops if the tree is dirty, the dev Electron watcher runs from this repo, or the app is open. Builds the zip (the DMG target fails on this machine), installs the app to `~/Applications`, signs it, and runs `verify`.                                              |
| `verify`                | Checks the installed app: Electron `45.2.3` or higher.                                                                                                                                                                                                               |
| `selectors`             | Checks that each selector in the [Videorc look](#videorc-look) table still exists in `apps/web/src`.                                                                                                                                                                 |
| `upstream-status`       | Prints `KEEP` or `REMOVE` for the Electron and `node-abi` pins and the `caret-shape` rule only. Check the other local changes by hand. See [When upstream has the local fixes](#when-upstream-has-the-local-fixes).                                                  |
| `themes [--apply]`      | Without `--apply`, shows what would change in the published [Videorc themes](#videorc-themes) and changes nothing. With `--apply`, publishes them.                                                                                                                   |

Usual update:

1. `scripts/local-fork.sh sync`
2. `scripts/local-fork.sh check`
3. `scripts/local-fork.sh push`
4. `scripts/local-fork.sh build`
5. `scripts/local-fork.sh themes --apply`
6. Open the app and check the [Videorc look](#videorc-look) table.

If `build` stops on the dev watcher, stop it with the `kill <pid>` it prints. The watcher restarts the dev Electron app each time the build writes `apps/desktop/dist-electron`. The dev app then shows "This T3 home is unavailable".

## Videorc look

`local-fork/videorc-theme.css` restyles existing components with CSS selectors. It is not in the app code. The script publishes it as theme CSS, so a merge cannot conflict on it. But if upstream renames a selector below, that style stops with no error. `scripts/local-fork.sh selectors` finds a selector that was removed. It cannot show that the look is correct, so after a merge also check these in the app:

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

Upstream keeps custom CSS inside each theme. There is no CSS that applies to all themes. So `scripts/local-fork.sh themes --apply` publishes one environment theme for each palette, each with the Videorc CSS. The local T3 server reads them from `~/.t3/userdata/themes/` and sends them to the desktop app and the local web client. The server watches the folder, so you do not restart it.

| Input in git                                                                                        | Published as                                                                                                                |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `local-fork/videorc-theme.css`                                                                      | The `css` of each theme below                                                                                               |
| Built-in palettes from `apps/web/src/themePalette.ts` (T3 Code, T3 Chat, Grove, Ocean, Ember, Iris) | `<name>-videorc.json`, shown as "&lt;Name&gt; Videorc"                                                                      |
| `local-fork/themes/custom/*.json` (your custom themes, exported from the app)                       | `<name>-videorc.json`, shown as "&lt;Name&gt; Videorc". The original custom theme in the app does not change.               |
| `local-fork/themes/environment/*.json` (environment themes, such as Carbonfox)                      | The same file name. The CSS is added in place.                                                                              |
| `local-fork/themes/environment/<id>.css` (optional)                                                 | Added to the CSS of `<id>.json`, after the Videorc CSS.                                                                     |
| `local-fork/drafting-flat.css`                                                                      | Added to each environment theme whose id ends with `-drafting`, after the Videorc CSS. It makes the Videorc gradients flat. |
| `local-fork/rune-buttons.css`                                                                       | Added to each environment theme whose id ends with `-drafting`, after `drafting-flat.css` and before `<id>.css`.            |
| `local-fork/drafting.css`                                                                           | Added to each environment theme whose id ends with `-drafting`, after `<id>.css`.                                           |

The output depends only on the files in git, so the same commit always gives the same files. `themes` shows each file as `ADD`, `UPDATE`, `SAME`, or `REMOVE`, and exits with code 2 if a change is waiting. `~/.t3/userdata/themes/.videorc-manifest` lists the files that the script owns. If you remove an input, `--apply` removes its file. It shows other files in the folder as `OTHER` and does not change them.

It stops with an error and writes nothing if:

- A theme fails the server's `EnvironmentThemeFile` schema, or loses its CSS.
- The CSS loads a remote file (`url()`, `@import`, `image-set()`).
- Two inputs give the same id, or an id is reserved.
- The folder would have more than 32 theme files. The server reads only 32.

It writes each file to a temp file, then renames it, so the server never reads a partial file. It needs `bun`. The publish code is `local-fork/videorc-themes.ts`, which runs with `local-fork/bun-url-stub.ts` as a preload.

### Change the Videorc CSS

1. Edit `local-fork/videorc-theme.css`.
2. Run `scripts/local-fork.sh themes`. Each theme must show `UPDATE`.
3. Run `scripts/local-fork.sh themes --apply`.
4. Commit `local-fork/videorc-theme.css`.

### Add or change a custom theme

1. In the app, go to **Settings > Appearance**. On the theme card, click the download button. The file name is `<id>.json`.
2. Move the file to `local-fork/themes/custom/`. For a changed theme, replace the old file with the same name.
3. Run `scripts/local-fork.sh themes`, then `scripts/local-fork.sh themes --apply`.
4. Commit the file.

To remove a custom theme from the Videorc set, delete its file from `local-fork/themes/custom/`, then run `themes --apply`.

### Add or change an environment theme

1. Copy the theme file without the Videorc CSS to `local-fork/themes/environment/<id>.json`. If the file has a `css` field, the script replaces it.
2. Run `scripts/local-fork.sh themes`, then `scripts/local-fork.sh themes --apply`.
3. Commit the file.

Optional: put CSS for only this theme in `local-fork/themes/environment/<id>.css`. The script adds it after the Videorc CSS. If both set the same property, this file is used.

A theme id that ends with `-drafting` (Stillwater Drafting, Carbonfox Drafting) also gets `local-fork/drafting.css`: sharp corners, corner ticks, square icons, and the [Quicksilver](https://github.com/kristianbonnici/t3-quicksilver-theme) (MIT) composer edge. The edge shows only while the agent works. It is a metal rim with a wave on it. An idle composer has no rim. Reduce Motion stops the wave and keeps the metal rim.

`scripts/local-fork.sh selectors` does not check `drafting.css`. After a merge, also check these in a Drafting theme:

| Look                                             | Depends on                                                                                                                       |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 3px corners on Tailwind `rounded-xl` and larger  | `--radius-xl`, `--radius-2xl`, `--radius-3xl`, `--control-radius`, and the `.rounded-xl`, `.rounded-2xl`, `.rounded-3xl` classes |
| Wave only while the agent works                  | Composer button labels `Stop generation`, `Stopping`, `Queue message`, `Steer message` in `ComposerPrimaryActions.tsx`           |
| Edge on the input area when a banner is attached | `[data-composer-banner-surface="attached"]` inside `composer-host`; `data-chat-composer-main-surface`                            |
| Banner corners                                   | `[data-composer-banner-surface]::before`, `composer-banner-attachment` slot                                                      |
| Corner ticks                                     | `[data-user-message-bubble]`, `[data-thread-item] [data-sidebar-row][aria-current="page"]`                                       |

The Quicksilver edge runs in dark and light mode. Quicksilver has no light version, so light mode uses the same metal colors. Only the shadows change: `--qs-ring` and `--qs-drop` on `:root` and `.dark`. In light mode, an idle composer keeps its usual outline, because the edge rules apply only while the agent works.

Stillwater Drafting has no stars and no glow at the top of the sidebar. `stillwater-drafting.css` has no `--ob-stars` or `--ob-twinkle` layer and no `[data-slot="sidebar-inner"]::before` or `::after` rule. The twinkle animation sat inside the sidebar `backdrop-filter`, so Chromium blurred the sidebar again on each frame. In a headless Chromium test, it used about 30% of the GPU process when the app was idle. Remove the star and glow layers again when you paste a new upstream Stillwater CSS. While the agent works, the wave costs about 13% of the renderer. A lower `--qs-pace` step count decreases only GPU work, because Chromium calculates the style again on each frame.

To change the palette of an environment theme, change its file in `local-fork/themes/environment/`, not in `~/.t3/userdata/themes/`. The next `--apply` writes over the file in `~/.t3/userdata/themes/`.

### Use a theme

1. In the app, go to **Settings > Appearance**.
2. Select a theme with "Videorc" in its name, or Carbonfox, Carbonfox Drafting, or Stillwater Drafting.
3. Do not click **Duplicate** on a Videorc theme. A copy does not get later changes from `--apply`.

### Undo

- One theme: remove its input file, then run `themes --apply`.
- All themes: delete the files listed in `~/.t3/userdata/themes/.videorc-manifest`. For Carbonfox, copy `local-fork/themes/environment/carbonfox.json` to `~/.t3/userdata/themes/` to get the version without CSS.

### Backup

| Copy                                 | Kept by                                                                                |
| ------------------------------------ | -------------------------------------------------------------------------------------- |
| `local-fork/`                        | Git, on this branch and `origin`                                                       |
| `~/Documents/t3code-videorc-backup/` | Your disk, outside the repo. It has the CSS and the theme files from 16 November 2026. |

## Rune themes

`local-fork/rune-theme.css` restyles the components with the look of [Rune](https://github.com/anomalyco/rune) (MIT), the OpenCode UI kit. The values come from Rune's `themes/opencode/assets/theme.json` (elevations, hairlines, overlays) and `crates/rune-kit` (switch and keycap sizes). It does not change the Videorc themes.

The Rune buttons are in `local-fork/rune-buttons.css`. The Drafting themes also use this file, after `videorc-theme.css`, so they get the Rune buttons and keep the rest of the Videorc look.

For each `local-fork/themes/environment/<name>-drafting.json`, `themes --apply` also publishes `<name>-rune.json`, shown as "&lt;Name&gt; Rune". It uses the same palette, so a palette change goes to both themes.

| CSS of a Rune theme, in order                   | What it gives                                                                                         |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `local-fork/rune-buttons.css`                   | Rune buttons                                                                                          |
| `local-fork/rune-theme.css`                     | Other Rune components, the Videorc chromatic Send button, the block caret, and the Allo font features |
| `local-fork/themes/environment/<name>-rune.css` | Optional. `stillwater-rune.css` has the Stillwater background, starry sidebar, and code wells         |
| `local-fork/drafting.css`                       | Sharp corners, corner ticks, and the Quicksilver composer edge                                        |

After a merge, `scripts/local-fork.sh selectors` also checks the Rune selectors. Then check these in a Rune theme:

| Look                                          | Depends on                                                                                                |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Raised buttons with a 0.5px rim               | `[data-slot="button"]` with `.bg-primary`, `.bg-destructive`, `.bg-popover`, or `.bg-secondary`           |
| Small switch with a square knob               | `--thumb-size` and `data-size` on `[data-slot="switch"]`, `[data-slot="switch-thumb"]`                    |
| Neutral checkbox                              | `[data-slot="checkbox"]`, `[data-slot="checkbox-indicator"]`                                              |
| Hairline inputs                               | `[data-slot="input-control"]`, `[data-slot="select-trigger"].bg-background`                               |
| Flat fill on the selected sidebar row         | `.bg-sidebar-row-active`, `[role="treeitem"][aria-selected="true"]`, `[data-slot="toggle"][data-pressed]` |
| Raised message bubble with a border and ticks | `[data-user-message-bubble].bg-message`                                                                   |
| Floating panel and dialog shadows             | The popup slots in the [Videorc look](#videorc-look) table                                                |

To change the Rune look, edit `local-fork/rune-buttons.css` or `local-fork/rune-theme.css`, then run `scripts/local-fork.sh themes` and `scripts/local-fork.sh themes --apply`.

## Glass theme

"Carbonfox Drafting Glass" and "Stillwater Drafting Glass" are the Drafting themes with a glass composer. The original Drafting themes do not change.

These are the only local themes that need app code. Theme CSS cannot bend the page, so `GlassLayer.tsx` adds a Glisse `Glass` layer in four places: inside `composer-host` (`ComposerSurface.tsx`), inside each attached banner (`ComposerBanner.tsx`), inside the input area (`ChatComposer.tsx`), and behind the Scroll to end button (`TimelineOverlays.tsx`). `useGlassTheme.ts` adds the layer only when the theme id on `<html data-theme-id>` is in `GLASS_THEME_IDS`. Other themes do not load Glisse. A new Glass theme needs its id in `GLASS_THEME_IDS`.

For each `local-fork/themes/environment/<id>.json` that has a `<id>-glass.css` file, `themes --apply` publishes `<id>-glass.json`, shown as "&lt;Name&gt; Glass". It uses the same palette as `<id>.json`.

| CSS of a Glass theme, in order                 | What it gives                                                                                                                                                         |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `local-fork/videorc-theme.css`                 | Videorc look                                                                                                                                                          |
| `local-fork/drafting-flat.css`                 | Flat Videorc gradients                                                                                                                                                |
| `local-fork/rune-buttons.css`                  | Rune buttons                                                                                                                                                          |
| `local-fork/themes/environment/<id>.css`       | The CSS of the Drafting theme                                                                                                                                         |
| `local-fork/glass.css`                         | Layers behind the composer off, host tint and blur (`--dg-*`) before the glass mounts, Glisse settings (`--lg-*`), Scroll to end motion, no rim while the agent works |
| `local-fork/themes/environment/<id>-glass.css` | Glass tint (`--dg-glass`) for dark and light                                                                                                                          |
| `local-fork/drafting.css`                      | Sharp corners, corner ticks, and the Quicksilver composer edge                                                                                                        |

Glisse does not bend glass that is larger than 80,000 px². The composer is about 736×112 px (82,000 px²), so `patches/glisse@1.0.0.patch` sets the limit to 400,000 px². The patch also makes the glass cheaper:

| Patch change                                             | Why                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One displacement ray when `--lg-glass-dispersion` is `0` | Glisse always draws 3 rays (red, green, blue), so 6 displacement maps over the full composer. With 3 rays, a Chromium test at 120 Hz dropped to about 105 fps, and the renderer and GPU process each used about 2× the CPU of the Drafting blur. With 1 ray it stays at 120 fps. The Glass theme sets dispersion to `0`, so the rim has no color split. |
| Remove a backdrop filter when no glass uses it           | Glisse adds one SVG filter for each composer size and never removes it. Typing more lines or resizing the window added filters, and their memory, with no limit.                                                                                                                                                                                        |
| Limit the map and rim caches, and clear each map canvas  | The caches kept one PNG data URL for each size. A map canvas holds up to 8 MB until a late garbage collection.                                                                                                                                                                                                                                          |

`pnpm-workspace.yaml` pins `glisse` to `1.0.0` and applies the patch. On a conflict, `sync` takes upstream's `pnpm-workspace.yaml`, then puts the pin and the patch back. `build` stops if the patch is missing. Without the patch, the composer shows only blur, with no error.

Glisse loads after the composer shows on app start. Until then, `glass.css` paints the host with the same `--dg-glass` tint and blur as the glass, and a `--dg-rim` shadow that matches the Glisse rim (and, in light, its outer drop), so the composer does not change tone or edge when the glass arrives. The rim rule repeats `:root` three times so that it wins over the dark `box-shadow` in `drafting.css`, which loads after it. The Quicksilver `box-shadow` while the agent works still wins.

When a banner is attached to the composer, the theme hides the host glass. The banner and the input area then each have their own glass (`composer-banner-glass`, `composer-card-glass`), and their frosted layers are off. Until Glisse loads, they use the same tint and blur as the host. The input area glass is hidden when no banner is attached.

`scripts/local-fork.sh selectors` does not check the Glass theme. After a merge, check these in a Glass theme:

| Look                                    | Depends on                                                                                   |
| --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Reply text bends at the composer rim    | `Host` in `ComposerSurface.tsx`, the `data-theme-id` attribute on `<html>`, the Glisse patch |
| Scroll to end button is glass, no blur  | `ScrollToEndButton` in `TimelineOverlays.tsx`, `[data-scroll-to-end="true"]`                 |
| Scroll to end grows when pressed        | `.chat-scroll-to-bottom` > wrapper > glass + button in `TimelineOverlays.tsx`                |
| No blur layer above the glass           | `[data-slot="composer-host"]`, `[data-slot="composer-shell"]` `::before`                     |
| No glass rim while the agent works      | Composer button labels `Stop generation`, `Stopping`, `Queue message`, `Steer message`       |
| Glass on attached banner and input area | `[data-composer-banner-surface="attached"]`, `[data-chat-composer-main-surface]`             |

The Scroll to end motion is CSS only, so the compositor runs it at the display rate. The pill grows 3% with a spring when pressed (Glisse mouse spring values, as `linear()` curves) and flashes. The button does not shrink, so the label and the glass move as one. The composer does not grow: it is a text surface, and a press there places the caret. Two rules keep the motion on the compositor:

- The entrance `scale` animation is on `.chat-scroll-to-bottom`, not on the pill. Chromium keeps a finished CSS animation on its element, and that blocks a later `scale` transition on the same element from the compositor (`kTargetHasIncompatibleAnimations`).
- Fade with `opacity` only on the glass and the button, not on an ancestor. An ancestor with `opacity` below 1 becomes the backdrop root, and the glass stops bending the page while it fades.

To change the glass tint, edit `local-fork/themes/environment/<id>-glass.css`. To change the glass for all Glass themes, edit `local-fork/glass.css`. Then run `themes` and `themes --apply`. To remove one Glass theme, delete its `<id>-glass.css` and run `themes --apply`.

## Performance check

Measure a local look or motion change in Electron on the hardware GPU. Do not use headless Chromium or `vp run report:client` for it. Headless Chromium draws with SwiftShader, a software GPU, so the CPU does the GPU work. In a headless test, the Glass theme showed 77% GPU process CPU at idle. In Electron on the hardware GPU, it showed 18%.

1. Start the dev server from the main checkout: `vp run dev`. It uses `~/.t3/dev`. Copy the themes that you test from `~/.t3/userdata/themes/` to `~/.t3/dev/themes/`. Do not start a server against `~/.t3/userdata`.
2. Make a small Electron app in a folder outside the repo: a `package.json` with `"main": "main.cjs"`, and a `main.cjs` that calls `app.commandLine.appendSwitch("remote-debugging-port", "9333")` and opens one `BrowserWindow` with `backgroundThrottling: false`. Put the window on the display with the highest `screen.getAllDisplays()[i].displayFrequency`.
3. Start it with the repo Electron binary: `env -u ELECTRON_RUN_AS_NODE node_modules/.pnpm/electron@*/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron <folder>`. Pi and T3 set `ELECTRON_RUN_AS_NODE=1`. With that variable, Electron runs as Node and cannot load `electron`.
4. Connect from a Node script with `chromium.connectOverCDP("http://127.0.0.1:9333")` from `scripts/node_modules/playwright-core`. Use `browser.contexts()[0]`. Add the session cookies from a paired browser state with `context.addCookies`.
5. Before you measure, make sure that `SystemInfo.getInfo` shows a hardware GPU (for example `ANGLE Metal Renderer: Apple M3 Pro`) and `gpu_compositing: enabled`. Count `requestAnimationFrame` calls for 120 frames to get the display rate. For 120 Hz, open the window on the built-in display. If you have only a 60 Hz display, also measure with `Emulation.setCPUThrottlingRate` at 4 to get a minimum.
6. Compare the two themes in the same build, in the order A B B A. To select a theme, set `t3code:theme` and `t3code:theme-halves:v1` (`{"light":id,"dark":id}`) in `localStorage` and load the page again.

| Measure                     | How                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Idle CPU of each process    | `SystemInfo.getProcessInfo` `cpuTime` for `renderer` and `GPU`, 10 s, once with the composer focused and once with it blurred |
| Repaint at idle             | `Tracing` with `devtools.timeline` for 3 s: count `Paint`, `Layout`, `UpdateLayoutTree`                                       |
| Running animations at idle  | `document.getAnimations()` with `playState === "running"`                                                                     |
| Frame time and long tasks   | `requestAnimationFrame` deltas and a `longtask` `PerformanceObserver` while you scroll and type                               |
| Re-renders for one keypress | A `__REACT_DEVTOOLS_GLOBAL_HOOK__` stub in `addInitScript` that counts commits and rendered `Glass` fibers                    |
| Heap                        | `HeapProfiler.collectGarbage` two times, then `Performance.getMetrics` `JSHeapUsedSize`                                       |
| Glass filter leak           | Count `filter[id^="glisse-backdrop-"]` after 12 window resizes                                                                |

The last check (Carbonfox Drafting against Carbonfox Drafting Glass, Apple M3 Pro, 60 Hz display, dev build) found:

| Measure                                       | Drafting          | Drafting Glass    |
| --------------------------------------------- | ----------------- | ----------------- |
| Idle, composer blurred: renderer / GPU        | 0.1–0.3% / 0–0.2% | 0.1–0.3% / 0–0.2% |
| Idle, composer focused: renderer / GPU        | 2.8–7.9% / 11%    | 9.1–14.3% / 17%   |
| Paints in 3 s of idle                         | 0                 | 0                 |
| Glass renders and `--lg-*` writes for 38 keys | 0 / 0             | 0 / 0             |
| Heap after the flow                           | 146.0 MB          | 146.6 MB          |
| Glass filters after 12 resizes                | 0                 | 2                 |

The focused row above was measured before the caret change below.

Each change to the caret opacity draws the composer blur or Glisse filter under the caret again. Incipit samples its caret fade at 30 fps (`CaretInterval` in Incipit `internal/ui/motion/caret.go`). The caret fade (`BLINK_KEYFRAMES` in `apps/web/src/composer-smooth-caret.ts`) uses the same curve and the same 30 fps steps. The fade before this change drew a new frame at each display refresh.

The last caret check (Apple M3 Pro, 120 Hz built-in display, composer focused, order new, old, old, new):

| Measure                         | Drafting, old fade | Drafting, 30 fps fade | Drafting Glass, old fade | Drafting Glass, 30 fps fade |
| ------------------------------- | ------------------ | --------------------- | ------------------------ | --------------------------- |
| Frames drawn in 3 s             | 360                | 90–97                 | 359–361                  | 90–96                       |
| Renderer CPU                    | 13.3–21.1%         | 11.6–17.2%            | 37.2–48.4%               | 15.7–22%                    |
| GPU process CPU                 | 31.4–41.9%         | 13–14.7%              | 40.6–46.7%               | 13.1–15.4%                  |
| Composer blurred: renderer, GPU | Not measured       | 0.1%, 0.1%            | Not measured             | 0.2%, 0%                    |

## Keybinding SchemaError from another build

All T3 Code builds on this machine use the same file, `~/.t3/userdata/keybindings.json`. This includes T3 Code (Beta), T3 Code (Nightly), and builds from other branches or repos, such as `local/redesign` or `maria-redesign`. At startup, each build adds its default keys to this file. If a build adds a command that T3 Code (Beta) does not know, Beta shows this error when it opens:

```
SchemaError: Expected "workspace.focusNext" | ... at ["command"] Expected a string matching template literal parts at ["command"]
```

Beta still opens. It ignores each bad entry, so those keys do not work. A `vp run dev` server uses `~/.t3/dev/keybindings.json`, and the same error can occur there.

On 2026-12-14, a `local/redesign` build added 49 entries for `layout.*`, `tab.*`, and `pullRequests.toggle`. Upstream `main` and this branch do not have these commands. The backup from before the fix is `~/.t3/userdata/keybindings.json.bak-redesign-20261214230844`.

The error also occurs if upstream removes or renames a command that is in the file. It also occurs if a `sync` removes a local command (`composer.focus`, `thread.firstWorking`, `diff.latestTurn`).

To fix the error:

1. Make a backup:

   ```bash
   cp ~/.t3/userdata/keybindings.json ~/.t3/userdata/keybindings.json.bak-$(date +%Y%m%d%H%M%S)
   ```

2. Find the commands that this branch does not know. Run this from the repo root:

   ```bash
   node -e 'for(const e of JSON.parse(require("fs").readFileSync(process.env.HOME+"/.t3/userdata/keybindings.json","utf8")))console.log(e.command)' | sort -u | while read c; do rg -q "\"$c\"" packages/contracts/src/keybindings.ts || echo "$c"; done
   ```

   A `script.<id>.run` command is valid, but this check shows it. Keep these commands.

3. Remove the entries for these commands from the file. Keep all the other entries. Then quit Beta and open it again.

To prevent the error, do not open a build from another branch with your real data in `~/.t3/userdata`. If you open one, it adds its entries again.

## When upstream has the local fixes

The quit error fix is in upstream `main` as [#33620](https://github.com/pingdotgg/t3code/pull/33620). This branch uses upstream's version.

The focus fix from [#28191](https://github.com/pingdotgg/t3code/pull/28191) is in upstream `main` as [#33525](https://github.com/pingdotgg/t3code/pull/33525). This branch uses upstream's version.

The composer ligature fix is in upstream `main` (`.composer-tiptap.ProseMirror` in `apps/web/src/index.css`). This branch uses upstream's version.

The Pi idle stop after 30 minutes is in upstream `main` as [#50837](https://github.com/pingdotgg/t3code/pull/50837) (`idleTimeoutMs: PI_IDLE_CACHE_WARMING_MS` in `packages/provider-pi/src/server/adapter.ts`). This branch uses upstream's version, so Pi has `canResumeAfterRestart: true` again.

Run `scripts/local-fork.sh upstream-status`. For each `REMOVE` line, remove that local change. If no local fix is left, build from `upstream/main` with the same steps.

## Manual steps

These are the steps that the script does. Use them when the script fails, or to see what it does.

### Get upstream updates

1. Merge upstream:
   ```sh
   cd ~/Documents/Github/personal/t3code
   git switch local/pr-28191
   git fetch upstream
   git merge upstream/main
   ```
2. If there is a conflict, fix the files, then `git add <file>` and `git commit`.
   If `apps/desktop/package.json` conflicts on `electron`, keep the higher version. Do not go below `45.2.3`. Keep `node-abi` new enough to know that Electron version, or the build fails with `Could not detect abi`.
   If `pnpm-lock.yaml` conflicts, take upstream's file (`git checkout --theirs pnpm-lock.yaml`), run `vp i` to put the local Electron and `node-abi` versions back, then `git add pnpm-lock.yaml`.
3. Install dependencies: `vp i`
4. Optional check:
   ```sh
   cd apps/web
   vp run typecheck
   vp test run src/lib/workspaceFocus.browser.test.ts src/components/ChatView.logic.browser.test.ts \
     src/components/ChatView.composerFocus.browser.test.tsx src/components/Sidebar.logic.test.ts \
     src/components/settings/KeybindingsSettings.logic.test.ts src/rightPanelStore.test.ts
   cd ../..
   ```
5. Push the branch, then move `origin/main` to `upstream/main`:
   ```sh
   git push
   git push origin upstream/main:main
   ```
   The second push keeps upstream changes out of [PR #1](https://github.com/shebbar93/T3-Clone/pull/1), so the PR shows only local changes. It must be a fast-forward. Do not add commits to `origin/main`.

### Build and install the app

The DMG target fails on this machine (`hdiutil: couldn't unmount ... Resource busy`). Use the zip target.

The build uses the working tree, so uncommitted files go into the app. Run `git status` first.

Stop `vp run dev:desktop` before you build. Its watcher (`scripts/dev-electron.mjs`) restarts the dev Electron app each time the build writes `apps/desktop/dist-electron`. The dev app then shows "This T3 home is unavailable", because the `vp run dev` server already owns the repo's `.t3`. The watcher can stay after its terminal closes. To find it:

```sh
ps -axo pid,ppid,command | grep '[d]ev-electron.mjs'
lsof -a -p <pid> -d cwd
```

If the cwd is `apps/desktop` in this repo, stop it with `kill <pid>`.

1. Build:
   ```sh
   rm -f release/T3-Code-*-arm64.zip release/T3-Code-*-arm64.zip.blockmap
   node scripts/build-desktop-artifact.ts --platform mac --target zip --arch arm64
   ```
   The first line removes old zips. Upstream changes the version in the file name, and the install step accepts only one zip.
2. Quit the app, then install:
   ```sh
   rm -rf /tmp/t3zip
   ditto -x -k release/T3-Code-*-arm64.zip /tmp/t3zip
   rm -rf "$HOME/Applications/T3 Code (Beta).app"
   ditto "/tmp/t3zip/T3 Code (Beta).app" "$HOME/Applications/T3 Code (Beta).app"
   codesign --force --deep -s "T3 Local Signing" "$HOME/Applications/T3 Code (Beta).app"
   rm -rf /tmp/t3zip
   ```
3. Check the installed app:
   ```sh
   APP="$HOME/Applications/T3 Code (Beta).app"
   /usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$APP/Contents/Info.plist"
   /usr/libexec/PlistBuddy -c "Print :CFBundleVersion" "$APP/Contents/Frameworks/Electron Framework.framework/Resources/Info.plist"
   ```
   The first line is the app version from `apps/desktop/package.json`. The second line must be `45.2.3` or higher.
4. Run `scripts/local-fork.sh themes --apply`.
5. Open the app and check the [Videorc look](#videorc-look) table.

`/Applications` needs admin rights, so the app goes to `~/Applications`.

### Check upstream for the local fixes

To check the other fixes:

```sh
git show upstream/main:apps/desktop/package.json | grep '"electron"'
git show upstream/main:apps/web/src/index.css | grep -n 'caret-shape'
```

If upstream has Electron 45 or later, remove the local Electron and `node-abi` change.

After each merge, make sure that the Pele diagram look is still there:

```sh
rg -c 'pele-radius' apps/web/src/index.css apps/web/src/components/chat/MermaidDiagram.tsx apps/mobile/src/native/MermaidCodeBlock.tsx
```

The command must show each of the three files. If a file is missing, put back its part of the [Pele diagram look](#local-fork-notes) row.

If upstream sets `caret-shape` on `.composer-tiptap`, remove the `caret-shape` rule from `local-fork/videorc-theme.css`, then run `scripts/local-fork.sh themes --apply`.
If no local fix is left, build from `upstream/main` with the same steps.
