export function startWindowFocusAttribute() {
  const root = document.documentElement;
  const sync = () => root.toggleAttribute("data-window-inactive", !document.hasFocus());
  sync();
  window.addEventListener("focus", sync);
  window.addEventListener("blur", sync);
}
