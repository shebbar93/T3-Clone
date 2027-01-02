// oxlint-disable effecttsgo/node-builtin-import, effecttsgo/global-console -- a synchronous theme publishing script.
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { EnvironmentThemeFile, EnvironmentThemeId } from "../packages/contracts/src/server.ts";
import { decodeJsonResult } from "../packages/shared/src/schemaJson.ts";
import { themeCssLoadsRemoteFiles } from "../packages/shared/src/themeCss.ts";
import { UNPUBLISHABLE_THEME_IDS } from "../packages/shared/src/themePalettes.ts";

const MAX_SERVER_THEME_FILES = 32;
const MANIFEST = ".videorc-manifest";

const here = import.meta.dirname;
const [mode = "plan", dirArg] = process.argv.slice(2);
const themesDir = dirArg ?? NodePath.join(NodeOS.homedir(), ".t3", "userdata", "themes");
const css = NodeFS.readFileSync(NodePath.join(here, "videorc-theme.css"), "utf8");
const draftingCss = NodeFS.readFileSync(NodePath.join(here, "drafting.css"), "utf8");
const draftingFlatCss = NodeFS.readFileSync(NodePath.join(here, "drafting-flat.css"), "utf8");
const runeButtonsCss = NodeFS.readFileSync(NodePath.join(here, "rune-buttons.css"), "utf8");
const runeElevationCss = NodeFS.readFileSync(NodePath.join(here, "rune-elevation.css"), "utf8");
const glassCss = NodeFS.readFileSync(NodePath.join(here, "glass.css"), "utf8");
const decodeTheme = decodeJsonResult(EnvironmentThemeFile);
const decodeId = decodeJsonResult(EnvironmentThemeId);

const fail = (message: string): never => {
  console.error(`error: ${message}`);
  process.exit(1);
};

const jsonFiles = (dir: string) =>
  NodeFS.existsSync(dir)
    ? NodeFS.readdirSync(dir)
        .filter((name) => name.endsWith(".json"))
        .toSorted()
    : [];

const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(NodeFS.readFileSync(path, "utf8"));

type Output = { id: string; name: string; source: string; text: string; css: string };
const outputs: Output[] = [];

const environmentDir = NodePath.join(here, "themes", "environment");
const addEnvironment = ({
  id,
  theme,
  baseCss,
  source,
}: {
  id: string;
  theme: Record<string, unknown>;
  baseCss: string;
  source: string;
}) => {
  const sidecarPath = NodePath.join(environmentDir, `${id}.css`);
  const sidecar = NodeFS.existsSync(sidecarPath) ? NodeFS.readFileSync(sidecarPath, "utf8") : null;
  if (sidecar !== null && themeCssLoadsRemoteFiles(sidecar)) fail(`${id}.css loads remote files`);
  const drafting = id.endsWith("-drafting") || id.endsWith("-drafting-glass");
  const parts = [
    baseCss,
    sidecar,
    drafting ? draftingCss : null,
    drafting ? runeElevationCss : null,
  ];
  const themeCss = parts.filter((part) => part !== null).join("\n");
  outputs.push({
    id,
    name: String(theme.name),
    source,
    css: themeCss,
    text: `${JSON.stringify({ ...theme, css: themeCss }, null, 2)}\n`,
  });
};

for (const file of jsonFiles(environmentDir)) {
  const id = file.slice(0, -".json".length);
  const { css: _css, ...theme } = readJson(NodePath.join(environmentDir, file));
  if (!id.endsWith("-drafting")) {
    addEnvironment({ id, theme, baseCss: css, source: `environment ${file}` });
    continue;
  }
  addEnvironment({
    id,
    theme,
    baseCss: `${css}\n${draftingFlatCss}\n${runeButtonsCss}`,
    source: `environment ${file}`,
  });
  const { description: _description, ...rest } = theme;
  const glassId = `${id}-glass`;
  if (NodeFS.existsSync(NodePath.join(environmentDir, `${glassId}.css`))) {
    const draftingSidecarPath = NodePath.join(environmentDir, `${id}.css`);
    const draftingSidecar = NodeFS.existsSync(draftingSidecarPath)
      ? NodeFS.readFileSync(draftingSidecarPath, "utf8")
      : "";
    addEnvironment({
      id: glassId,
      theme: { ...rest, id: glassId, name: `${String(theme.name)} Glass` },
      baseCss: `${css}\n${draftingFlatCss}\n${runeButtonsCss}\n${draftingSidecar}\n${glassCss}`,
      source: `glass copy of ${file}`,
    });
  }
}

