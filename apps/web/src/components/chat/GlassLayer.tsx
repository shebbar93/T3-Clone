import { lazy, Suspense, type CSSProperties } from "react";

import { useRenderedAppearance } from "~/hooks/useTheme";

const Glass = lazy(() => import("glisse").then((module) => ({ default: module.Glass })));

const glassLayerStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  zIndex: 0,
  borderRadius: "inherit",
  pointerEvents: "none",
};

export function GlassLayer({
  slot,
}: {
  slot:
    | "composer-glass"
    | "composer-banner-glass"
    | "composer-card-glass"
    | "scroll-to-end-glass"
    | "citation-comment-glass";
}) {
  const appearance = useRenderedAppearance();
  return (
    <Suspense fallback={null}>
      <Glass data-slot={slot} data-theme={appearance} aria-hidden style={glassLayerStyle} />
    </Suspense>
  );
}
