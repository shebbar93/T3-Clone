# Local notes for refurnish

This is a clone of [maria-rcks/refurnish](https://github.com/maria-rcks/refurnish), a custom frontend for the T3 Code desktop app. The local changes are commits on branch `local/custom`, on top of `main`. This file is only on this machine: `.git/info/exclude` hides it from Git.

## Paths

| Item | Path |
| --- | --- |
| This repo | `~/Documents/Github/personal/refurnish` |
| Build folder that the app loads | `/Users/srinidhi.hebbar/Documents/Github/personal/refurnish/apps/web/dist` |
| T3 Code fork (app and server) | `~/Documents/Github/personal/t3code` |
| Installed app | `~/Applications/T3 Code (Beta).app` |
| Saved frontend choice | `customFrontend` in `~/.t3/userdata/desktop-settings.json` |

The app loads the build folder directly. There is no copy, so do not move or delete it while refurnish is on.

## Remotes and push

**Push only to `personal`. Never push to `origin`: it belongs to another developer.**

| Remote | URL | Use |
| --- | --- | --- |
| `personal` | `git@github.com-personal:shebbar93/T3-Clone.git` | Push. Local branch `local/custom` goes to `refurnish/custom` |
| `origin` | `https://github.com/maria-rcks/refurnish` | Fetch only. Its push URL is `DISABLED` |

`T3-Clone` is public, and the T3 Code fork uses it also. Do not push refurnish to its `main` or to its `local/*` branches.

- Push new commits: `git push`. The Git config in this clone selects the remote and the branch.
- Push after a rebase: `git push --force-with-lease`.
- Commit as `shebbar93 <s.hebbar93@gmail.com>`, not with the work email. `gh` is signed in to the work account, so use `git` over SSH here.

Do this setup again after a new clone:

```sh
git config user.name shebbar93
git config user.email s.hebbar93@gmail.com
git remote set-url --push origin DISABLED
git remote add personal git@github.com-personal:shebbar93/T3-Clone.git
git config remote.pushDefault personal
git config remote.personal.push refs/heads/local/custom:refs/heads/refurnish/custom
git config --replace-all remote.personal.fetch '+refs/heads/refurnish/*:refs/remotes/personal/refurnish/*'
git config remote.personal.tagOpt --no-tags
```

## Turn on

1. Send or copy unsent drafts. The window reloads.
2. In T3 Code (Beta), open **View > Use Custom Frontend…**
3. Paste the build folder path from the table.
4. Select **Trust and Use**.

The app remembers the choice after a restart.

## Turn off

Select **View > Restore Bundled Frontend**. This works also when the page is blank or stuck. Threads and settings stay.

## Local changes

`git log main..local/custom` lists the commits. To remove a change, run `git revert <hash>`, then [build](#build).

| Change | Note |
| --- | --- |
| Details dividers do not restyle the full page (`threadWorkspace.css`) | Upstream ends the rule in `:has(...) ~ *`. Each DOM insert took about 150 ms on a 4,000 node test page, and 0.4 ms with this change. If upstream adds a new kind of row to `ThreadDetailsBlocks.tsx`, add its attribute to the list. |
| Smooth block caret | Same code as the T3 Code fork |
| Selection toolbar at the end of the selection | Same behavior as the T3 Code fork |
| No hover title on HTML documents | Same code as the T3 Code fork |
| `composer.focus`, `thread.firstWorking`, `diff.latestTurn` keys | Same code as the T3 Code fork |
| Pele diagram look | Same code as the T3 Code fork |
| Boxed tables (`MarkdownTable.tsx`, `index.css`) | Same look as the T3 Code fork. The copy menu is the refurnish one |
| Allo font features (`appearanceFonts.ts`, `index.css`) | Same code as the T3 Code fork. The values come from the environment themes |
| Pill shimmer (`ComposerActivityPill.tsx`) | The live text in the pill shimmers. `Thinking` and `Writing` show at once. Other steps keep the 1.5 second wait, and commands show `Working`. The shimmer is `ActivityShimmerOverlay`, a second copy of the label that moves with `transform`. Keep `px-0.5` on the wrapper, the overlay, and the outer label, and `-mx-0.5` on the wrapper and the outer label: without it, the left edge of `W` is cut when the pill is between two pixels |
| Live tool row shimmer (`TimelineWorkGroupRows.tsx`, `TimelineWorkEntryRow.tsx`) | Same overlay as the pill. The upstream class `live-tool-shine` is removed because it animates `background-position` and repaints all the time. If upstream uses that class in a new place, use the overlay there |
| Audio wave reads `data-audible` (`documentActivity.ts`, `index.css`) | Upstream uses a `:root :has(audio:playing)` rule. Each new `<audio>` that must move the wave needs `audiblePlaybackEvents`, and `setMediaAudible(audio, false)` when it unmounts |
| No `*` on the right of `:has()` (`autocomplete.tsx`, `combobox.tsx`, `input-group.tsx`, `ComposerSurface.tsx`, `classicLayout.css`) | A rule such as `A:has(b) *` can make Chrome restyle the full page. This is a guard: it gave no measured gain after the divider fix. Tailwind is pinned to 4.3.5 in `pnpm-workspace.yaml`, because 4.3.3 compiles `group-has-*` with a `*`. After an update, do the [CSS check](#css-check) |
| Composer wave (`ComposerWave.tsx`, `ComposerSurface.tsx`, `ChatComposer.tsx`, `classicLayout.css`) | Hidden without a Drafting or Glass theme. `local-fork/drafting.css` in the fork shows it and starts it from the button labels `Stop...`, `Send up next`, and `Steer message`. If upstream renames one, the wave stops with no error. The `classicLayout.css` rule keeps the wave above the bottom tray |

Thread details closed by default is a refurnish setting: **Settings > Appearance > Open thread details by default**.

## Pick upstream commits

Read this before you pick commits from upstream t3code into this repo, for example performance fixes.

- The installed app loads only `apps/web/dist` from this repo. The server comes from the T3 Code fork. The server code in this repo does not run.
- Pick only commits that change the web bundle: `apps/web`, and the parts of `packages/client-runtime`, `packages/contracts`, and `packages/shared` that `apps/web` imports.
- Do not pick commits that change only `apps/server`, `apps/desktop`, `packages/provider-*`, database migrations, or the CLI. Server and provider fixes (Pi too) go in the T3 Code fork.
- Find the candidates:

  ```sh
  cd ~/Documents/Github/personal/t3code
  git log --oneline <base>..upstream/main -- apps/web packages/client-runtime packages/contracts packages/shared
  ```

  Then run `git show --stat <sha>` on each commit. Skip it when no file is in the web bundle.
- Do not add database migrations here. The installed server owns the database.
- After the picks, [build](#build) and test in the installed app. Do not test with `vp run dev`: it starts the old server of this repo, and that server cannot open `~/.t3/userdata`.

## Update

A frontend can run commands with your permissions. Read the changes before you build them.

1. Mark the version that works now:

   ```sh
   cd ~/Documents/Github/personal/refurnish
   git switch local/custom
   git tag -f last-good
   ```

2. Get the new commits and read the changes:

   ```sh
   git fetch origin
   git log --oneline main..origin/main
   git diff main origin/main -- apps/web packages package.json pnpm-workspace.yaml
   ```

3. Move the local commits to the new version, then move `main`:

   ```sh
   git rebase --onto origin/main main local/custom
   git branch -f main origin/main
   ```

   This works also when upstream rewrote its history. If the rebase stops on a conflict, correct it and run `git rebase --continue` before you move `main`. To cancel, run `git rebase --abort`. Do not run `git reset --hard origin/main` on `local/custom`: it removes the local commits.

4. [Build](#build). The app reloads when the build is done.
5. Open a thread and send a short message.
6. If it works, run `git push --force-with-lease`. It goes to `personal`. See [Remotes and push](#remotes-and-push).

## Build

```sh
cd ~/Documents/Github/personal/refurnish
vp install
cd apps/web
vp build
```

Do not set `VITE_HTTP_URL` or `VITE_WS_URL`. The desktop app gives the server address.

## CSS check

Do this after an update, on the built CSS. It prints each `:has()` rule that has a `*` on its right side, or that starts at the page root. The correct result is `0 hits`.

```sh
cd ~/Documents/Github/personal/refurnish
perl .git/slow-has.pl apps/web/dist/assets/*.css
```

The script is in `.git`, so Git does not track it. Copy it also before you delete the repo folder.

## Go back to the last version

```sh
cd ~/Documents/Github/personal/refurnish
git switch --detach last-good
```

Then [build](#build). `local/custom` stays on the newer version. The next update starts at step 2 with `git switch local/custom`, so `last-good` stays on this version.

## Reinstall

1. [Turn off](#turn-off) refurnish.
2. Copy this file and `.git/slow-has.pl` to a different folder. Git does not have them. Push the local commits also: `git push`.
3. Delete the repo folder, then clone it:

   ```sh
   cd ~/Documents/Github/personal
   git clone https://github.com/maria-rcks/refurnish.git
   ```

4. In the new clone, do the setup in [Remotes and push](#remotes-and-push). Then run `git fetch personal` and `git switch -c local/custom --track personal/refurnish/custom`. Copy this file back, copy `slow-has.pl` to `.git`, and add `/LOCAL_FORK.md` to `.git/info/exclude`.
5. [Build](#build), then [turn on](#turn-on).

## Remove

1. [Turn off](#turn-off) refurnish.
2. Delete the repo folder.

## Problems

| Problem | Do this |
| --- | --- |
| Blank page, or a build failed | [Turn off](#turn-off), correct the build, then [turn on](#turn-on) |
| The app opens with its own frontend | The build folder was missing at startup. [Build](#build), then restart the app |
| It stopped working after a T3 Code update | [Turn off](#turn-off), then [update](#update). The new server can be too new for this frontend |
| A T3 Code feature is missing | refurnish can be behind T3 Code. [Turn off](#turn-off) to use the feature |

Do not use the `update.sh` installer from the README. It installs a ready-made build in `~/.local/share/classic-frontend`, not this one.
