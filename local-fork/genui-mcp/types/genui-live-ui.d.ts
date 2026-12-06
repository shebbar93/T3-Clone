import type { PluginTheme } from "@getpaseo/plugin";

export interface SpecBlockViewProps {
  readonly code: string;
  readonly complete: boolean;
  readonly stateKey: string;
  readonly scope: { readonly agentId: string };
  send(text: string): Promise<void>;
  readonly openFile: null;
  readonly playAudio: ((dataUrl: string) => Promise<void>) | null;
  readonly theme: PluginTheme;
  readonly compact: boolean;
  readonly platform: "web";
  readonly footerLabel?: string;
}

export function SpecBlockView(props: SpecBlockViewProps): import("react").ReactElement;
