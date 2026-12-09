import { isValidElement, memo, Suspense, use, type ComponentProps, type ReactNode } from "react";
import type { Button as GlisseButton } from "glisse";

import { useStableCallback } from "~/hooks/useStableCallback";
import { useRenderedAppearance } from "~/hooks/useTheme";

import { loadGlisse } from "./loadGlisse";

type ToolbarProps = {
  label: string;
  items: { label: string; disabled?: boolean; onSelect?: () => void }[][];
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
  (prev, next) =>
    prev.variant === next.variant &&
    prev.disabled === next.disabled &&
    Object.is(labelOf(prev.children), labelOf(next.children)),
);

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
          group.map((item, i) => ({ ...item, onSelect: () => select(g, i) })),
        )}
      />
    </Suspense>
  );
}
