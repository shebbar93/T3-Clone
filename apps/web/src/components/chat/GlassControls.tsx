import { memo, Suspense, use, type ReactNode } from "react";

import { useStableCallback } from "~/hooks/useStableCallback";
import { useRenderedAppearance } from "~/hooks/useTheme";

import { loadGlisse } from "./loadGlisse";

type ToolbarProps = {
  label: string;
  items: { label: string; icon?: ReactNode; disabled?: boolean; onSelect?: () => void }[][];
};

const itemsKey = ({ items }: ToolbarProps) =>
  items
    .flat()
    .map((item) => `${item.label}:${item.disabled}`)
    .join();

const GlassToolbarBody = memo(
  function GlassToolbarBody({ label, items }: ToolbarProps) {
    const { Toolbar } = use(loadGlisse());
    return (
      <Toolbar
        data-slot="selection-toolbar"
        data-theme={useRenderedAppearance()}
        aria-label={label}
        items={items}
      />
    );
  },
  (prev, next) => prev.label === next.label && itemsKey(prev) === itemsKey(next),
);

export function GlassToolbar({ label, items }: ToolbarProps) {
  const select = useStableCallback((group: number, index: number) =>
    items[group]?.[index]?.onSelect?.(),
  );
  return (
    <Suspense fallback={null}>
      <GlassToolbarBody
        label={label}
        items={items.map((group, g) =>
          group.map((item, i) => ({
            ...item,
            icon: item.icon ? (
              <>
                {item.icon}
                {item.label}
              </>
            ) : undefined,
            onSelect: () => select(g, i),
          })),
        )}
      />
    </Suspense>
  );
}
