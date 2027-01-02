import { observeResize } from "~/lib/observeResize";

const SETTLE_SECONDS = 0.3;
const DURATION_MS = 400;
const EASING_STOPS = 24;
const GROWTH_SELECTOR = "[data-composer-growth-target]";

function springEasing(): string {
  const omega = (2 * Math.PI) / SETTLE_SECONDS;
  const stops = Array.from({ length: EASING_STOPS }, (_, index) => {
    const seconds = (index / EASING_STOPS) * (DURATION_MS / 1000);
    return (1 - (1 + omega * seconds) * Math.exp(-omega * seconds)).toFixed(4);
  });
  return `linear(${[...stops, "1"].join(", ")})`;
}

const SPRING_EASING = springEasing();

export function pendingComposerGrowth(root: Element): number {
  let growth = 0;
  for (const element of root.querySelectorAll<HTMLElement>(GROWTH_SELECTOR)) {
    const target = Number(element.dataset.composerGrowthTarget);
    if (Number.isFinite(target)) growth += target - element.getBoundingClientRect().height;
  }
  return growth;
}

export function animateComposerGrowth(outer: HTMLElement | null): (() => void) | undefined {
  const inner = outer?.firstElementChild;
  const view = outer?.ownerDocument.defaultView;
  if (!outer || !inner || !view) return undefined;
  const reducedMotion = view.matchMedia("(prefers-reduced-motion: reduce)");
  let size = inner.getBoundingClientRect();
  let animation: Animation | null = null;

  const settle = () => {
    animation?.cancel();
    animation = null;
    delete outer.dataset.composerGrowthTarget;
  };

  const stop = observeResize(inner, () => {
    const next = inner.getBoundingClientRect();
    const previous = size;
    size = next;
    if (next.height === previous.height) return;
    const from = animation ? outer.getBoundingClientRect().height : previous.height;
    const focused = outer.contains(outer.ownerDocument.activeElement);
    if (
      reducedMotion.matches ||
      !focused ||
      next.width !== previous.width ||
      Math.abs(next.height - from) < 0.5
    ) {
      settle();
      return;
    }
    animation?.cancel();
    const running = outer.animate(
      { height: [`${from}px`, `${next.height}px`] },
      { duration: DURATION_MS, easing: SPRING_EASING },
    );
    animation = running;
    outer.dataset.composerGrowthTarget = String(next.height);
    running.addEventListener("finish", () => {
      if (animation !== running) return;
      animation = null;
      delete outer.dataset.composerGrowthTarget;
    });
  });

  return () => {
    stop();
    settle();
  };
}
