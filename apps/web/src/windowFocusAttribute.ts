export function startWindowFocusAttribute(win: Window = window) {
  const root = win.document.documentElement;
  const sync = () => root.toggleAttribute("data-window-inactive", !win.document.hasFocus());
  sync();
  win.addEventListener("focus", sync);
  win.addEventListener("blur", sync);
  return () => {
    win.removeEventListener("focus", sync);
    win.removeEventListener("blur", sync);
  };
}
