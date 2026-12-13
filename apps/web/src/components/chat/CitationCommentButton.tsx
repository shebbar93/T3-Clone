import { Suspense, type ComponentProps } from "react";

import { useStableCallback } from "~/hooks/useStableCallback";

import { Button } from "../ui/button";
import { GlassButton } from "./GlassControls";
import { useGlassTheme } from "./useGlassTheme";

type CitationCommentButtonProps = ComponentProps<typeof Button>;

export function CitationCommentButton(props: CitationCommentButtonProps) {
  const glass = useGlassTheme();
  const { variant, ref, children, disabled, tabIndex } = props;
  const click = useStableCallback<[Parameters<NonNullable<typeof props.onClick>>[0]], void>(
    (event) => props.onClick?.(event),
  );
  const pointerDown = useStableCallback<
    [Parameters<NonNullable<typeof props.onPointerDown>>[0]],
    void
  >((event) => props.onPointerDown?.(event));
  if (!glass) return <Button {...props} />;
  return (
    <Suspense fallback={null}>
      <GlassButton
        data-slot="citation-comment-button"
        size="sm"
        variant={
          variant === "outline" || variant === "ghost-muted" || variant === "destructive-outline"
            ? "glass"
            : "filled"
        }
        destructive={variant === "destructive-outline"}
        ref={ref}
        disabled={disabled}
        tabIndex={tabIndex}
        onClick={click}
        onPointerDown={pointerDown}
      >
        {children}
      </GlassButton>
    </Suspense>
  );
}
