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
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-0.5 text-base sm:text-sm [&_svg]:-mx-0.5 [&_svg]:shrink-0 [&_svg]:size-4.5 sm:[&_svg]:size-4">
                {item.icon}
                {item.label}
              </span>
            ) : undefined,
            onSelect: () => select(g, i),
          })),
        )}
      />
    </Suspense>
  );
}
