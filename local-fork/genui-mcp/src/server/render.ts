import { actionsOnly, specProblems } from "paseo-plugin-genui/shared/fallback";
import { loadAgentFile } from "paseo-plugin-genui/server/data-source";
import {
  AGENT_ID,
  cardKey,
  preloadKey,
  type CardPayload,
  type CardPreload,
  type PreloadKey,
} from "../shared/card";
import type { PaseoApi } from "../shims/plugin-server";
import type { Route } from "./handlers";
import { capPreloadTotal, fitsPreload, PRELOAD_BUDGET_MS, runCalls, staticCalls } from "./preload";
import type { RpcMethod } from "../shared/card";

export type RenderOutcome =
  | { readonly kind: "problems"; readonly text: string }
  | { readonly kind: "card"; readonly payload: CardPayload; readonly preload: CardPreload };

const ACTIONS_ONLY =
  "The card has only buttons. Put what each option does, and the findings behind the choice, in the card itself (Text, Callout, Table, Steps).";

export async function renderCard(input: {
  readonly spec: string;
  readonly answer: string;
  readonly paseo: PaseoApi;
  readonly routes: Readonly<Record<RpcMethod, Route>>;
}): Promise<RenderOutcome> {
  const { spec, answer, paseo, routes } = input;
  const loaded = new Map<PreloadKey, unknown>();
  const checked = await specProblems(spec, async (request) => {
    const result = await loadAgentFile(paseo, AGENT_ID, request.path, { raw: request.raw });
    if (fitsPreload(result)) {
      loaded.set(
        preloadKey({
          method: "genui.load_data",
          input: { agentId: AGENT_ID, path: request.path, raw: request.raw },
        }),
        result,
      );
    }
    return result;
  });
  const problems =
    checked.roots !== null && actionsOnly(checked.roots)
      ? [...checked.problems, ACTIONS_ONLY]
      : checked.problems;
  if (problems.length > 0 || checked.roots === null) {
    return {
      kind: "problems",
      text: `Nothing was shown. Fix these and call render_ui again; do not tell the user about them:\n${problems.join("\n")}`,
    };
  }
  const calls = await runCalls({
    calls: staticCalls({ roots: checked.roots, blockKey: cardKey(spec) }),
    routes,
    budgetMs: PRELOAD_BUDGET_MS,
  });
  return {
    kind: "card",
    payload: { spec, answer },
    preload: Object.fromEntries(capPreloadTotal([...loaded, ...calls])),
  };
}
