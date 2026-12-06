export interface PaseoAgent {
  readonly id: string;
  readonly cwd: string | null;
  readonly title?: string | null;
  readonly status: string;
  readonly requiresAttention?: boolean;
  readonly attentionReason?: string | null;
  readonly archivedAt?: string | null;
  readonly provider: string;
  readonly model?: string | null;
  readonly thinkingOptionId?: string | null;
  readonly updatedAt: string;
  readonly workspaceId?: string;
  readonly runtimeInfo?: unknown;
  readonly labels?: Record<string, string>;
}

export interface PaseoWorkspace {
  readonly id: string;
  readonly projectId: string;
  readonly title: string | null;
  readonly workspaceDirectory: string | null;
  readonly workspaceKind: "worktree" | "checkout";
  readonly projectKind: "git" | "directory";
  readonly archivingAt: string | null;
}

export type PaseoTimelineItem =
  | { readonly type: "assistant_message" | "user_message"; readonly text: string }
  | { readonly type: "tool_call" };

export interface PaseoAgentRef {
  current(): PaseoAgent | null;
  refresh(): Promise<{ readonly agent: PaseoAgent } | null>;
  readonly timeline: {
    refetch(options: { readonly limit: number }): Promise<{
      readonly entries: ReadonlyArray<{ readonly item: PaseoTimelineItem }>;
      readonly error?: string;
    }>;
  };
}

export interface PaseoApi {
  readonly agents: {
    list(): Promise<{ readonly entries: ReadonlyArray<{ readonly agent: PaseoAgent }> }>;
    ref(agentId: string): PaseoAgentRef;
  };
  readonly workspaces: {
    list(): Promise<{ readonly entries: ReadonlyArray<PaseoWorkspace> }>;
  };
}

export interface PluginHandlerContext {
  readonly paseo: PaseoApi;
}
