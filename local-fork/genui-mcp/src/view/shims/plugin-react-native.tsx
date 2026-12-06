import type { ReactNode } from "react";
import { ScrollView as RnScrollView, TextInput as RnTextInput } from "react-native-web";
import { Icon } from "./icons";

export { Icon };

export const ScrollView = RnScrollView;
export const TextInput = RnTextInput;

export { copyText, useRevealedText, useToast } from "./plugin-react-native-helpers";

function ModalRoot({
  title,
  icon,
  open,
  onOpenChange,
  children,
}: {
  readonly title: string;
  readonly icon?: ReactNode;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly children?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-label={title}
      onClick={() => onOpenChange(false)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 12,
        background: "color-mix(in srgb, var(--genui-surface0) 70%, transparent)",
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          maxWidth: "100%",
          maxHeight: "100%",
          overflow: "auto",
          borderRadius: 14,
          padding: 12,
          background: "var(--genui-surface1)",
          border: "1px solid var(--genui-border)",
          color: "var(--genui-foreground)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          {icon}
          <span style={{ flex: 1, fontWeight: 600 }}>{title}</span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => onOpenChange(false)}
            style={{
              background: "transparent",
              border: 0,
              padding: 4,
              cursor: "pointer",
              color: "inherit",
            }}
          >
            <Icon name="X" size={14} color="var(--genui-foregroundMuted)" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalContent({ children }: { readonly children?: ReactNode }) {
  return <div>{children}</div>;
}

export const Modal = Object.assign(ModalRoot, { Content: ModalContent });
