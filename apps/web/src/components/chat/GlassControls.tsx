import { isValidElement, memo, Suspense, use, type ComponentProps, type ReactNode } from "react";
import type { Button as GlisseButton } from "glisse";

import { useStableCallback } from "~/hooks/useStableCallback";
import { useRenderedAppearance } from "~/hooks/useTheme";

import { loadGlisse } from "./loadGlisse";
import { useGlassTheme } from "./useGlassTheme";

type ToolbarProps = {
  label: string;
  items: { label: string; icon?: ReactNode; disabled?: boolean; onSelect?: () => void }[][];
};

const labelOf = (node: ReactNode) =>
  isValidElement<{ children?: ReactNode }>(node) ? node.props.children : node;

const itemsKey = ({ items }: ToolbarProps) =>
  items
    .flat()
    .map((item) => `${item.label}:${item.disabled}`)
    .join();

export const GlassButton = memo(
  function GlassButton(props: ComponentProps<typeof GlisseButton>) {
    const { Button } = use(loadGlisse());
    return <Button data-theme={useRenderedAppearance()} {...props} />;
  },
  (prev, next) => {
    const { children: prevChildren, ...prevRest } = prev;
    const { children: nextChildren, ...nextRest } = next;
    const nextEntries = new Map(Object.entries(nextRest));
    const prevEntries = Object.entries(prevRest);
    return (
      prevEntries.length === nextEntries.size &&
      prevEntries.every(
        ([key, value]) => nextEntries.has(key) && Object.is(nextEntries.get(key), value),
      ) &&
      Object.is(labelOf(prevChildren), labelOf(nextChildren))
    );
  },
);

function GlassPanelBody({ appearance, children }: { appearance: string; children: ReactNode }) {
  const { Glass } = use(loadGlisse());
  return (
    <Glass
      data-slot="citation-comment-glass"
      data-theme={appearance}
      style={{ padding: "8px 12px" }}
    >
      {children}
    </Glass>
  );
}

export function GlassPanel({ children }: { children: ReactNode }) {
  const glass = useGlassTheme();
  const appearance = useRenderedAppearance();
  if (!glass) return children;
  return (
    <Suspense fallback={children}>
      <GlassPanelBody appearance={appearance}>{children}</GlassPanelBody>
    </Suspense>
  );
}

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
