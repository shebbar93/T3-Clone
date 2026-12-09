import { isValidElement, memo, Suspense, use, type ComponentProps, type ReactNode } from "react";
import type { Button as GlisseButton, Toolbar as GlisseToolbar } from "glisse";

import { useRenderedAppearance } from "~/hooks/useTheme";
import { useStableCallback } from "~/hooks/useStableCallback";

import { loadGlisse } from "./loadGlisse";

type ButtonProps = ComponentProps<typeof GlisseButton>;
type ToolbarProps = ComponentProps<typeof GlisseToolbar>;
type ToolbarItem = { label: string; disabled?: boolean; onSelect?: () => void };

function sameNode(a: ReactNode, b: ReactNode): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((node, index) => sameNode(node, b[index]));
  }
  if (
    !isValidElement<{ children?: ReactNode }>(a) ||
    !isValidElement<{ children?: ReactNode }>(b)
  ) {
    return false;
  }
  return a.type === b.type && a.key === b.key && sameNode(a.props.children, b.props.children);
}

function sameProps<Props extends object>(prev: Props, next: Props, same: (key: string) => boolean) {
  const keys = Object.keys(prev);
  return keys.length === Object.keys(next).length && keys.every(same);
}

function GlassButtonBody(props: ButtonProps) {
  const { Button } = use(loadGlisse());
  return <Button {...props} />;
}

export const GlassButton = memo(
  function GlassButton(props: ButtonProps) {
    const appearance = useRenderedAppearance();
    return (
      <Suspense fallback={null}>
        <GlassButtonBody data-theme={appearance} {...props} />
      </Suspense>
    );
  },
  (prev, next) =>
    sameProps(prev, next, (key) =>
      key === "children"
        ? sameNode(prev.children, next.children)
        : Object.is(prev[key as keyof ButtonProps], next[key as keyof ButtonProps]),
    ),
);

const withoutHandlers = (items: ToolbarProps["items"]) =>
  JSON.stringify(items, (name, value) => (name === "onSelect" ? undefined : value));

const GlassToolbarBody = memo(
  function GlassToolbarBody(props: ToolbarProps) {
    const { Toolbar } = use(loadGlisse());
    return <Toolbar {...props} />;
  },
  (prev, next) =>
    sameProps(prev, next, (key) =>
      key === "items"
        ? withoutHandlers(prev.items) === withoutHandlers(next.items)
        : Object.is(prev[key as keyof ToolbarProps], next[key as keyof ToolbarProps]),
    ),
);

export function GlassToolbar({
  items,
  ...props
}: Omit<ToolbarProps, "items"> & { items: ToolbarItem[][] }) {
  const appearance = useRenderedAppearance();
  const select = useStableCallback((group: number, index: number) =>
    items[group]?.[index]?.onSelect?.(),
  );
  return (
    <Suspense fallback={null}>
      <GlassToolbarBody
        data-theme={appearance}
        {...props}
        items={items.map((group, groupIndex) =>
          group.map((item, index) => ({ ...item, onSelect: () => select(groupIndex, index) })),
        )}
      />
    </Suspense>
  );
}
