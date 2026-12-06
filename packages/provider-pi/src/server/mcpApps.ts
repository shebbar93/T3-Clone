import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import {
  mcpServerVariableRecord,
  type ProviderDriverKind,
  type ResolvedMcpServer,
} from "@t3tools/contracts";
import * as ProviderAdapter from "@t3tools/provider-core/server/ProviderAdapter";
import * as KeyedLock from "@t3tools/shared/KeyedLock";
import { mcpAppToolResourceUri, piMcpNamePart, piMcpToolName } from "@t3tools/shared/mcpApp";
import * as Effect from "effect/Effect";
import * as Scope from "effect/Scope";

export interface PiMcpAppTool {
  readonly server: string;
  readonly tool: string;
  readonly resourceUri: string;
}

export interface PiMcpApps {
  readonly listTools: (input: {
    readonly server: string;
  }) => Effect.Effect<
    ReadonlyArray<ProviderAdapter.ProviderAdapterV2McpTool>,
    ProviderAdapter.ProviderAdapterV2Error
  >;
  readonly callTool: (input: {
    readonly server: string;
    readonly tool: string;
    readonly arguments: Record<string, unknown>;
  }) => Effect.Effect<
    ProviderAdapter.ProviderAdapterV2McpCallToolResult,
    ProviderAdapter.ProviderAdapterV2Error
  >;
  readonly readResource: (input: {
    readonly server: string;
    readonly uri: string;
  }) => Effect.Effect<
    { readonly contents: ReadonlyArray<unknown> },
    ProviderAdapter.ProviderAdapterV2Error
  >;
  readonly appTool: (
    toolName: string,
  ) => Effect.Effect<PiMcpAppTool | undefined, ProviderAdapter.ProviderAdapterV2Error>;
}

interface StdioLaunch {
  readonly command: string;
  readonly args: ReadonlyArray<string>;
  readonly env: Record<string, string>;
}

export const make = Effect.fn("PiMcpApps.make")(function* (input: {
  readonly driver: ProviderDriverKind;
  readonly servers: ReadonlyArray<ResolvedMcpServer>;
  readonly cwd: string;
}) {
  const scope = yield* Effect.scope;
  const locks = yield* KeyedLock.make<string>();
  const launches = new Map<string, StdioLaunch>();
  for (const server of input.servers) {
    if (server.transport.type !== "stdio") continue;
    launches.set(server.name, {
      command: server.transport.command,
      args: server.transport.args,
      env: mcpServerVariableRecord(server.transport.env),
    });
  }
  const clients = new Map<string, Client>();
  const toolLists = new Map<string, ReadonlyArray<ProviderAdapter.ProviderAdapterV2McpTool>>();

  const protocolError = (detail: string, cause?: unknown) =>
    new ProviderAdapter.ProviderAdapterProtocolError({
      driver: input.driver,
      detail,
      ...(cause === undefined ? {} : { cause }),
    });

  const close = Effect.fn("PiMcpApps.close")(function* (client: Client) {
    yield* Effect.tryPromise({
      try: () => client.close(),
      catch: (cause) => protocolError("MCP client did not close.", cause),
    }).pipe(Effect.ignore);
  });

  const connect = Effect.fn("PiMcpApps.connect")(function* (name: string, launch: StdioLaunch) {
    const client = new Client({ name: "t3-code", version: "1.0.0" });
    yield* Effect.tryPromise({
      try: (signal) =>
        client.connect(
          new StdioClientTransport({
            command: launch.command,
            args: [...launch.args],
            env: launch.env,
            cwd: input.cwd,
            stderr: "ignore",
          }),
          { signal },
        ),
      catch: (cause) => protocolError(`MCP server ${name} did not start.`, cause),
    }).pipe(Effect.onError(() => close(client)));
    yield* Scope.addFinalizer(scope, close(client));
    return client;
  });

  const connectIfMissing = Effect.fn("PiMcpApps.connectIfMissing")(function* (name: string) {
    const existing = clients.get(name);
    if (existing !== undefined) return existing;
    const launch = launches.get(name);
    if (launch === undefined) {
      return yield* new ProviderAdapter.ProviderAdapterProtocolError({
        driver: input.driver,
        detail: `No stdio MCP server named ${name} is configured for this session.`,
      });
    }
    const client = yield* connect(name, launch);
    clients.set(name, client);
    return client;
  });

  const clientFor = Effect.fn("PiMcpApps.client")(function* (name: string) {
    return yield* locks.withLock(name, connectIfMissing(name));
  });

  const listTools = Effect.fn("PiMcpApps.listTools")(function* (server: string) {
    const cached = toolLists.get(server);
    if (cached !== undefined) return cached;
    const client = yield* clientFor(server);
    const listed = yield* Effect.tryPromise({
      try: () => client.listTools(),
      catch: (cause) => protocolError(`MCP server ${server} could not list its tools.`, cause),
    });
    toolLists.set(server, listed.tools);
    return listed.tools;
  });

  const appTool = Effect.fn("PiMcpApps.appTool")(function* (toolName: string) {
    for (const server of launches.keys()) {
      if (!toolName.startsWith(`mcp__${piMcpNamePart(server)}__`)) continue;
      const tool = (yield* listTools(server)).find(
        (candidate) => piMcpToolName(server, candidate.name) === toolName,
      );
      const resourceUri = mcpAppToolResourceUri(tool?._meta);
      if (tool !== undefined && resourceUri !== undefined) {
        return { server, tool: tool.name, resourceUri };
      }
    }
    return undefined;
  });

  const callTool = Effect.fn("PiMcpApps.callTool")(function* (call: {
    readonly server: string;
    readonly tool: string;
    readonly arguments: Record<string, unknown>;
  }) {
    const client = yield* clientFor(call.server);
    return yield* Effect.tryPromise({
      try: () => client.callTool({ name: call.tool, arguments: call.arguments }),
      catch: (cause) => protocolError("MCP tool call failed.", cause),
    }).pipe(
      Effect.map((result) => ({
        content: Array.isArray(result.content) ? result.content : [],
        ...(result.structuredContent === undefined
          ? {}
          : { structuredContent: result.structuredContent }),
        isError: result.isError === true,
        ...(result._meta === undefined ? {} : { _meta: result._meta }),
      })),
    );
  });

  const readResource = Effect.fn("PiMcpApps.readResource")(function* (read: {
    readonly server: string;
    readonly uri: string;
  }) {
    const client = yield* clientFor(read.server);
    const result = yield* Effect.tryPromise({
      try: () => client.readResource({ uri: read.uri }),
      catch: (cause) => protocolError("MCP resource read failed.", cause),
    });
    return { contents: result.contents };
  });

  return {
    listTools: ({ server }) => listTools(server),
    callTool: (call) =>
      callTool({ server: call.server, tool: call.tool, arguments: call.arguments }),
    readResource: (read) => readResource({ server: read.server, uri: read.uri }),
    appTool,
  } satisfies PiMcpApps;
});
