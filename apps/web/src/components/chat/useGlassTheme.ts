import { useSyncExternalStore } from "react";

const GLASS_THEME_IDS = new Set(["carbonfox-drafting-glass", "stillwater-drafting-glass"]);

const themeIdListeners = new Set<() => void>();
let themeIdObserver: MutationObserver | undefined;

function subscribeThemeId(onChange: () => void) {
  themeIdListeners.add(onChange);
  if (!themeIdObserver) {
    themeIdObserver = new MutationObserver(() => {
      for (const listener of themeIdListeners) listener();
    });
    themeIdObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme-id"],
    });
  }
  return () => {
    themeIdListeners.delete(onChange);
    if (themeIdListeners.size > 0) return;
    themeIdObserver?.disconnect();
    themeIdObserver = undefined;
  };
}

const readIsGlass = () => GLASS_THEME_IDS.has(document.documentElement.dataset.themeId ?? "");

export function useGlassTheme() {
  return useSyncExternalStore(subscribeThemeId, readIsGlass, () => false);
}
