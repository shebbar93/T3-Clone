import type { ComponentProps } from "react";

import { useStableCallback } from "~/hooks/useStableCallback";
import { Button } from "../ui/button";
import { GlassButton } from "./GlassControls";
import { useGlassTheme } from "./useGlassTheme";

type CitationCommentButtonProps = ComponentProps<typeof Button>;

function GlassCitationCommentButton({
  variant,
  ref,
  children,
  disabled,
  tabIndex,
  onClick,
  onPointerDown,
}: CitationCommentButtonProps) {
  const click = useStableCallback<[Parameters<NonNullable<typeof onClick>>[0]], void>((event) =>
    onClick?.(event),
  );
  const pointerDown = useStableCallback<[Parameters<NonNullable<typeof onPointerDown>>[0]], void>(
    (event) => onPointerDown?.(event),
  );
  return (
    <GlassButton
      data-slot="citation-comment-button"
      size="sm"
      variant={variant === "outline" || variant === "destructive-outline" ? "glass" : "filled"}
      destructive={variant === "destructive-outline"}
      ref={ref}
      disabled={disabled}
      tabIndex={tabIndex}
      onClick={click}
      onPointerDown={pointerDown}
    >
      {children}
    </GlassButton>
  );
}

export function CitationCommentButton(props: CitationCommentButtonProps) {
  const glass = useGlassTheme();
  return glass ? <GlassCitationCommentButton {...props} /> : <Button {...props} />;
}
