/** Illustrazioni del progetto, generate con l'IA. Le chiavi sono quelle delle immagini utente: "monsters/lupo". */
const files = import.meta.glob<string>("./**/*.webp", { eager: true, query: "?url&no-inline", import: "default" });

export function illustrationUrl(key: string): string | undefined {
  return files[`./${key}.webp`];
}

export function illustrationThumbUrl(key: string): string | undefined {
  return files[`./${key}.thumb.webp`];
}

/** Chiavi di tutte le illustrazioni, senza le miniature. */
export const illustrationKeys = Object.keys(files)
  .filter((path) => !path.endsWith(".thumb.webp"))
  .map((path) => path.slice(2, -".webp".length));
