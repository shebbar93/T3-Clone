import { isRecord } from "../shared/card";

const PROTOCOL_VERSION = "2026-01-26";

interface Pending {
  readonly resolve: (value: unknown) => void;
  readonly reject: (error: Error) => void;
}

const pending = new Map<number, Pending>();
let nextId = 0;
let toolResultListener: ((params: unknown) => void) | null = null;
let reportedHeight = -1;

function post(message: Record<string, unknown>): void {
  window.parent.postMessage(message, "*");
}

function notify({
  method,
  params,
}: {
  readonly method: string;
  readonly params: Record<string, unknown>;
}): void {
  post({ jsonrpc: "2.0", method, params });
}

function request({
  method,
  params,
}: {
  readonly method: string;
  readonly params: Record<string, unknown>;
}): Promise<unknown> {
  nextId += 1;
  const id = nextId;
  return new Promise<unknown>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    post({ jsonrpc: "2.0", id, method, params });
  });
}

function settle(message: Record<string, unknown>): void {
  if (typeof message.id !== "number") return;
  const entry = pending.get(message.id);
  if (entry === undefined) return;
  pending.delete(message.id);
  if (isRecord(message.error)) {
    entry.reject(
      new Error(
        typeof message.error.message === "string" ? message.error.message : "Request failed.",
      ),
    );
  } else {
    entry.resolve(message.result);
  }
}

function applyStyles(context: unknown): void {
  if (!isRecord(context) || !isRecord(context.styles) || !isRecord(context.styles.variables))
    return;
  for (const [name, value] of Object.entries(context.styles.variables)) {
    if (typeof value === "string") document.documentElement.style.setProperty(name, value);
  }
}

function onNotification(data: Record<string, unknown>): void {
  if (data.method === "ui/notifications/tool-result") toolResultListener?.(data.params);
  if (data.method === "ui/notifications/host-context-changed") applyStyles(data.params);
}

function onRequest(data: Record<string, unknown>): void {
  if (data.method === "ui/resource-teardown") {
    post({ jsonrpc: "2.0", id: data.id, result: {} });
  } else {
    post({ jsonrpc: "2.0", id: data.id, error: { code: -32601, message: "Method not found" } });
  }
}

function onMessage(event: MessageEvent): void {
  const data: unknown = event.data;
  if (event.source !== window.parent || !isRecord(data) || data.jsonrpc !== "2.0") return;
  if (typeof data.method !== "string") settle(data);
  else if (data.id === undefined) onNotification(data);
  else onRequest(data);
}

function reportSize(): void {
  const box = document.body.getBoundingClientRect();
  const height = Math.ceil(box.height);
  if (height === reportedHeight) return;
  reportedHeight = height;
  notify({
    method: "ui/notifications/size-changed",
    params: { width: Math.ceil(box.width), height },
  });
}

export function startBridge(onToolResult: (params: unknown) => void): () => void {
  toolResultListener = onToolResult;
  window.addEventListener("message", onMessage);
  const observer = new ResizeObserver(reportSize);
  observer.observe(document.body);
  void request({
    method: "ui/initialize",
    params: {
      protocolVersion: PROTOCOL_VERSION,
      appInfo: { name: "genui", version: "1.0.0" },
      appCapabilities: {},
    },
  }).then(
    (result) => {
      applyStyles(isRecord(result) ? result.hostContext : undefined);
      notify({ method: "ui/notifications/initialized", params: {} });
    },
    (error: unknown) => console.error("genui: ui/initialize failed", error),
  );
  return () => {
    observer.disconnect();
    window.removeEventListener("message", onMessage);
    toolResultListener = null;
  };
}

export function callTool({
  name,
  args,
}: {
  readonly name: string;
  readonly args: Record<string, unknown>;
}): Promise<unknown> {
  return request({ method: "tools/call", params: { name, arguments: args } });
}

export function sendMessage(text: string): Promise<void> {
  return request({
    method: "ui/message",
    params: { role: "user", content: [{ type: "text", text }] },
  }).then(() => undefined);
}

export function updateModelContext(text: string | null): Promise<void> {
  return request({
    method: "ui/update-model-context",
    params: text === null ? {} : { content: [{ type: "text", text }] },
  }).then(() => undefined);
}

export function openLink(url: string): Promise<void> {
  return request({ method: "ui/open-link", params: { url } }).then(() => undefined);
}
