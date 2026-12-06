import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { examplesReport } from "paseo-plugin-genui/server/data-source";
import { z } from "zod";
import { RESOURCE_URI, RPC_TOOL, type RpcMethod } from "../shared/card";
import { createRoutes, RpcInputError, type Route } from "./handlers";
import { INSTRUCTIONS, RENDER_DESCRIPTION, unfence } from "./instructions";
import { log } from "./log";
import { createPaseoApi } from "./paseo-api";
import { renderCard } from "./render";

const MCP_APP_MIME = "text/html;profile=mcp-app";
const UI_META = { ui: { resourceUri: RESOURCE_URI }, "ui/resourceUri": RESOURCE_URI };
const VIEW_META = { ui: { permissions: { clipboardWrite: {} } } };

function isRpcMethod(
  routes: Readonly<Record<RpcMethod, Route>>,
  method: string,
): method is RpcMethod {
  return Object.hasOwn(routes, method);
}

function errorResult(text: string) {
  return { isError: true, content: [{ type: "text" as const, text }] };
}

async function start(): Promise<void> {
  const viewHtml = NodeFS.readFileSync(NodePath.join(import.meta.dirname, "view.html"), "utf8");
  let workspaceRoot = process.cwd();
  const paseo = createPaseoApi(() => workspaceRoot);
  const routes = createRoutes(paseo);

  const server = new McpServer(
    { name: "genui", version: __GENUI_MCP_VERSION__ },
    { instructions: INSTRUCTIONS },
  );

  server.registerResource(
    "genui-view",
    RESOURCE_URI,
    { mimeType: MCP_APP_MIME, description: "Renders genui cards" },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: MCP_APP_MIME, text: viewHtml, _meta: VIEW_META }],
    }),
  );

  server.registerTool(
    "render_ui",
    {
      title: "Show UI",
      description: RENDER_DESCRIPTION,
      inputSchema: {
        spec: z.string().min(1).describe("The UI spec, without a code fence"),
        answer: z
          .string()
          .min(1)
          .describe("One plain sentence that gives the answer; shown above the card"),
      },
      annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false },
      _meta: UI_META,
    },
    async ({ spec, answer }) => {
      const outcome = await renderCard({ spec, answer, paseo, routes });
      if (outcome.kind === "problems") return errorResult(outcome.text);
      return {
        content: [
          {
            type: "text" as const,
            text: `Shown to the user: "${answer}". Do not repeat its content or mention earlier failed calls.`,
          },
        ],
        structuredContent: outcome.payload,
        _meta: { "t3-genui/preload": outcome.preload },
      };
    },
  );

  server.registerTool(
    RPC_TOOL,
    {
      title: "genui data call",
      description: "App-only data calls for genui cards. Do not call.",
      inputSchema: { method: z.string(), input: z.record(z.string(), z.unknown()) },
      annotations: { readOnlyHint: true, openWorldHint: true, idempotentHint: true },
      _meta: { ui: { resourceUri: RESOURCE_URI, visibility: ["app"] } },
    },
    async ({ method, input }) => {
      if (!isRpcMethod(routes, method)) return errorResult(`Unknown method: ${method}`);
      try {
        return {
          content: [{ type: "text" as const, text: "ok" }],
          structuredContent: { result: await routes[method](input) },
        };
      } catch (cause) {
        if (cause instanceof RpcInputError) return errorResult(cause.message);
        log(`${method} failed: ${cause instanceof Error ? cause.message : String(cause)}`);
        return errorResult(cause instanceof Error ? cause.message : String(cause));
      }
    },
  );

  server.registerTool(
    "ui_reference",
    {
      title: "UI reference",
      description:
        "The full UI card reference, or with `components` (up to 6 names) example specs and their data for those components. Call it when you do not have the component list.",
      inputSchema: { components: z.array(z.string().min(1).max(40)).min(1).max(6).optional() },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async ({ components }) => {
      if (components === undefined)
        return { content: [{ type: "text" as const, text: INSTRUCTIONS }] };
      const report = await examplesReport(components);
      const text = unfence(report.text);
      return report.ok ? { content: [{ type: "text" as const, text }] } : errorResult(text);
    },
  );

  server.server.oninitialized = () => {
    if (server.server.getClientCapabilities()?.roots === undefined) return;
    void server.server.listRoots().then(
      ({ roots }) => {
        const first = roots.find(({ uri }) => uri.startsWith("file:"));
        if (first !== undefined) workspaceRoot = NodeURL.fileURLToPath(first.uri);
      },
      (cause: unknown) =>
        log(`roots unavailable: ${cause instanceof Error ? cause.message : String(cause)}`),
    );
  };

  await server.connect(new StdioServerTransport());
}

if (process.argv.includes("--check")) {
  process.stdout.write(
    `instructions ${INSTRUCTIONS.length} chars, render_ui description ${RENDER_DESCRIPTION.length} chars\n`,
  );
} else {
  start().catch((cause: unknown) => {
    log(`failed to start: ${cause instanceof Error ? cause.message : String(cause)}`);
    process.exit(1);
  });
}
