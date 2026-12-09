import { lazy, Suspense, type ComponentProps } from "react";

import { useRenderedAppearance } from "~/hooks/useTheme";

const Button = lazy(() => import("glisse").then((module) => ({ default: module.Button })));
const Toolbar = lazy(() => import("glisse").then((module) => ({ default: module.Toolbar })));

export function GlassButton(props: ComponentProps<typeof Button>) {
  const appearance = useRenderedAppearance();
  return (
    <Suspense fallback={null}>
      <Button data-theme={appearance} {...props} />
    </Suspense>
  );
}

export function GlassToolbar(props: ComponentProps<typeof Toolbar>) {
  const appearance = useRenderedAppearance();
  return (
    <Suspense fallback={null}>
      <Toolbar data-theme={appearance} {...props} />
    </Suspense>
  );
}
