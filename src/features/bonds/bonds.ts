import type { AppState } from "../../app/state/app.types";
import { bookOf, type Bond, type BondStep, type CampaignState, type EntryKind, type Tone } from "../campaign/campaign.reducer";
import { imageKeyOf } from "../campaign/npc";
import { ofActive, partyOf } from "../campaign/party";

export const TONES: Record<Tone, { label: string; color: string }> = {
  alleato: { label: "Alleanza", color: "#7ddc8a" },
  nemico: { label: "Ostilità", color: "#ff8a80" },
  famiglia: { label: "Famiglia", color: "#ffd54f" },
  affari: { label: "Affari", color: "#8fc7ff" },
  altro: { label: "Altro", color: "#d0c4f7" },
};
export const PLAIN_COLOR = "#8d867d";

/** Chi può stare nella mappa dei legami: i PG arrivano dai Personaggi, gli altri dal diario. */
export const PERSON_KINDS: EntryKind[] = ["PNG", "Fazione", "Luogo"];
export type Person = { id: string; name: string; kind: EntryKind | "PG"; imageKey: string; to: string; campaignId?: string };

export function peopleOf({ roster, campaign }: Pick<AppState, "roster" | "campaign">): Person[] {
  return [
    ...partyOf(roster.entities, campaign).map((e): Person => ({ id: e.id, name: e.name, kind: "PG", imageKey: `roster/${e.id}`, to: `/roster/${e.id}`, campaignId: e.campaignId })),
    ...ofActive(campaign.entries, campaign).filter((e) => PERSON_KINDS.includes(e.kind)).map((e): Person => ({
      id: e.id, name: e.name || "Senza nome", kind: e.kind, imageKey: imageKeyOf(e), to: `/diary?voce=${e.id}`, campaignId: e.campaignId,
    })),
  ];
}

/** Il giorno di oggi nella campagna di questa persona. */
export const todayOf = (campaign: CampaignState, person?: { campaignId?: string }) => bookOf(campaign, person?.campaignId).calendar?.day ?? 1;

export const sortSteps = (steps: BondStep[]) => [...steps].sort((a, b) => (a.day ?? 0) - (b.day ?? 0));

/** Com'è il legame in un certo giorno: vale l'ultimo cambiamento già avvenuto. */
export function stepAt(bond: Bond, day: number): BondStep {
  const steps = sortSteps(bond.steps);
  return steps.filter((s) => (s.day ?? 0) <= day).at(-1) ?? steps[0];
}

export const stepLabel = (step: BondStep) => step.label || TONES[step.tone].label;

/** Una linea della mappa. Senza `bond` è un collegamento del diario a cui manca ancora un nome. */
export type Line = { key: string; from: string; to: string; bond?: Bond };

export function linesOf(campaign: CampaignState, people: Person[], showSecrets: boolean): Line[] {
  const ids = new Set(people.map((p) => p.id));
  const all = (campaign.bonds ?? []).filter((b) => ids.has(b.from) && ids.has(b.to));
  const pair = (a: string, b: string) => [a, b].sort().join("|");
  const named = new Set(all.filter((b) => showSecrets || !b.secret).map((b) => pair(b.from, b.to)));
  const plain = campaign.entries.flatMap((e) => e.links.filter((id) => e.id < id && ids.has(e.id) && ids.has(id) && !named.has(pair(e.id, id)))
    .map((id): Line => ({ key: `${e.id}|${id}`, from: e.id, to: id })));
  return [...all.filter((b) => showSecrets || !b.secret).map((b): Line => ({ key: b.id, from: b.from, to: b.to, bond: b })), ...plain];
}

export type Point = { x: number; y: number };
export const NODE = { w: 104, h: 96 };

