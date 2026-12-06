export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function useToast() {
  return {
    show: (_message: string) => undefined,
    error: (_message: string) => undefined,
  };
}

export function useRevealedText(text: string): string {
  return text;
}
