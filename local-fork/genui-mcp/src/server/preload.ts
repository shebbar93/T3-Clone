import * as NodeTimersPromises from "node:timers/promises";
import { imageSearches } from "paseo-plugin-genui/shared/core";
import { projectRequests } from "paseo-plugin-genui/shared/core/markdown";
import {
  parseChangesTarget,
  parsePathFilter,
  type ProjectRequest,
} from "paseo-plugin-genui/shared/core/project";
import type { UiNode } from "paseo-plugin-genui/shared/core/types";
import { optionalText } from "paseo-plugin-genui/shared/logic/values";
import {
  AGENT_ID,
  isRecord,
  MAX_PRELOAD_VALUE_BYTES,
  normalizeQuery,
  preloadKey,
  type PreloadKey,
  type RpcMethod,
} from "../shared/card";
import type { Route } from "./handlers";
import { log } from "./log";

export const PRELOAD_BUDGET_MS = 2500;
const MAX_PRELOAD_TOTAL_BYTES = 2 * 1024 * 1024;

interface Call {
  readonly method: RpcMethod;
  readonly input: Record<string, unknown>;
}

function projectCall({
  request,
  blockKey,
}: {
  readonly request: ProjectRequest;
  readonly blockKey: string;
}): Call | null {
  switch (request.kind) {
    case "changes":
    case "threads":
      return null;
    case "commits":
      return {
        method: "genui.project_commits",
        input: { agentId: AGENT_ID, blockKey, refresh: false },
      };
    case "pullRequest":
      return { method: "genui.project_pull_request", input: { agentId: AGENT_ID } };
    case "environments":
      return { method: "genui.project_environments", input: { agentId: AGENT_ID } };
  }
}

function changesCall({
  node,
  blockKey,
}: {
  readonly node: Record<string, unknown>;
  readonly blockKey: string;
}): Call | null {
  if (node.kind !== "node" || node.type !== "Changes" || !isRecord(node.props)) return null;
  const target = optionalText(node.props.target);
  const paths = parsePathFilter(node.props.paths);
  if (!parseChangesTarget(target).ok || !paths.ok) return null;
  return {
    method: "genui.project_changes",
    input: {
      agentId: AGENT_ID,
      target,
      paths: paths.value === null ? null : [...paths.value],
      blockKey,
      refresh: false,
    },
  };
}

function changesCalls({
  roots,
  blockKey,
}: {
  readonly roots: readonly UiNode[];
  readonly blockKey: string;
}): Call[] {
  const calls = new Map<PreloadKey, Call>();
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
    } else if (isRecord(value)) {
      const call = changesCall({ node: value, blockKey });
      if (call !== null) calls.set(preloadKey({ method: call.method, input: call.input }), call);
      Object.values(value).forEach(visit);
    }
  };
  roots.forEach(visit);
  return [...calls.values()];
}

export function staticCalls({
  roots,
  blockKey,
}: {
  readonly roots: readonly UiNode[];
  readonly blockKey: string;
}): Call[] {
  return [
    ...changesCalls({ roots, blockKey }),
    ...projectRequests(roots).flatMap((request) => projectCall({ request, blockKey }) ?? []),
    ...imageSearches(roots).map((query): Call => ({
      method: "genui.web_search",
      input: { query: normalizeQuery(query) },
    })),
  ];
}

export function fitsPreload(value: unknown): boolean {
  return jsonBytes(value) <= MAX_PRELOAD_VALUE_BYTES;
}

function jsonBytes(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value) ?? "");
}

export function capPreloadTotal(
  entries: Iterable<readonly [PreloadKey, unknown]>,
): Map<PreloadKey, unknown> {
  const kept = new Map<PreloadKey, unknown>();
  let total = 0;
  for (const [key, value] of entries) {
    total += jsonBytes(value);
    if (total > MAX_PRELOAD_TOTAL_BYTES) break;
    kept.set(key, value);
  }
  return kept;
}

export async function runCalls({
  calls,
  routes,
  budgetMs,
}: {
  readonly calls: readonly Call[];
  readonly routes: Readonly<Record<RpcMethod, Route>>;
  readonly budgetMs: number;
}): Promise<Map<PreloadKey, unknown>> {
  const done = new Map<PreloadKey, unknown>();
  const work = calls.map(({ method, input }) =>
    routes[method](input).then(
      (value) => {
        done.set(preloadKey({ method, input }), value);
      },
      (cause: unknown) =>
        log(`preload ${method} failed: ${cause instanceof Error ? cause.message : String(cause)}`),
    ),
  );
  const timer = new AbortController();
  await Promise.race([
    Promise.all(work),
    NodeTimersPromises.setTimeout(budgetMs, undefined, { signal: timer.signal }).catch(
      () => undefined,
    ),
  ]);
  timer.abort();
  return new Map([...done].filter(([, value]) => fitsPreload(value)));
}
