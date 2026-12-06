import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodeNet from "node:net";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = NodePath.resolve(NodePath.dirname(NodeURL.fileURLToPath(import.meta.url)), "..");
const serverPath = NodePath.join(root, "dist", "server.mjs");
const viewPath = NodePath.join(root, "dist", "view.html");
const galleryDir = NodePath.join(root, "node_modules", "paseo-plugin-genui", "gallery");
const electronPath =
  process.env.GENUI_ELECTRON ??
  "/Users/srinidhi.hebbar/Documents/Github/personal/t3code/node_modules/.pnpm/electron@45.2.3_supports-color@8.1.1/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron";
const RESOURCE_URI = "ui://genui/view.html";
const RPC_TOOL = "genui_rpc";
const FRAME_BUDGET_MS = 8.3;
const FRAME_WIDTH = 760;
const FRAME_HEIGHT = 480;
const WINDOW = { width: 960, height: 1100 };
const PRESS_COUNT = 100;
const MOUNT_TIMEOUT_MS = 4000;
const SETTLE_MS = 500;
const TRACE_CATEGORIES =
  "devtools.timeline,disabled-by-default-devtools.timeline,cc,viz,gpu,blink.animations";
const EXEMPT_BUTTON_ONLY = new Set(["Button.ui", "Button-destructive.ui"]);
const BUTTON_ONLY_REASON = /only buttons/;
const VIEW_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
const ALLOWED_APP_METHODS = new Set(["ui/message", "ui/update-model-context", "ui/open-link"]);
const INIT_RESULT = {
  protocolVersion: "2026-01-26",
  hostInfo: { name: "genui-verify", version: "0" },
  hostCapabilities: {},
  hostContext: {
    theme: "dark",
    styles: {
      variables: {
        "--color-background-primary": "#101014",
        "--color-background-secondary": "#1c1c22",
        "--color-background-tertiary": "#26262e",
        "--color-border-primary": "#3a3a44",
        "--color-text-primary": "#eeeeee",
        "--color-text-secondary": "#9a9aa6",
        "--color-ring-primary": "#6aa7ff",
        "--color-text-inverse": "#101014",
      },
    },
  },
};
const HOST_HTML = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#101014}iframe{display:block;border:0;width:${FRAME_WIDTH}px;height:${FRAME_HEIGHT}px}</style></head><body><iframe id="app" sandbox="allow-scripts allow-forms"></iframe><script>
const frame = document.getElementById("app");
window.addEventListener("message", (event) => {
  if (event.source === frame.contentWindow) window.genuiFromView(JSON.stringify(event.data));
});
window.genuiLoad = (src, allow) => { frame.allow = allow; frame.src = src; };
window.genuiToView = (text) => frame.contentWindow.postMessage(JSON.parse(text), "*");
window.genuiResize = (height) => { frame.style.height = height + "px"; };
window.genuiFrameBox = () => { const r = frame.getBoundingClientRect(); return { x: r.left, y: r.top }; };
</script></body></html>`;
const ELECTRON_MAIN = `const { app, BrowserWindow, screen } = require("electron");
app.commandLine.appendSwitch("disable-frame-rate-limit");
app.commandLine.appendSwitch("disable-gpu-vsync");
app.whenReady().then(() => {
  console.log(JSON.stringify({ electron: process.versions.electron, chrome: process.versions.chrome, gpuCompositing: app.getGPUFeatureStatus().gpu_compositing, displayHz: screen.getPrimaryDisplay().displayFrequency }));
  const win = new BrowserWindow({ width: ${WINDOW.width}, height: ${WINDOW.height}, show: true, webPreferences: { backgroundThrottling: false } });
  win.loadFile(process.env.GENUI_HOST_HTML);
});
app.on("window-all-closed", () => app.quit());
`;
const MOUNTED =
  "(() => { const root = document.getElementById('root'); return root !== null && root.querySelector('*') !== null; })()";
const COUNT_NODES = "document.getElementsByTagName('*').length";
const SEATS =
  "(() => { const m = /Seats\\D*(\\d+)/.exec(document.getElementById('root').innerText); return m ? Number(m[1]) : null; })()";
const CENTER_OF = (match) =>
  `(() => { const el = [...document.querySelectorAll('[role="button"]')].find((node) => ${match}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`;
const FIND_PLUS = CENTER_OF(`node.textContent.trim() === "+"`);
const FIND_BUTTON = CENTER_OF(
  `node.textContent.includes("Go with") && node.getAttribute("aria-disabled") !== "true"`,
);
const RAF_START =
  "(() => { const state = { on: true, times: [] }; window.__genuiRaf = state; const step = (t) => { if (!state.on) return; state.times.push(t); requestAnimationFrame(step); }; requestAnimationFrame(step); return true; })()";
const RAF_STOP =
  "(() => { const state = window.__genuiRaf; state.on = false; return state.times; })()";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const round = (value) => Math.round(value * 100) / 100;
const errorText = (cause) => (cause instanceof Error ? cause.message : String(cause));

let client = null;
let cdp = null;
let traceEvents = [];
let traceResolve = null;
const problems = [];
const contexts = new Map();
let contextSeq = 0;
const view = { run: 0, initialized: false, url: "" };

function listSpecs(dir) {
  return NodeFS.readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const full = NodePath.join(dir, name);
      if (NodeFS.statSync(full).isDirectory()) return listSpecs(full);
      return name.endsWith(".ui") ? [full] : [];
    });
}

function firstText(content) {
  const block = Array.isArray(content) ? content.find((item) => item?.type === "text") : undefined;
  return typeof block?.text === "string" ? block.text : "";
}

function reasonOf(text) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("Nothing was shown"));
  return lines[0] ?? text.split("\n")[0] ?? "(no reason)";
}

async function connectServer() {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [serverPath],
    cwd: galleryDir,
  });
  const connected = new Client({ name: "genui-verify", version: "0.0.0" });
  await connected.connect(transport);
  return connected;
}

async function checkServer() {
  const tools = (await client.listTools()).tools.map((tool) => tool.name);
  const resource = await client.readResource({ uri: RESOURCE_URI });
  const content = resource.contents[0];
  const broken = await client.callTool({
    name: "render_ui",
    arguments: { spec: 'Card("Broken", [Text("unclosed"', answer: "Broken." },
  });
  const permissions = content?._meta?.ui?.permissions;
  return {
    missingTools: ["render_ui", RPC_TOOL, "ui_reference"].filter((name) => !tools.includes(name)),
    resource: {
      mimeType: content?.mimeType ?? null,
      bytes: Buffer.byteLength(content?.text ?? ""),
      matchesBuild: content?.text === NodeFS.readFileSync(viewPath, "utf8"),
      permissions: permissions ?? null,
    },
    allow: permissions?.clipboardWrite !== undefined ? "clipboard-write" : "",
    brokenRejected: broken.isError === true,
    brokenReason: broken.isError === true ? reasonOf(firstText(broken.content)) : null,
  };
}

async function renderGallery(files) {
  const rows = [];
  for (const file of files) {
    const rel = NodePath.relative(galleryDir, file);
    const spec = NodeFS.readFileSync(file, "utf8");
    try {
      const result = await client.callTool({
        name: "render_ui",
        arguments: { spec, answer: "Verification answer." },
      });
      if (result.isError !== true) {
        rows.push({ rel, spec, status: "ok", result });
        continue;
      }
      const reason = reasonOf(firstText(result.content));
      const exempt = EXEMPT_BUTTON_ONLY.has(rel) && BUTTON_ONLY_REASON.test(reason);
      rows.push({ rel, spec, status: exempt ? "exempt" : "rejected", reason });
    } catch (cause) {
      rows.push({ rel, spec, status: "rejected", reason: `protocol error: ${errorText(cause)}` });
    }
  }
  return rows;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = NodeNet.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function listTargets(port) {
  try {
    return await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  } catch {
    return [];
  }
}

async function findHostTarget(port) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const target = (await listTargets(port)).find(
      (item) => item.type === "page" && item.url.endsWith("/host.html"),
    );
    if (target !== undefined) return target;
    await sleep(100);
  }
  throw new Error("Electron host page did not open");
}

function openCdp(url) {
  const socket = new WebSocket(url);
  const pending = new Map();
  const listeners = [];
  let nextId = 0;
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id !== undefined) {
      const entry = pending.get(message.id);
      if (entry === undefined) return;
      pending.delete(message.id);
      if (message.error !== undefined)
        entry.reject(new Error(`${entry.method}: ${message.error.message}`));
      else entry.resolve(message.result ?? {});
      return;
    }
    for (const listener of listeners) listener(message);
  });
  socket.addEventListener("close", () => {
    for (const entry of pending.values()) entry.reject(new Error("CDP socket closed"));
    pending.clear();
  });
  const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      nextId += 1;
      pending.set(nextId, { method, resolve, reject });
      const message = { id: nextId, method, params };
      if (sessionId !== undefined) message.sessionId = sessionId;
      socket.send(JSON.stringify(message));
    });
  const opened = new Promise((resolve, reject) => {
    socket.addEventListener("open", () => resolve(), { once: true });
    socket.addEventListener("error", () => reject(new Error("CDP socket failed")), { once: true });
  });
  return {
    send,
    opened,
    listen: (listener) => listeners.push(listener),
    close: () => socket.close(),
  };
}

function onCdpEvent(message) {
  const { method, params = {}, sessionId } = message;
  const key = sessionId ?? "";
  if (method === "Target.attachedToTarget") {
    if (params.targetInfo.type === "iframe") {
      for (const domain of ["Runtime.enable", "Log.enable"]) {
        cdp
          .send(domain, {}, params.sessionId)
          .catch((cause) => problems.push({ kind: "cdp", text: errorText(cause) }));
      }
    }
    return;
  }
  if (method === "Runtime.executionContextCreated") {
    const aux = params.context.auxData ?? {};
    contexts.set(`${key}:${params.context.id}`, {
      id: params.context.id,
      sessionId,
      frameId: aux.frameId,
      isDefault: aux.isDefault === true,
      seq: ++contextSeq,
    });
    return;
  }
  if (method === "Runtime.executionContextDestroyed") {
    contexts.delete(`${key}:${params.executionContextId}`);
    return;
  }
  if (method === "Runtime.executionContextsCleared") {
    for (const contextKey of contexts.keys())
      if (contextKey.startsWith(`${key}:`)) contexts.delete(contextKey);
    return;
  }
  if (method === "Runtime.exceptionThrown") {
    const details = params.exceptionDetails;
    problems.push({
      kind: "exception",
      text: details.exception?.description ?? details.text,
      sessionId: key,
    });
    return;
  }
  if (method === "Runtime.consoleAPICalled" && params.type === "error") {
    problems.push({
      kind: "console.error",
      text: params.args.map((arg) => arg.value ?? arg.description ?? "").join(" "),
      sessionId: key,
    });
    return;
  }
  if (method === "Log.entryAdded" && params.entry.level === "error") {
    problems.push({ kind: "log.error", text: params.entry.text, sessionId: key });
    return;
  }
  if (method === "Runtime.bindingCalled" && params.name === "genuiFromView") {
    onViewMessage(params.payload).catch((cause) =>
      problems.push({ kind: "host", text: errorText(cause), sessionId: key }),
    );
    return;
  }
  if (method === "Tracing.dataCollected") {
    for (const item of params.value) traceEvents.push(item);
    return;
  }
  if (method === "Tracing.tracingComplete" && traceResolve !== null) traceResolve();
}

async function hostEval(expression) {
  const result = await cdp.send("Runtime.evaluate", { expression, returnByValue: true });
  if (result.exceptionDetails !== undefined)
    throw new Error(`host: ${result.exceptionDetails.text}`);
  return result.result.value;
}

async function viewContext() {
  const { frameTree } = await cdp.send("Page.getFrameTree");
  let best;
  for (const context of contexts.values()) {
    if (
      context.frameId !== frameTree.frame.id &&
      context.isDefault &&
      (best === undefined || context.seq > best.seq)
    )
      best = context;
  }
  if (best === undefined) throw new Error("view execution context not found");
  return best;
}

async function viewEval(expression) {
  const context = await viewContext();
  const result = await cdp.send(
    "Runtime.evaluate",
    { expression, contextId: context.id, returnByValue: true },
    context.sessionId,
  );
  if (result.exceptionDetails !== undefined)
    throw new Error(`view: ${result.exceptionDetails.text}`);
  return result.result.value;
}

async function heapUsed(sessionId) {
  await cdp.send("HeapProfiler.collectGarbage", {}, sessionId);
  return (await cdp.send("Runtime.getHeapUsage", {}, sessionId)).usedSize;
}

function toView(message) {
  return hostEval(`genuiToView(${JSON.stringify(JSON.stringify(message))})`);
}

function toolResultFrame(result) {
  return {
    jsonrpc: "2.0",
    method: "ui/notifications/tool-result",
    params: {
      content: result.content,
      structuredContent: result.structuredContent,
      _meta: result._meta,
    },
  };
}

async function answer({ method, params }) {
  if (method === "ui/initialize") return { result: INIT_RESULT };
  if (method === "tools/call") {
    if (params?.name !== RPC_TOOL)
      return { error: { code: -32601, message: "Tool is not callable by the app" } };
    try {
      return { result: await client.callTool({ name: RPC_TOOL, arguments: params.arguments }) };
    } catch (cause) {
      return { error: { code: -32000, message: errorText(cause) } };
    }
  }
  if (ALLOWED_APP_METHODS.has(method)) return { result: {} };
  return { error: { code: -32601, message: "Method not found" } };
}

async function onViewMessage(payload) {
  const message = JSON.parse(payload);
  if (message === null || typeof message !== "object") return;
  if (message.method === "ui/notifications/initialized") {
    view.initialized = true;
    return;
  }
  if (message.method === "ui/notifications/size-changed") {
    if (Number.isFinite(message.params?.height))
      await hostEval(`genuiResize(${message.params.height})`);
    return;
  }
  if (message.id === undefined || typeof message.method !== "string") return;
  const run = view.run;
  const outcome = await answer({ method: message.method, params: message.params });
  if (run === view.run) await toView({ jsonrpc: "2.0", id: message.id, ...outcome });
}

async function pollUntil({ check, timeoutMs }) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (await check()) return true;
    if (Date.now() >= deadline) return false;
    await sleep(40);
  }
}

async function loadView(allow) {
  view.run += 1;
  view.initialized = false;
  await hostEval(
    `genuiLoad(${JSON.stringify(`${view.url}?run=${view.run}`)}, ${JSON.stringify(allow)})`,
  );
  if (!(await pollUntil({ check: () => view.initialized, timeoutMs: 8000 })))
    throw new Error("view did not complete ui/initialize");
}

async function isMounted() {
  return viewEval(MOUNTED).then(
    (value) => value === true,
    () => false,
  );
}

async function renderInView({ row, allow }) {
  const start = problems.length;
  let mounted = false;
  let error = null;
  let domNodes = 0;
  try {
    await loadView(allow);
    await toView(toolResultFrame(row.result));
    await pollUntil({ check: isMounted, timeoutMs: MOUNT_TIMEOUT_MS });
    await sleep(SETTLE_MS);
    mounted = await isMounted();
    domNodes = mounted ? await viewEval(COUNT_NODES) : 0;
  } catch (cause) {
    error = errorText(cause);
  }
  const issues = problems.slice(start);
  return {
    rel: row.rel,
    mounted,
    error,
    domNodes,
    exceptions: issues.filter((item) => item.kind === "exception").map((item) => item.text),
    consoleErrors: issues
      .filter((item) => item.kind !== "exception")
      .map((item) => `${item.kind}: ${item.text}`),
  };
}

function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (p) =>
    sorted.length === 0
      ? NaN
      : sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
  return {
    n: sorted.length,
    p50: round(at(0.5)),
    p95: round(at(0.95)),
    max: sorted.length === 0 ? NaN : round(sorted[sorted.length - 1]),
  };
}

function busyMs(intervals) {
  const sorted = intervals.filter(([start, end]) => end > start).sort((a, b) => a[0] - b[0]);
  let total = 0;
  let current = null;
  for (const [start, end] of sorted) {
    if (current === null || start > current[1]) {
      if (current !== null) total += current[1] - current[0];
      current = [start, end];
    } else {
      current[1] = Math.max(current[1], end);
    }
  }
  if (current !== null) total += current[1] - current[0];
  return total / 1000;
}

function analyzeTrace(events) {
  const presses = events
    .filter((event) => event.name === "TimeStamp" && event.args?.data?.message === "genui-press")
    .sort((a, b) => a.ts - b.ts);
  const end = events.find(
    (event) => event.name === "TimeStamp" && event.args?.data?.message === "genui-press-end",
  );
  if (presses.length !== PRESS_COUNT || end === undefined)
    throw new Error(`trace holds ${presses.length} press markers`);
  const { pid, tid } = presses[0];
  if (presses.some((press) => press.pid !== pid || press.tid !== tid))
    throw new Error("press markers are on more than one thread");
  const onView = events.filter(
    (event) =>
      event.pid === pid && event.tid === tid && event.ph === "X" && typeof event.dur === "number",
  );
  const tasks = onView.filter((event) => event.name === "RunTask");
  const frames = onView.filter(
    (event) =>
      event.name === "ProxyMain::BeginMainFrame" && event.ts >= presses[0].ts && event.ts <= end.ts,
  );
  const layout = onView.filter((event) => event.name === "Layout");
  const paint = onView.filter((event) => event.name === "Paint");
  const updates = onView.filter((event) => event.name === "UpdateLayoutTree");
  const cpuOf = (task) => (typeof task.tdur === "number" ? task.tdur : task.dur);
  const clipped =
    ({ from, to }) =>
    (task) => [Math.max(task.ts, from), Math.min(task.ts + task.dur, to)];
  const frameBusy = frames.map((frame) =>
    busyMs(tasks.map(clipped({ from: frame.ts, to: frame.ts + frame.dur }))),
  );
  const pressCpu = [];
  const pressBusy = [];
  const perPress = { layout: 0, paint: 0, updateLayoutTree: 0 };
  presses.forEach((press, index) => {
    const from = press.ts;
    const to = index + 1 < presses.length ? presses[index + 1].ts : end.ts;
    const inside = (event) => event.ts >= from && event.ts < to;
    pressCpu.push(tasks.filter(inside).reduce((sum, task) => sum + cpuOf(task), 0) / 1000);
    pressBusy.push(busyMs(tasks.map(clipped({ from, to }))));
    perPress.layout += layout.filter(inside).length;
    perPress.paint += paint.filter(inside).length;
    perPress.updateLayoutTree += updates.filter(inside).length;
  });
  const inWindow = (event) => event.ts >= presses[0].ts && event.ts <= end.ts;
  const compositedRuns = events.filter(
    (event) =>
      event.name === "ElementAnimations::SetRunState" &&
      String(event.args?.State).endsWith("->RUNNING") &&
      inWindow(event),
  );
  const scaleTransitions = events.filter(
    (event) =>
      event.name === "Animation" &&
      event.ph === "b" &&
      event.args?.data?.displayName === "scale" &&
      event.args?.data?.state === "running" &&
      inWindow(event),
  );
  return {
    frameBusy: stats(frameBusy),
    pressCpu: stats(pressCpu),
    pressBusy: stats(pressBusy),
    perPress: {
      layout: round(perPress.layout / PRESS_COUNT),
      paint: round(perPress.paint / PRESS_COUNT),
      updateLayoutTree: round(perPress.updateLayoutTree / PRESS_COUNT),
    },
    composited: compositedRuns.length,
    transitions: scaleTransitions.length,
  };
}

function mouse({ type, point }) {
  return cdp.send("Input.dispatchMouseEvent", {
    type,
    x: point.x,
    y: point.y,
    button: type === "mouseMoved" ? "none" : "left",
    clickCount: type === "mouseMoved" ? 0 : 1,
  });
}

async function measurePerf({ row, allow }) {
  const start = problems.length;
  await loadView(allow);
  await sleep(300);
  const sessionId = (await viewContext()).sessionId;
  const heapBaseline = await heapUsed(sessionId);
  await toView(toolResultFrame(row.result));
  await pollUntil({ check: isMounted, timeoutMs: MOUNT_TIMEOUT_MS });
  await sleep(SETTLE_MS + 300);
  const mounted = await isMounted();
  const heapCard = await heapUsed(sessionId);
  const domNodes = await viewEval(COUNT_NODES);
  const seatsBefore = await viewEval(SEATS);
  await hostEval(RAF_START);
  await viewEval(RAF_START);
  const plus = await viewEval(FIND_PLUS);
  if (plus === null) throw new Error("Slider plus button not found in the view");
  const frame = await hostEval("genuiFrameBox()");
  const plusPoint = { x: frame.x + plus.x, y: frame.y + plus.y };
  await mouse({ type: "mouseMoved", point: plusPoint });
  traceEvents = [];
  await cdp.send("Tracing.start", { categories: TRACE_CATEGORIES, transferMode: "ReportEvents" });
  for (let press = 0; press < PRESS_COUNT; press++) {
    await viewEval("console.timeStamp('genui-press')");
    await mouse({ type: "mousePressed", point: plusPoint });
    await mouse({ type: "mouseReleased", point: plusPoint });
  }
  await viewEval("console.timeStamp('genui-press-end')");
  await sleep(150);
  const tracingDone = new Promise((resolve) => (traceResolve = resolve));
  await cdp.send("Tracing.end");
  await tracingDone;
  traceResolve = null;
  const trace = analyzeTrace(traceEvents);
  traceEvents = [];
  const seatsAfter = await viewEval(SEATS);
  const button = await viewEval(FIND_BUTTON);
  if (button !== null) {
    const point = { x: frame.x + button.x, y: frame.y + button.y };
    await mouse({ type: "mousePressed", point });
    await sleep(250);
    await mouse({ type: "mouseReleased", point });
  }
  await sleep(300);
  const hostTimes = await hostEval(RAF_STOP);
  const viewTimes = await viewEval(RAF_STOP);
  const issues = problems.slice(start);
  return {
    rel: row.rel,
    mounted,
    domNodes,
    exceptions: issues.filter((item) => item.kind === "exception").map((item) => item.text),
    consoleErrors: issues
      .filter((item) => item.kind !== "exception")
      .map((item) => `${item.kind}: ${item.text}`),
    scope: sessionId === undefined ? "renderer (iframe shares the host process)" : "iframe target",
    heapBaselineBytes: heapBaseline,
    heapCardBytes: heapCard,
    heapPerCardBytes: heapCard - heapBaseline,
    presses: { count: PRESS_COUNT, seatsBefore, seatsAfter },
    trace,
    raf: {
      host: stats(hostTimes.slice(1).map((time, index) => time - hostTimes[index])),
      view: stats(viewTimes.slice(1).map((time, index) => time - viewTimes[index])),
    },
  };
}

function stopProcess(child) {
  return new Promise((resolve) => {
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    const killer = setTimeout(() => child.kill("SIGKILL"), 3000);
    child.once("exit", () => {
      clearTimeout(killer);
      resolve();
    });
    child.kill("SIGTERM");
  });
}

async function startBrowser({ workDir, hostFile, logLines }) {
  const mainFile = NodePath.join(workDir, "main.cjs");
  NodeFS.writeFileSync(mainFile, ELECTRON_MAIN);
  const port = await freePort();
  const child = NodeChildProcess.spawn(
    electronPath,
    [
      mainFile,
      `--remote-debugging-port=${port}`,
      "--remote-allow-origins=*",
      `--user-data-dir=${NodePath.join(workDir, "profile")}`,
    ],
    { env: { ...process.env, GENUI_HOST_HTML: hostFile }, stdio: ["ignore", "pipe", "pipe"] },
  );
  child.stdout.on("data", (chunk) => logLines.push(String(chunk)));
  child.stderr.on("data", (chunk) => logLines.push(String(chunk)));
  return { child, port };
}

async function main() {
  const workDir = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "genui-verify-"));
  const viewFile = NodePath.join(workDir, "view.html");
  NodeFS.writeFileSync(
    viewFile,
    NodeFS.readFileSync(viewPath, "utf8").replace(
      /^<!doctype html>/i,
      (doctype) => `${doctype}<meta http-equiv="Content-Security-Policy" content="${VIEW_CSP}">`,
    ),
  );
  const hostFile = NodePath.join(workDir, "host.html");
  NodeFS.writeFileSync(hostFile, HOST_HTML);
  view.url = NodeURL.pathToFileURL(viewFile).href;
  const logLines = [];
  let electron = null;
  const report = { fatal: null };
  try {
    client = await connectServer();
    report.server = await checkServer();
    const files = listSpecs(galleryDir);
    const rows = await renderGallery(files);
    const okRows = rows.filter((row) => row.status === "ok");
    report.gallery = {
      total: files.length,
      ok: okRows.length,
      exempt: rows.filter((row) => row.status === "exempt"),
      rejected: rows.filter((row) => row.status === "rejected"),
    };
    const perfRow = okRows.find(
      (row) => row.spec.includes("Slider(") && row.spec.includes("Button("),
    );

    const browser = await startBrowser({ workDir, hostFile, logLines });
    electron = browser.child;
    const target = await findHostTarget(browser.port);
    cdp = openCdp(target.webSocketDebuggerUrl);
    await cdp.opened;
    cdp.listen(onCdpEvent);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    await cdp.send("Runtime.addBinding", { name: "genuiFromView" });
    await cdp.send("Target.setAutoAttach", {
      autoAttach: true,
      waitForDebuggerOnStart: false,
      flatten: true,
    });
    if (
      !(await pollUntil({
        check: async () => (await hostEval("typeof genuiLoad")) === "function",
        timeoutMs: 5000,
      }))
    )
      throw new Error("host page did not initialise");

    report.views = [];
    for (const row of okRows) {
      report.views.push(await renderInView({ row, allow: report.server.allow }));
    }
    report.perf =
      perfRow === undefined
        ? null
        : await measurePerf({ row: perfRow, allow: report.server.allow });
    const info = logLines
      .join("")
      .split("\n")
      .find((line) => line.startsWith('{"electron"'));
    report.browser = info === undefined ? null : JSON.parse(info);
  } catch (cause) {
    report.fatal = errorText(cause);
  } finally {
    cdp?.close();
    if (electron !== null) await stopProcess(electron);
    await client?.close();
    NodeFS.rmSync(workDir, { recursive: true, force: true });
  }
  return summarize(report);
}

function summarize(report) {
  const views = report.views ?? [];
  const perf = report.perf ?? null;
  const viewFailures = views.filter((item) => !item.mounted || item.error !== null);
  const exceptions =
    views.reduce((sum, item) => sum + item.exceptions.length, 0) + (perf?.exceptions.length ?? 0);
  const consoleErrors =
    views.reduce((sum, item) => sum + item.consoleErrors.length, 0) +
    (perf?.consoleErrors.length ?? 0);
  const rejected = report.gallery?.rejected ?? [];
  const exempt = report.gallery?.exempt ?? [];
  const frameP95 = perf?.trace.frameBusy.p95 ?? NaN;
  const pressP95 = perf?.trace.pressCpu.p95 ?? NaN;
  const server = report.server;
  const serverOk =
    server !== undefined &&
    server.missingTools.length === 0 &&
    server.resource.matchesBuild &&
    server.brokenRejected;
  const gates = [
    ["fatal error", report.fatal === null],
    ["server tools, resource and broken-spec rejection", serverOk],
    ["server rejections only for the named button-only exemption", rejected.length === 0],
    ["view failures = 0", viewFailures.length === 0],
    ["page exceptions = 0", exceptions === 0],
    [
      "perf probe ran and traced the presses",
      perf !== null && perf.mounted && perf.trace.frameBusy.n > 0,
    ],
    [`main-thread busy per frame p95 < ${FRAME_BUDGET_MS} ms`, frameP95 < FRAME_BUDGET_MS],
    [`main-thread CPU per press p95 < ${FRAME_BUDGET_MS} ms`, pressP95 < FRAME_BUDGET_MS],
  ];
  const pass = gates.every(([, ok]) => ok);
  const browser = report.browser;
  const lines = [`verify: ${pass ? "PASS" : "FAIL"}`];
  if (report.fatal !== null) lines.push(`fatal: ${report.fatal}`);
  for (const [name, ok] of gates) lines.push(`gate ${ok ? "PASS" : "FAIL"}: ${name}`);
  if (server !== undefined) {
    lines.push(
      `server: missing tools [${server.missingTools.join(", ") || "none"}]; resource ${server.resource.bytes} bytes, matchesBuild=${server.resource.matchesBuild}, permissions=${JSON.stringify(server.resource.permissions)}`,
    );
    lines.push(
      `broken spec rejected: ${server.brokenRejected} (${server.brokenReason ?? "accepted"})`,
    );
  }
  if (report.gallery !== undefined) {
    lines.push(
      `gallery total ${report.gallery.total} | rendered OK ${report.gallery.ok} | exempt ${exempt.length} | other rejections ${rejected.length} | view failures ${viewFailures.length} | page exceptions ${exceptions} | console errors ${consoleErrors}`,
    );
    if (exempt.length > 0)
      lines.push(
        `  exempt (upstream button-only rule): ${exempt.map((item) => item.rel).join(", ")}`,
      );
    for (const item of rejected) lines.push(`  rejected ${item.rel}: ${item.reason}`);
  }
  for (const item of viewFailures)
    lines.push(`  view failure: ${item.rel} mounted=${item.mounted} error=${item.error ?? "none"}`);
  for (const item of views)
    for (const text of item.exceptions)
      lines.push(`  exception: ${item.rel}: ${text.split("\n")[0]}`);
  for (const text of perf?.exceptions ?? [])
    lines.push(`  exception: perf: ${text.split("\n")[0]}`);
  if (perf !== null) {
    const trace = perf.trace;
    lines.push(
      `perf spec ${perf.rel}: mounted=${perf.mounted}, presses ${perf.presses.count}, seats ${perf.presses.seatsBefore} -> ${perf.presses.seatsAfter}, dom nodes ${perf.domNodes}`,
    );
    lines.push(
      `main thread per frame (ProxyMain::BeginMainFrame, traced): p50 ${trace.frameBusy.p50} / p95 ${trace.frameBusy.p95} / max ${trace.frameBusy.max} ms (n=${trace.frameBusy.n})`,
    );
    lines.push(
      `main thread CPU per press (traced, tdur): p50 ${trace.pressCpu.p50} / p95 ${trace.pressCpu.p95} / max ${trace.pressCpu.max} ms`,
    );
    lines.push(
      `rAF interval (info only, vsync off): host p50/p95/max ${perf.raf.host.p50}/${perf.raf.host.p95}/${perf.raf.host.max} ms; view ${perf.raf.view.p50}/${perf.raf.view.p95}/${perf.raf.view.max} ms`,
    );
    lines.push(
      `per press: Layout ${trace.perPress.layout}, Paint ${trace.perPress.paint}, UpdateLayoutTree ${trace.perPress.updateLayoutTree}`,
    );
    const gpuOn = browser?.gpuCompositing === "enabled";
    const compositor =
      trace.composited === 0 && trace.transitions === 0 && !gpuOn
        ? "software compositing, not measured"
        : gpuOn
          ? `${trace.composited} of ${trace.transitions} scale transitions reached cc RUNNING (composited); ${Math.max(0, trace.transitions - trace.composited)} main-thread; no per-animation failure reason in these categories`
          : `software compositing, ${trace.composited} of ${trace.transitions} scale transitions reached cc RUNNING, ${Math.max(0, trace.transitions - trace.composited)} main-thread`;
    lines.push(`compositor: ${compositor}`);
    lines.push(
      `heap per card after GC: ${perf.heapPerCardBytes} B (baseline ${perf.heapBaselineBytes} B, card ${perf.heapCardBytes} B, ${perf.scope})`,
    );
  }
  lines.push(
    `browser: ${browser === null || browser === undefined ? "not reported" : JSON.stringify(browser)}`,
  );
  console.log(lines.join("\n"));
  return pass ? 0 : 1;
}

main().then((code) => {
  process.exitCode = code;
});
