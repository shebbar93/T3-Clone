import type { ReactNode } from "react";
import { openLink } from "../bridge";

export function ExternalLink({
  href,
  children,
}: {
  readonly href: string;
  readonly children?: ReactNode;
}) {
  return (
    <span
      role="link"
      tabIndex={0}
      onClick={() => void openLink(href)}
      style={{ color: "var(--genui-accent)", cursor: "pointer", textDecoration: "underline" }}
    >
      {children}
    </span>
  );
}

export function Markdown({ children }: { readonly children?: ReactNode }) {
  return <span>{children}</span>;
}
