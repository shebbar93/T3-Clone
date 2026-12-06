import type * as rpcModule from "paseo-plugin-genui/shared/rpc";
import type { RpcContract } from "../shims/plugin-root";

type RpcModule = typeof rpcModule;

export type RpcContracts = {
  [
    K in keyof RpcModule as RpcModule[K] extends RpcContract ? RpcModule[K]["name"] : never
  ]: RpcModule[K];
};

export type RpcMethod = keyof RpcContracts;

export type PreloadKey = `${RpcMethod}:${string}`;

export type CardPayload = {
  readonly spec: string;
  readonly answer: string;
};

export type CardPreload = Readonly<Record<PreloadKey, unknown>>;

export const AGENT_ID = "t3-genui";
export const RESOURCE_URI = "ui://genui/view.html";
export const RPC_TOOL = "genui_rpc";
export const MAX_PRELOAD_VALUE_BYTES = 1024 * 1024;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    isRecord(inner)
      ? Object.fromEntries(
          Object.entries(inner).sort(([left], [right]) =>
            left < right ? -1 : left > right ? 1 : 0,
          ),
        )
      : inner,
  );
}

export function preloadKey({
  method,
  input,
}: {
  readonly method: RpcMethod;
  readonly input: unknown;
}): PreloadKey {
  return `${method}:${stableJson(input)}`;
}

export function cardKey(spec: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < spec.length; index++) {
    hash ^= spec.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `genui:${(hash >>> 0).toString(36)}`;
}

export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ").toLowerCase();
}

export function parseCardPayload(value: unknown): CardPayload | null {
  if (!isRecord(value)) return null;
  const { spec, answer } = value;
  if (typeof spec !== "string" || typeof answer !== "string") return null;
  return { spec, answer };
}

export function parseCardPreload(value: unknown): CardPreload {
  return isRecord(value) ? value : {};
}
