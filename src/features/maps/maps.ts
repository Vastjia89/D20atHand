/** Rettangolo in frazioni della mappa: 0 è il bordo in alto a sinistra, 1 quello opposto. */
export type Rect = { x: number; y: number; w: number; h: number };
export type MapZone = Rect & { id: string; name: string; isOpen: boolean };
export type GameMap = {
  id: string;
  name: string;
  campaignId?: string;
  /** Vero: i giocatori vedono solo le zone scoperte. Falso: vedono tutto tranne le zone nascoste. */
  isCovered: boolean;
  zones: MapZone[];
};

export const mapImageKey = (id: string) => `maps/${id}`;
const MIN_SIDE = 0.01;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Rettangolo tra due punti, in qualsiasi verso; null se è solo un tocco. */
export function rectBetween(a: { x: number; y: number }, b: { x: number; y: number }): Rect | null {
  const [x1, x2] = [clamp(a.x), clamp(b.x)].sort((p, q) => p - q);
  const [y1, y2] = [clamp(a.y), clamp(b.y)].sort((p, q) => p - q);
  return x2 - x1 < MIN_SIDE || y2 - y1 < MIN_SIDE ? null : { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

export type Box = [x: number, y: number, w: number, h: number];

/**
 * Cosa disegnare per i giocatori, in pixel. Una zona nascosta vince sempre su una scoperta
 * e si arrotonda verso l'esterno: nel dubbio si copre un pixel in più.
 */
export function maskOf(map: Pick<GameMap, "isCovered" | "zones">, width: number, height: number): { open: Box[]; hidden: Box[] } {
  const box = (z: Rect, out: boolean): Box => {
    const [low, high] = out ? [Math.floor, Math.ceil] : [Math.ceil, Math.floor];
    const [x, y] = [low(z.x * width), low(z.y * height)];
    return [x, y, high((z.x + z.w) * width) - x, high((z.y + z.h) * height) - y];
  };
  return {
    open: map.isCovered ? map.zones.filter((z) => z.isOpen).map((z) => box(z, false)) : [[0, 0, width, height]],
    hidden: map.zones.filter((z) => !z.isOpen).map((z) => box(z, true)),
  };
}

/** Immagine nuova con il nero al posto di ciò che è nascosto: ai giocatori non arriva mai la mappa intera. */
export async function maskedImage(image: string, map: GameMap): Promise<string> {
  const source = new Image();
  source.src = image;
  await source.decode();
  const canvas = document.createElement("canvas");
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Mappa non disegnata.");
  const { open, hidden } = maskOf(map, canvas.width, canvas.height);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const [x, y, w, h] of open) if (w > 0 && h > 0) ctx.drawImage(source, x, y, w, h, x, y, w, h);
  for (const b of hidden) ctx.fillRect(...b);
  return canvas.toDataURL("image/jpeg", 0.88);
}
