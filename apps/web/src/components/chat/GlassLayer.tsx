import { Suspense, use, type CSSProperties } from "react";

import { useRenderedAppearance } from "~/hooks/useTheme";

import { loadGlisse } from "./loadGlisse";

const glassLayerStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  zIndex: 0,
  borderRadius: "inherit",
  pointerEvents: "none",
};

type GlassSlot =
  | "composer-glass"
  | "composer-banner-glass"
  | "composer-card-glass"
  | "scroll-to-end-glass"
  | "citation-comment-glass";

function GlassBackdrop({ slot, appearance }: { slot: GlassSlot; appearance: string }) {
  const { Glass } = use(loadGlisse());
  return <Glass data-slot={slot} data-theme={appearance} aria-hidden style={glassLayerStyle} />;
}

export function GlassLayer({ slot }: { slot: GlassSlot }) {
  const appearance = useRenderedAppearance();
  return (
    <Suspense fallback={null}>
      <GlassBackdrop slot={slot} appearance={appearance} />
    </Suspense>
  );
}