/** Allontana i nodi che si toccano, restando dentro il riquadro. Il primo resta fermo se `isPinned`. */
function separate(points: Point[], w: number, h: number, isPinned = false) {
  const clamp = (p: Point) => {
    p.x = Math.min(w - NODE.w / 2, Math.max(NODE.w / 2, p.x));
    p.y = Math.min(h - NODE.h / 2, Math.max(NODE.h / 2, p.y));
  };
  for (let round = 0; round < 400; round++) {
    let isClean = true;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const [a, b] = [points[i], points[j]];
        const gapX = NODE.w - Math.abs(b.x - a.x);
        const gapY = NODE.h - Math.abs(b.y - a.y);
        if (gapX <= 0.5 || gapY <= 0.5) continue;
        isClean = false;
        const axis = gapX < gapY && w > NODE.w * 2.5 ? "x" : "y";
        const push = (axis === "x" ? gapX : gapY) / 2 + 0.5;
        const sign = b[axis] >= a[axis] ? 1 : -1;
        const isFixed = isPinned && i === 0;
        if (!isFixed) a[axis] -= sign * push;
        b[axis] += sign * push * (isFixed ? 2 : 1);
        clamp(a);
        clamp(b);
      }
    }
    if (isClean) return points;
  }
  // Non si sono sistemati da soli: ognuno va nella casella libera più vicina
  const [cols, rows] = [Math.floor(w / NODE.w), Math.floor(h / NODE.h)];
  const placed = isPinned ? [points[0]] : [];
  let cells = Array.from({ length: cols * rows }, (_, i) => ({ x: ((i % cols) + 0.5) * (w / cols), y: (Math.floor(i / cols) + 0.5) * (h / rows) }))
    .filter((c) => !placed.some((p) => Math.abs(p.x - c.x) < NODE.w && Math.abs(p.y - c.y) < NODE.h));
  for (const p of points.slice(placed.length)) {
    const distance = (c: Point) => Math.hypot(c.x - p.x, c.y - p.y);
    const cell = cells.reduce<Point | null>((best, c) => (!best || distance(c) < distance(best) ? c : best), null);
    if (!cell) break;
    cells = cells.filter((c) => c !== cell);
    Object.assign(p, cell);
  }
  return points;
}

/** Una persona al centro e le altre intorno. */
export function focusLayout(count: number, w: number): { points: Point[]; height: number } {
  const height = Math.max(520, Math.ceil((count * NODE.w * NODE.h * 3.2) / w));
  const points = [{ x: w / 2, y: height / 2 }];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2 + (count === 2 ? Math.PI / 2 : 0);
    points.push({ x: w / 2 + Math.cos(angle) * (Math.min(w, 900) / 2 - NODE.w / 2), y: height / 2 + Math.sin(angle) * (height / 2 - NODE.h / 2) });
  }
  return { points: separate(points, w, height, true), height };
}

/** Tutta la mappa: chi è collegato si attira, gli altri si respingono. Stessi dati, stesso disegno. */
export function fullLayout(ids: string[], pairs: [string, string][], w: number): { points: Point[]; height: number } {
  const n = ids.length;
  const height = Math.max(440, Math.ceil((n * NODE.w * NODE.h * 3.2) / w));
  const points = ids.map((_, i) => ({ x: w / 2 + Math.cos((i / n) * Math.PI * 2) * w * 0.35, y: height / 2 + Math.sin((i / n) * Math.PI * 2) * height * 0.35 }));
  const index = new Map(ids.map((id, i) => [id, i]));
  const edges = pairs.map(([a, b]) => [index.get(a)!, index.get(b)!]);
  const ideal = Math.sqrt((w * height) / Math.max(1, n)) * 0.9;
  for (let round = 0; round < 200; round++) {
    const moves = points.map((p) => ({ x: (w / 2 - p.x) * 0.3, y: (height / 2 - p.y) * 0.3 }));
    const pull = (i: number, j: number, force: (d: number) => number) => {
      const dx = points[j].x - points[i].x || 0.1;
      const dy = points[j].y - points[i].y || 0.1;
      const d = Math.hypot(dx, dy);
      const f = force(d) / d;
      moves[i].x += dx * f; moves[i].y += dy * f;
      moves[j].x -= dx * f; moves[j].y -= dy * f;
    };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pull(i, j, (d) => -(ideal * ideal) / d);
    for (const [i, j] of edges) pull(i, j, (d) => (d * d) / ideal);
    const limit = (ideal / 2) * (1 - round / 200);
    points.forEach((p, i) => {
      const d = Math.hypot(moves[i].x, moves[i].y) || 1;
      const step = Math.min(d, limit) / d;
      p.x = Math.min(w - NODE.w / 2, Math.max(NODE.w / 2, p.x + moves[i].x * step));
      p.y = Math.min(height - NODE.h / 2, Math.max(NODE.h / 2, p.y + moves[i].y * step));
    });
  }
  return { points: separate(points, w, height), height };
}
