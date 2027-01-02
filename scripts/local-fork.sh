#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

BRANCH="local/pr-28191"
MIN_ELECTRON="45.2.3"
MIN_NODE_ABI="4.40.0"
MIN_TAILWIND="4.3.5"
TAILWIND_CATALOG='^  (tailwindcss|"@tailwindcss/(node|oxide|vite)"): '
SLOW_HAS_VARIANT='(^|[\s"'"'"'`])((group-|peer-)?(not-)?has-[^\s"'"'"'`]*:\*{1,2}:|not-(group|peer)-has-)'
CERT="T3 Local Signing"
APP="$HOME/Applications/T3 Code (Beta).app"

die() { echo "error: $*" >&2; exit 1; }
ok() { echo "ok: $*"; }
step() { echo "==> $*"; }

version_ge() { [ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -n1)" = "$2" ]; }

need_clean_tree() {
  [ -z "$(git status --porcelain)" ] || { git status --short; die "working tree is not clean"; }
}

need_branch() {
  [ "$(git branch --show-current)" = "$BRANCH" ] || git switch "$BRANCH"
}

cmd_prereqs() {
  command -v vp >/dev/null || die "vp not found. Install: curl -fsSL https://vite.plus | bash"
  security find-identity -p codesigning | grep -F "\"$CERT\"" >/dev/null || die "code-signing certificate \"$CERT\" not found. See LOCAL_FORK.md"
  ok "prerequisites"
}

pin_check() {
  local electron node_abi
  electron="$(node -p "require('./apps/desktop/package.json').dependencies.electron")"
  node_abi="$(sed -nE 's/^  node-abi: ([0-9.]+)$/\1/p' pnpm-workspace.yaml)"
  version_ge "$electron" "$MIN_ELECTRON" || die "electron $electron is below $MIN_ELECTRON. Run: $0 sync"
  version_ge "${node_abi:-0}" "$MIN_NODE_ABI" || die "node-abi ${node_abi:-missing} is below $MIN_NODE_ABI. Run: $0 sync"
  tailwind_check
  ok "electron $electron, node-abi $node_abi"
}

tailwind_check() {
  local versions version
  versions="$(grep -E "${TAILWIND_CATALOG}[0-9.]+$" pnpm-workspace.yaml | sed -E 's/.*: //')"
  [ "$(printf '%s\n' "$versions" | grep -c .)" = 4 ] || die "Tailwind catalog entries not found in pnpm-workspace.yaml"
  for version in $versions; do
    version_ge "$version" "$MIN_TAILWIND" || die "Tailwind $version is below $MIN_TAILWIND. Run: $0 sync"
  done
  ok "Tailwind $MIN_TAILWIND or later"
}

pin_electron() {
  local file=apps/desktop/package.json current
  current="$(node -p "require('./$file').dependencies.electron")"
  if version_ge "$current" "$MIN_ELECTRON"; then
    ok "electron $current"
  else
    node -e "
      const fs = require('fs');
      const text = fs.readFileSync('$file', 'utf8');
      fs.writeFileSync('$file', text.replace(/(\"electron\": \")[^\"]+(\")/, '\$1$MIN_ELECTRON\$2'));
    "
    ok "electron $current -> $MIN_ELECTRON"
  fi
}

pin_node_abi() {
  local file=pnpm-workspace.yaml current
  current="$(sed -nE 's/^  node-abi: ([0-9.]+)$/\1/p' "$file")"
  [ -n "$current" ] || die "node-abi override not found in $file"
  if version_ge "$current" "$MIN_NODE_ABI"; then
    ok "node-abi $current"
  else
    sed -i '' -E "s/^  node-abi: [0-9.]+$/  node-abi: $MIN_NODE_ABI/" "$file"
    ok "node-abi $current -> $MIN_NODE_ABI"
  fi
}

pin_tailwind() {
  local file=pnpm-workspace.yaml line version changed=0
  while IFS= read -r line; do
    version="${line##*: }"
    if ! version_ge "$version" "$MIN_TAILWIND"; then
      sed -i '' -E "s#^(${line%%: *}): ${version}\$#\1: $MIN_TAILWIND#" "$file"
      changed=1
    fi
  done < <(grep -E "${TAILWIND_CATALOG}[0-9.]+$" "$file")
  [ "$changed" = 1 ] && ok "Tailwind -> $MIN_TAILWIND"
  tailwind_check
}

resolve_conflicts() {
  local file unresolved=()
  while IFS= read -r file; do
    case "$file" in
      pnpm-lock.yaml | apps/desktop/package.json | pnpm-workspace.yaml)
        git checkout --theirs -- "$file"
        ok "took upstream $file"
        ;;
      *) unresolved+=("$file") ;;
    esac
  done < <(git diff --name-only --diff-filter=U)

  if [ "${#unresolved[@]}" -gt 0 ]; then
    printf '  %s\n' "${unresolved[@]}" >&2
    die "resolve these files by hand, git add them, then run: $0 sync --continue"
  fi
}

cmd_sync() {
  cmd_prereqs
  if [ "${1:-}" != "--continue" ]; then
    need_clean_tree
    need_branch
    step "fetch upstream"
    git fetch upstream
    step "merge upstream/main"
    git merge --no-edit upstream/main || true
  fi

  local merging=0
  git rev-parse -q --verify MERGE_HEAD >/dev/null && merging=1

  [ "$merging" = 1 ] && resolve_conflicts
  pin_electron
  pin_node_abi
  pin_tailwind

  step "vp i"
  vp i

  git add apps/desktop/package.json pnpm-workspace.yaml pnpm-lock.yaml
  if [ "$merging" = 1 ]; then
    [ -z "$(git diff --name-only --diff-filter=U)" ] || die "unresolved conflicts are left"
    git commit --no-edit
  elif ! git diff --cached --quiet; then
    git commit -m "chore(local): keep local pins after upstream merge"
  fi

  need_clean_tree
  cmd_selectors
  cmd_guards
  cmd_themes
  ok "sync done. Next: $0 check, then $0 push"
}

cmd_check() {
  cmd_guards
  step "typecheck and focused tests in apps/web"
  vp run check apps/web
  (
    cd apps/web
    vp test run src/lib/workspaceFocus.browser.test.ts src/components/ChatView.logic.browser.test.ts \
      src/components/ChatView.composerFocus.browser.test.tsx src/components/Sidebar.logic.test.ts \
      src/components/settings/KeybindingsSettings.logic.test.ts src/rightPanelStore.test.ts
  )
  ok "check"
}

cmd_push() {
  need_clean_tree
  need_branch
  git fetch --multiple origin upstream
  local base behind
  base="$(git merge-base HEAD upstream/main)"
  git merge-base --is-ancestor origin/main "$base" || die "origin/main is not an ancestor of the upstream commit in $BRANCH. Do not add commits to origin/main"
  step "push $BRANCH"
  git push
  step "fast-forward origin/main to ${base:0:10}"
  git push origin "$base:refs/heads/main"
  behind="$(git rev-list --count HEAD..upstream/main)"
  ok "push"
  [ "$behind" = 0 ] || echo "Note: upstream/main is $behind commits ahead. Run: $0 sync"
}

check_dev_watcher() {
  local pid cwd
  while read -r pid; do
    cwd="$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')"
    if [ "$cwd" = "$ROOT/apps/desktop" ]; then
      die "dev Electron watcher (PID $pid) runs in this repo. Stop it first: kill $pid"
    fi
  done < <(ps -axo pid=,command= | awk '/[d]ev-electron\.mjs/ {print $1}')
}

check_app_not_running() {
  if ps -axo comm= | grep -F "$APP/Contents/" >/dev/null; then
    die "quit \"$(basename "$APP" .app)\" first"
  fi
}

cmd_build() {
  cmd_prereqs
  if [ "${1:-}" != "--allow-dirty" ] && [ -n "$(git status --porcelain)" ]; then
    git status --short
    die "the build uses the working tree. Commit or stash first, or pass --allow-dirty"
  fi
  check_dev_watcher
  check_app_not_running
  pin_check
  step "build zip"
  rm -f release/T3-Code-*-arm64.zip release/T3-Code-*-arm64.zip.blockmap
  node scripts/build-desktop-artifact.ts --platform mac --target zip --arch arm64

  local zips=(release/T3-Code-*-arm64.zip)
  [ "${#zips[@]}" = 1 ] && [ -f "${zips[0]}" ] || die "expected exactly one release/T3-Code-*-arm64.zip"

  check_app_not_running
  step "install ${zips[0]} to $APP"
  local tmp
  tmp="$(mktemp -d)"
  trap "rm -rf '$tmp'" EXIT
  ditto -x -k "${zips[0]}" "$tmp"
  [ -d "$tmp/T3 Code (Beta).app" ] || die "zip has no \"T3 Code (Beta).app\""
  rm -rf "$APP"
  mkdir -p "$(dirname "$APP")"
  ditto "$tmp/T3 Code (Beta).app" "$APP"
  codesign --force --deep -s "$CERT" "$APP"

  cmd_verify
}

cmd_verify() {
  [ -d "$APP" ] || die "$APP not found"
  local version electron
  version="$(/usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$APP/Contents/Info.plist")"
  electron="$(/usr/libexec/PlistBuddy -c "Print :CFBundleVersion" "$APP/Contents/Frameworks/Electron Framework.framework/Resources/Info.plist")"

  ok "app version $version"
  version_ge "$electron" "$MIN_ELECTRON" || die "Electron $electron is below $MIN_ELECTRON"
  ok "Electron $electron"
  echo "Next: $0 themes, then open the app and check the Videorc look table in LOCAL_FORK.md"
}

selector_check() {
  local label="$1" first="$2"
  shift 2
  local lines
  lines="$(rg -F --no-filename -- "$first" apps/web/src || true)"
  for token in "$@"; do
    lines="$(printf '%s\n' "$lines" | rg -F -- "$token" || true)"
  done
  if [ -n "$lines" ]; then
    ok "$label"
  else
    echo "MISSING: $label ($first $*)" >&2
    return 1
  fi
}

cmd_selectors() {
  local failed=0
  selector_check "button slot" 'data-slot="button"' || failed=1
  selector_check "primary button" 'bg-primary' || failed=1
  selector_check "destructive button" 'bg-destructive' || failed=1
  selector_check "switch" 'data-slot="switch"' || failed=1
  selector_check "switch thumb" 'data-slot="switch-thumb"' || failed=1
  selector_check "checkbox indicator" 'data-slot="checkbox-indicator"' || failed=1
  selector_check "popover chips" 'bg-popover' || failed=1
  selector_check "secondary chips" 'bg-secondary' || failed=1
  selector_check "background chips" 'bg-background' || failed=1
  selector_check "keycaps" 'data-slot="kbd"' || failed=1
  selector_check "menu popup" 'data-slot="menu-popup"' || failed=1
  selector_check "select popup" 'data-slot="select-popup"' || failed=1
  selector_check "popover popup" 'data-slot="popover-popup"' || failed=1
  selector_check "tooltip popup" 'data-slot="tooltip-popup"' || failed=1
  selector_check "dialog popup" 'data-slot="dialog-popup"' || failed=1
  selector_check "chromatic Send button" 'isolate' 'overflow-hidden' 'rounded-full' || failed=1
  selector_check "composer shell" 'data-slot="composer-shell"' || failed=1
  selector_check "composer host" 'data-slot="composer-host"' || failed=1
  selector_check "composer outline" '--chat-composer-outline' || failed=1
  selector_check "composer main surface" 'data-chat-composer-main-surface' || failed=1
  selector_check "composer drop surface" 'data-chat-composer-surface' || failed=1
  selector_check "banner surface" 'data-composer-banner-surface' || failed=1
  selector_check "banner outline" '--chat-composer-attached-outline' || failed=1
  selector_check "active sidebar row" 'bg-sidebar-row-active' || failed=1
  selector_check "tree item" 'role="treeitem"' || failed=1
  selector_check "toggle" 'data-slot="toggle"' || failed=1
  selector_check "composer font features reset" 'composer-tiptap.ProseMirror' || failed=1
  selector_check "Drafting select trigger" 'data-slot="select-trigger"' || failed=1
  selector_check "Drafting message bubble" 'data-user-message-bubble' || failed=1
  selector_check "Drafting wave strips" 'data-slot="composer-wave"' || failed=1
  selector_check "Drafting wave in the composer" '{composerWave}' || failed=1
  selector_check "Rune input" 'data-slot="input-control"' || failed=1
  [ "$failed" = 0 ] || die "Selectors are missing. Update local-fork/videorc-theme.css, local-fork/drafting.css, or local-fork/rune-elevation.css, then run: $0 themes --apply"
}

slow_has_css() {
  perl -0777 -ne '
    s{/\*.*?\*/}{ (my $c = $&) =~ tr/\n//cd; $c }gse;
    my ($css, @scopes) = ($_, 0);
    while ($css =~ /([^{};]*)([{};])/g) {
      my ($text, $end, $start) = ($1, $2, $-[1]);
      if ($end eq "}") { pop @scopes if @scopes > 1; next }
      next if $end eq ";";
      my $parent = $scopes[-1];
      if ($text =~ /^\s*@/) { push @scopes, $parent; next }
      (my $sel = $text) =~ s/\\+.//gs;
      $sel =~ s/\[[^\[\]]*\]/[]/g;
      $sel =~ s/:has(\((?:[^()]++|(?1))*\))/\x01/g;
      1 while $sel =~ s/\(([^()]*)\)/join "\x02", grep { \/\x01\/ } split \/,\/, $1/ge;
      my ($has, $slow) = (0, 0);
      for my $one (split /,/, $sel) {
        if ($parent) { $one =~ s/&/\x01/g or $one = "\x01 $one" }
        $has = 1 if $one =~ /\x01/;
        $slow = 1 if $one =~ /\x01[^\x02]*\*/;
      }
      push @scopes, $has;
      next unless $slow;
      $start += length($1) if $text =~ /^(\s+)/;
      my $line = 1 + (substr($css, 0, $start) =~ tr/\n//);
      $text =~ s/\s+/ /g;
      print "$ARGV:$line: ", substr($text, 0, 300), "\n";
      $found = 1;
    }
    END { exit($found ? 0 : 1) }
  ' "$@"
}

has_guards() {
  local failed=0 css_files dirs=(apps/web/src apps/desktop/src)
  [ ! -d local-fork ] || dirs+=(local-fork)
  css_files="$(rg --files -g '*.css' -g '*.generated.ts' "${dirs[@]}")"
  if rg -n -U ':root:(is\(|has\()[^{]*:has\(' $css_files >&2; then
    echo "BACK: :root:has() rule. Remove the :has() part. See the :has() row in LOCAL_FORK.md" >&2
    failed=1
  else
    ok "no :root:has() rule in CSS"
  fi
  if slow_has_css $css_files >&2; then
    echo "BACK: * on the right of a :has() in CSS. Use a class or attribute in place of *. See the :has() row in LOCAL_FORK.md" >&2
    failed=1
  else
    ok "no * on the right of a :has() in CSS, nested rules included"
  fi
  if rg -n -P -g '!*.test.*' -g '!*.generated.ts' "$SLOW_HAS_VARIANT" apps/web/src apps/desktop/src >&2; then
    echo "BACK: slow :has() Tailwind variant. Use [&:has(b)_.c]: or [:where(.g):has(b)_&_.c]:. See the :has() row in LOCAL_FORK.md" >&2
    failed=1
  else
    ok "no slow :has() Tailwind variant in web or desktop"
  fi
  return "$failed"
}

cmd_guards() {
  local failed=0 file
  if [ -n "${1:-}" ]; then
    [ -d "$1/apps/web/src" ] || die "$1 is not a T3 Code checkout"
    cd "$1"
    has_guards || die "slow :has() rules in $1"
    return
  fi
  has_guards || failed=1
  for file in apps/web/src/index.css apps/web/src/components/chat/MermaidDiagram.tsx apps/mobile/src/native/MermaidCodeBlock.tsx; do
    if rg -q 'pele-radius' "$file"; then
      ok "Pele look in $file"
    else
      echo "MISSING: Pele look in $file. Put back its part from commits 309ad68ac4 and e1d0ad67b8" >&2
      failed=1
    fi
  done
  [ "$failed" = 0 ] || die "local changes are missing after the merge"
}

cmd_keybindings() {
  local file="${1:-$HOME/.t3/userdata/keybindings.json}" unknown
  [ -f "$file" ] || die "$file not found"
  unknown="$(node -e 'for (const e of JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))) console.log(e.command)' "$file" \
    | sort -u | grep -v '^script\..*\.run$' \
    | while read -r c; do rg -qF "\"$c\"" packages/contracts/src/keybindings.ts || echo "$c"; done)"
  if [ -z "$unknown" ]; then
    ok "all commands in $file are known"
  else
    printf 'UNKNOWN: %s\n' $unknown
    die "back up $file, remove the entries for these commands, then open the app again"
  fi
}

cmd_themes() {
  command -v bun >/dev/null || die "bun not found. Install: curl -fsSL https://bun.sh/install | bash"
  local mode=plan rc=0
  [ "${1:-}" = "--apply" ] && mode=apply
  bun --preload ./local-fork/bun-url-stub.ts local-fork/videorc-themes.ts "$mode" || rc=$?
  case "$rc" in
    0) ;;
    2) echo "Next: $0 themes --apply" ;;
    *) die "Videorc themes failed" ;;
  esac
}

