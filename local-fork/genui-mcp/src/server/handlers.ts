import { type output, safeParse, type ZodType } from "zod";
import { checkSpec, renderReplyMarkdown } from "paseo-plugin-genui/shared/fallback";
import * as rpc from "paseo-plugin-genui/shared/rpc";
import {
  examplesReport,
  listGallery,
  loadAgentAudio,
  loadAgentFile,
  loadAgentImage,
  loadGalleryAudio,
  loadGalleryFile,
  loadGalleryImage,
  readGallerySpec,
  sketchFontDataUrl,
} from "paseo-plugin-genui/server/data-source";
import {
  createProjectReader,
  readProjectChanges,
  readProjectCommits,
  readProjectEnvironment,
  readProjectEnvironments,
  readProjectPatches,
  readProjectPullRequest,
  readProjectThreads,
} from "paseo-plugin-genui/server/project";
import { createWebLookups } from "paseo-plugin-genui/server/web/lookups";
import type { PaseoApi } from "../shims/plugin-server";
import type { RpcMethod } from "../shared/card";

export type Route = (raw: unknown) => Promise<unknown>;

export class RpcInputError extends Error {}

function route<I extends ZodType, O extends ZodType>(contract: {
  readonly name: string;
  readonly input: I;
  readonly output: O;
}) {
  return (handler: (input: output<I>) => Promise<output<O>>): Route =>
    async (raw) => {
      const parsed = safeParse(contract.input, raw);
      if (!parsed.success) throw new RpcInputError(`${contract.name}: ${parsed.error.message}`);
      return handler(parsed.data);
    };
}

export function createRoutes(paseo: PaseoApi) {
  const web = createWebLookups(
    async () => true,
    () => true,
  );
  const findImage = async (query: string) => {
    const found = await web.search(query);
    return found.ok ? found.image : null;
  };
  const loader = (agentId: string) => (request: { readonly path: string; readonly raw: boolean }) =>
    loadAgentFile(paseo, agentId, request.path, { raw: request.raw });

  return {
    "genui.load_data": route(rpc.loadDataRpc)(({ agentId, path, raw }) =>
      loadAgentFile(paseo, agentId, path, { raw }),
    ),
    "genui.load_image": route(rpc.loadImageRpc)(({ agentId, path }) =>
      loadAgentImage(paseo, agentId, path),
    ),
    "genui.load_audio": route(rpc.loadAudioRpc)(({ agentId, path }) =>
      loadAgentAudio(paseo, agentId, path),
    ),
    "genui.render_markdown": route(rpc.renderMarkdownRpc)(async ({ agentId, text }) => ({
      markdown: await renderReplyMarkdown(
        text,
        loader(agentId),
        findImage,
        createProjectReader(paseo, agentId),
      ),
    })),
    "genui.check_ui": route(rpc.checkUiRpc)(({ agentId, spec }) =>
      checkSpec(spec, loader(agentId), findImage, createProjectReader(paseo, agentId)),
    ),
    "genui.ui_examples": route(rpc.uiExamplesRpc)(({ components }) => examplesReport(components)),
    "genui.gallery_list": route(rpc.galleryListRpc)(async () => ({ names: await listGallery() })),
    "genui.gallery_get": route(rpc.galleryGetRpc)(async ({ name }) => ({
      source: await readGallerySpec(name),
    })),
    "genui.gallery_data": route(rpc.galleryDataRpc)(({ path, raw }) =>
      loadGalleryFile(path, { raw }),
    ),
    "genui.gallery_image": route(rpc.galleryImageRpc)(({ path }) => loadGalleryImage(path)),
    "genui.gallery_audio": route(rpc.galleryAudioRpc)(({ path }) => loadGalleryAudio(path)),
    "genui.sketch_font": route(rpc.sketchFontRpc)(async () => ({
      dataUrl: await sketchFontDataUrl(),
    })),
    "genui.web_image": route(rpc.webImageRpc)(({ url }) => web.image(url)),
    "genui.web_search": route(rpc.webSearchRpc)(({ query }) => web.search(query)),
    "genui.web_geocode": route(rpc.webGeocodeRpc)(({ name, near }) => web.geocode(name, near)),
    "genui.web_tile": route(rpc.webTileRpc)(({ z, x, y }) => web.tile(z, x, y)),
    "genui.project_changes": route(rpc.projectChangesRpc)(({ agentId, target, paths }) =>
      readProjectChanges(paseo, agentId, target, paths),
    ),
    "genui.project_patches": route(rpc.projectPatchesRpc)(({ agentId, target, paths }) =>
      readProjectPatches(paseo, agentId, target, paths),
    ),
    "genui.project_commits": route(rpc.projectCommitsRpc)(({ agentId }) =>
      readProjectCommits(paseo, agentId),
    ),
    "genui.project_pull_request": route(rpc.projectPullRequestRpc)(({ agentId }) =>
      readProjectPullRequest(paseo, agentId),
    ),
    "genui.project_threads": route(rpc.projectThreadsRpc)(({ agentId, ids }) =>
      readProjectThreads(paseo, agentId, ids),
    ),
    "genui.project_environments": route(rpc.projectEnvironmentsRpc)(({ agentId }) =>
      readProjectEnvironments(paseo, agentId, false),
    ),
    "genui.project_environment": route(rpc.projectEnvironmentRpc)(({ agentId, environmentId }) =>
      readProjectEnvironment(paseo, agentId, environmentId),
    ),
    "genui.append_demo": route(rpc.appendDemoRpc)(async ({ component }) => ({
      appended: false,
      name: component ?? "",
    })),
  } satisfies Record<RpcMethod, Route>;
}
