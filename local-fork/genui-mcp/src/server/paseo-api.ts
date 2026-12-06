import * as NodeChildProcess from "node:child_process";
import * as NodePath from "node:path";
import * as NodeUtil from "node:util";
import { AGENT_ID } from "../shared/card";
import type { PaseoAgent, PaseoApi, PaseoWorkspace } from "../shims/plugin-server";

const execFileAsync = NodeUtil.promisify(NodeChildProcess.execFile);

interface WorktreeBlock {
  readonly directory: string;
  readonly branch: string | null;
}

function parseWorktrees(porcelain: string): WorktreeBlock[] {
  return porcelain
    .split(/\n\n+/)
    .map((block) => block.split("\n"))
    .flatMap((lines) => {
      const directory = lines
        .find((line) => line.startsWith("worktree "))
        ?.slice("worktree ".length);
      if (directory === undefined || lines.includes("bare")) return [];
      const branch =
        lines.find((line) => line.startsWith("branch "))?.slice("branch refs/heads/".length) ??
        null;
      return [{ directory, branch }];
    });
}

async function listWorkspaces(cwd: string): Promise<PaseoWorkspace[]> {
  const listed = await execFileAsync("git", ["worktree", "list", "--porcelain"], {
    cwd,
    timeout: 10_000,
  }).then(
    ({ stdout }) => parseWorktrees(stdout),
    () => [],
  );
  const main = listed[0]?.directory ?? cwd;
  const entries = (listed.length > 0 ? listed : [{ directory: cwd, branch: null }]).map(
    ({ directory, branch }): PaseoWorkspace => ({
      id: directory,
      projectId: main,
      title: branch ?? NodePath.basename(directory),
      workspaceDirectory: directory,
      workspaceKind: directory === main ? "checkout" : "worktree",
      projectKind: listed.length > 0 ? "git" : "directory",
      archivingAt: null,
    }),
  );
  const holdsCwd = ({ workspaceDirectory }: PaseoWorkspace) =>
    workspaceDirectory !== null &&
    (cwd === workspaceDirectory || cwd.startsWith(`${workspaceDirectory}${NodePath.sep}`));
  return entries.toSorted((left, right) => Number(holdsCwd(right)) - Number(holdsCwd(left)));
}

export function createPaseoApi(workspaceRoot: () => string): PaseoApi {
  const agent = (): PaseoAgent => ({
    id: AGENT_ID,
    cwd: workspaceRoot(),
    status: "idle",
    provider: "t3-code",
    updatedAt: new Date().toISOString(),
  });
  return {
    agents: {
      list: async () => ({ entries: [] }),
      ref: () => ({
        current: agent,
        refresh: async () => ({ agent: agent() }),
        timeline: { refetch: async () => ({ entries: [] }) },
      }),
    },
    workspaces: { list: async () => ({ entries: await listWorkspaces(workspaceRoot()) }) },
  };
}
