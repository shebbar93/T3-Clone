import { openLink } from "../bridge";

export { useRpc } from "../rpc-client";

export function openExternalUrl(url: string): Promise<void> {
  return openLink(url);
}

export function usePaseo(): Record<string, never> {
  return {};
}

export function useSettings<T>(defaults: T): T {
  return defaults;
}
