import { useCallback } from "react";
import { isRecord, preloadKey, RPC_TOOL, type CardPreload, type RpcMethod } from "../shared/card";
import { callTool } from "./bridge";

let preload: CardPreload = {};

export function setPreload(next: CardPreload): void {
  preload = next;
}

function firstText(content: unknown): string {
  if (!Array.isArray(content)) return "";
  for (const block of content) {
    if (isRecord(block) && block.type === "text" && typeof block.text === "string")
      return block.text;
  }
  return "";
}

function unwrap(result: unknown): unknown {
  if (!isRecord(result)) throw new Error("genui: malformed tool result");
  const text = firstText(result.content);
  if (result.isError === true) throw new Error(text || "genui: data call failed");
  const structured = result.structuredContent;
  if (isRecord(structured) && "result" in structured) return structured.result;
  return JSON.parse(text);
}

export function useRpc<M extends RpcMethod>(contract: {
  readonly name: M;
}): (input: Record<string, unknown>) => Promise<unknown> {
  const name = contract.name;
  return useCallback(
    (input: Record<string, unknown>) => {
      const cached = preload[preloadKey({ method: name, input })];
      if (cached !== undefined) return Promise.resolve(cached);
      return callTool({ name: RPC_TOOL, args: { method: name, input } }).then(unwrap);
    },
    [name],
  );
}