if (themeCssLoadsRemoteFiles(css)) fail("videorc-theme.css loads remote files");
if (themeCssLoadsRemoteFiles(draftingCss)) fail("drafting.css loads remote files");
if (themeCssLoadsRemoteFiles(draftingFlatCss)) fail("drafting-flat.css loads remote files");
if (themeCssLoadsRemoteFiles(runeButtonsCss)) fail("rune-buttons.css loads remote files");
if (themeCssLoadsRemoteFiles(runeElevationCss)) fail("rune-elevation.css loads remote files");
if (themeCssLoadsRemoteFiles(glassCss)) fail("glass.css loads remote files");

const ids = new Set<string>();
for (const output of outputs) {
  const decodedId = decodeId(JSON.stringify(output.id));
  if (decodedId._tag !== "Success" || UNPUBLISHABLE_THEME_IDS.has(output.id)) {
    fail(`theme id "${output.id}" from ${output.source} cannot be published`);
  }
  if (ids.has(output.id)) fail(`two themes publish as "${output.id}"`);
  ids.add(output.id);
  const decoded = decodeTheme(output.text);
  if (decoded._tag !== "Success") fail(`${output.source} is not a valid environment theme`);
  if (decoded._tag === "Success" && decoded.success.css !== output.css) {
    fail(`${output.source} lost its CSS`);
  }
}

const manifestPath = NodePath.join(themesDir, MANIFEST);
const previous = NodeFS.existsSync(manifestPath)
  ? NodeFS.readFileSync(manifestPath, "utf8").split("\n").filter(Boolean)
  : [];
const stale = previous.filter((id) => !ids.has(id));
const foreign = jsonFiles(themesDir)
  .map((file) => file.slice(0, -".json".length))
  .filter((id) => !ids.has(id) && !stale.includes(id));
const total = foreign.length + outputs.length;
if (total > MAX_SERVER_THEME_FILES) {
  fail(`${total} theme files. The server reads only ${MAX_SERVER_THEME_FILES}`);
}

let changes = 0;
for (const output of outputs) {
  const path = NodePath.join(themesDir, `${output.id}.json`);
  const current = NodeFS.existsSync(path) ? NodeFS.readFileSync(path, "utf8") : null;
  const state = current === null ? "ADD" : current === output.text ? "SAME" : "UPDATE";
  if (state !== "SAME") changes += 1;
  console.log(
    `${state.padEnd(6)} ${output.id.padEnd(34)} ${output.name.padEnd(34)} ${output.source}`,
  );
}
for (const id of stale) {
  if (NodeFS.existsSync(NodePath.join(themesDir, `${id}.json`))) {
    changes += 1;
    console.log(`REMOVE ${id}`);
  }
}
for (const id of foreign) console.log(`OTHER  ${id} (not managed, not changed)`);

if (mode === "plan") {
  console.log(changes === 0 ? "ok: published themes are current" : `${changes} change(s) to apply`);
  process.exit(changes === 0 ? 0 : 2);
}
if (mode !== "apply") fail(`unknown mode "${mode}". Use plan or apply`);

NodeFS.mkdirSync(themesDir, { recursive: true });
const writeAtomic = ({ path, text }: { path: string; text: string }) => {
  const tmp = `${path}.${process.pid}.tmp`;
  NodeFS.writeFileSync(tmp, text);
  NodeFS.renameSync(tmp, path);
};
for (const output of outputs)
  writeAtomic({ path: NodePath.join(themesDir, `${output.id}.json`), text: output.text });
for (const id of stale) NodeFS.rmSync(NodePath.join(themesDir, `${id}.json`), { force: true });
writeAtomic({ path: manifestPath, text: `${[...ids].toSorted().join("\n")}\n` });
console.log(`ok: ${outputs.length} themes published to ${themesDir}`);
