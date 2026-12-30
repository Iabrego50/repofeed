function vitePhotos() {
  try {
    return import.meta.glob("../../public/deck-photos/*.jpg", {
      eager: true,
      query: "?inline",
      import: "default",
    }) as Record<string, string>;
  } catch {
    return {};
  }
}

const inlined = vitePhotos();

function fromGlob(file: string) {
  const hit = Object.entries(inlined).find(([path]) => path.endsWith("/" + file));
  return hit?.[1] ?? null;
}

async function fromDisk(file: string) {
  try {
    const fs = (await import(/* @vite-ignore */ "node:fs/promises")) as unknown as {
      readFile: (path: string) => Promise<Uint8Array>;
    };
    const path = (await import(/* @vite-ignore */ "node:path")) as unknown as {
      resolve: (...parts: string[]) => string;
    };
    const cwd = (globalThis as { process?: { cwd?: () => string } }).process?.cwd?.();
    if (!cwd) return null;
    const bytes = await fs.readFile(path.resolve(cwd, "public/deck-photos", file));
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return "data:image/jpeg;base64," + btoa(binary);
  } catch {
    return null;
  }
}

/** JPEG data URL for PowerPoint. Browser builds inline the curated files. */
export async function deckPhotoData(file: string): Promise<string | null> {
  return fromGlob(file) ?? (await fromDisk(file));
}
