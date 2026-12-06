const store = new Map<string, string>();

export function readStorage(key: string): string | null {
  return store.get(key) ?? null;
}

export function writeStorage(key: string, value: string): void {
  store.set(key, value);
}

export function canRenderWebIframe(): boolean {
  return false;
}

export function mountSandboxedAppIframe(_hostRef: unknown, _options: unknown): () => void {
  return () => undefined;
}

export function openWorkspaceFile(_path: string): boolean {
  return false;
}
