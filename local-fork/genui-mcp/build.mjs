import * as esbuild from "esbuild";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import * as NodeZlib from "node:zlib";

const root = NodePath.dirname(NodeURL.fileURLToPath(import.meta.url));
const at = (...parts) => NodePath.join(root, ...parts);
const pkg = JSON.parse(NodeFS.readFileSync(at("package.json"), "utf8"));
const genuiRoot = at("node_modules", "paseo-plugin-genui");
const dist = at("dist");
const tsconfigRaw = { compilerOptions: {} };

const serverAlias = {
  "@getpaseo/plugin": at("src", "shims", "plugin-root.ts"),
  "@getpaseo/plugin/server": at("src", "shims", "plugin-server.ts"),
};

const viewAlias = {
  "react-native": "react-native-web",
  zod: at("src", "view", "shims", "zod.ts"),
  "@getpaseo/plugin": at("src", "shims", "plugin-root.ts"),
  "@getpaseo/plugin/client": at("src", "view", "shims", "plugin-client.ts"),
  "@getpaseo/plugin/client/react-native": at("src", "view", "shims", "plugin-react-native.tsx"),
  "@getpaseo/plugin/client/ui": at("src", "view", "shims", "plugin-ui.tsx"),
};

const webShim = at("src", "view", "shims", "web.ts");
const webOverride = {
  name: "genui-web-shim",
  setup(build) {
    build.onResolve({ filter: /(^|\/)web$/ }, (args) =>
      NodePath.resolve(args.resolveDir, args.path) === NodePath.join(genuiRoot, "client", "web")
        ? { path: webShim }
        : undefined,
    );
  },
};

function report({ label, text }) {
  console.log(
    `${label}: ${Buffer.byteLength(text)} bytes, gzip ${NodeZlib.gzipSync(text).length} bytes`,
  );
}

NodeFS.rmSync(dist, { recursive: true, force: true });
NodeFS.mkdirSync(dist, { recursive: true });
for (const dir of ["gallery", "assets"]) {
  NodeFS.rmSync(at(dir), { recursive: true, force: true });
  NodeFS.cpSync(NodePath.join(genuiRoot, dir), at(dir), { recursive: true });
}

await esbuild.build({
  entryPoints: [at("src", "server", "main.ts")],
  outfile: NodePath.join(dist, "server.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  minify: true,
  alias: serverAlias,
  define: { __GENUI_MCP_VERSION__: JSON.stringify(pkg.version) },
  tsconfigRaw,
  logLevel: "warning",
});
report({
  label: "dist/server.mjs",
  text: NodeFS.readFileSync(NodePath.join(dist, "server.mjs"), "utf8"),
});

const view = await esbuild.build({
  entryPoints: [at("src", "view", "main.tsx")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: "chrome120",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false" },
  alias: viewAlias,
  plugins: [webOverride],
  tsconfigRaw,
  logLevel: "warning",
});
const script = view.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const css = (
  await esbuild.transform(NodeFS.readFileSync(at("src", "view", "glass.css"), "utf8"), {
    loader: "css",
    minify: true,
  })
).code;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><div id="root"></div><script>${script}</script></body></html>`;
NodeFS.writeFileSync(NodePath.join(dist, "view.html"), html);
report({ label: "dist/view.html", text: html });
