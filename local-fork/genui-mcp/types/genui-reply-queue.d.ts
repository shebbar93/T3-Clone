export interface QueuedReply {
  readonly id: string;
  readonly text: string;
}

export function queueOf(agentId: string): readonly QueuedReply[];
export function subscribeQueues(listener: () => void): () => void;
export function knownQueueAgents(): string[];
