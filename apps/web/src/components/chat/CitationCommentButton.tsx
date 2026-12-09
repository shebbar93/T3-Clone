import type { ComponentProps } from "react";

import { Button } from "../ui/button";
import { GlassButton } from "./GlassControls";
import { useGlassTheme } from "./useGlassTheme";

export function CitationCommentButton(props: ComponentProps<typeof Button>) {
  const glass = useGlassTheme();
  if (!glass) return <Button {...props} />;
  const { variant, ref, children, disabled, tabIndex, onClick, onPointerDown } = props;
  return (
    <GlassButton
      data-slot="citation-comment-button"
      size="sm"
      variant={variant === "outline" || variant === "destructive-outline" ? "glass" : "filled"}
      destructive={variant === "destructive-outline"}
      ref={ref}
      disabled={disabled}
      tabIndex={tabIndex}
      onClick={onClick}
      onPointerDown={onPointerDown}
    >
      {children}
    </GlassButton>
  );
}
