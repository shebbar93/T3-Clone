import type { ZodType } from "zod";

export interface RpcContract {
  readonly name: string;
  readonly input: ZodType;
  readonly output: ZodType;
}

export const defineRpc = <const C extends RpcContract>(contract: C): C => contract;

export type ThemeColorKey =
  | "surface0"
  | "surface1"
  | "surface2"
  | "border"
  | "foreground"
  | "foregroundMuted"
  | "accent"
  | "accentForeground"
  | "statusSuccess"
  | "statusWarning"
  | "statusDanger";

export interface PluginTheme {
  readonly colors: Readonly<Record<ThemeColorKey, string>>;
}
