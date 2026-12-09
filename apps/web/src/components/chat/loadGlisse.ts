let glisse: Promise<typeof import("glisse")> | undefined;

export function loadGlisse() {
  return (glisse ??= import("glisse"));
}