cmd_upstream_status() {
  git fetch upstream
  local electron
  electron="$(git show upstream/main:apps/desktop/package.json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).dependencies.electron))")"
  if version_ge "$electron" "$MIN_ELECTRON"; then
    echo "REMOVE: Electron and node-abi pins (upstream has electron $electron)"
  else
    echo "KEEP:   Electron and node-abi pins (upstream has electron $electron)"
  fi

  local tailwind
  tailwind="$(git show upstream/main:pnpm-workspace.yaml | sed -nE 's/^  tailwindcss: ([0-9.]+)$/\1/p')"
  if version_ge "${tailwind:-0}" "$MIN_TAILWIND"; then
    echo "REMOVE: Tailwind pin (upstream has tailwindcss $tailwind)"
  else
    echo "KEEP:   Tailwind pin (upstream has tailwindcss ${tailwind:-unknown})"
  fi

  if git show upstream/main:apps/web/src/index.css | grep -q 'caret-shape'; then
    echo "REMOVE: composer caret change (upstream sets caret-shape). Check that it is on .composer-tiptap"
  else
    echo "KEEP:   composer caret change"
  fi
}

usage() {
  cat <<EOF
Usage: $0 <command>

  sync [--continue]       Merge upstream/main, keep local pins, run vp i, check Videorc selectors and themes
  check                   Local change guards, typecheck, and focused tests in apps/web
  push                    Push $BRANCH, fast-forward origin/main to the upstream commit in $BRANCH
  build [--allow-dirty]   Build the zip, install to $APP, sign, verify
  verify                  Verify the installed app
  selectors               Check that Videorc selectors still exist in apps/web/src
  guards [dir]            Check that merged upstream code did not undo local fixes. With dir, only the :has() checks there
  keybindings [file]      List commands in keybindings.json that this branch does not know (read only)
  upstream-status         Show which local changes upstream now has
  themes [--apply]        Show, or publish, the Videorc environment themes in ~/.t3/userdata/themes
EOF
}

case "${1:-}" in
  sync) shift; cmd_sync "$@" ;;
  check) cmd_check ;;
  push) cmd_push ;;
  build) shift; cmd_build "$@" ;;
  verify) cmd_verify ;;
  selectors) cmd_selectors ;;
  guards) shift; cmd_guards "$@" ;;
  keybindings) shift; cmd_keybindings "$@" ;;
  upstream-status) cmd_upstream_status ;;
  themes) shift; cmd_themes "$@" ;;
  *) usage; exit 1 ;;
esac
