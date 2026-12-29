import { formatCr } from "../lib/encounterUtils";
import type { Monster } from "./types";

/** Filtri dei mostri: usano solo dati presenti nelle schede dell'SRD 5.1. */
export const SIZES = ["Minuscola", "Piccola", "Media", "Grande", "Enorme", "Mastodontica"];

export const MOVEMENTS: Record<string, string> = {
  volare: "Vola", nuotare: "Nuota", scalare: "Scala", scavare: "Scava",
};

export const ALIGNMENTS = ["Buono", "Malvagio", "Legale", "Caotico", "Neutrale", "Senza allineamento"];

export const FEATURES: Record<string, string> = {
  leggendario: "Azioni leggendarie", incantatore: "Lancia incantesimi",
};

/** Chiavi anche dell'indirizzo della pagina. Un valore vuoto o mancante = nessun filtro. */
export const MONSTER_FILTERS = ["tipo", "taglia", "gsmin", "gsmax", "movimento", "allineamento", "capacita"] as const;
export type MonsterFilterValues = Partial<Record<(typeof MONSTER_FILTERS)[number], string>>;

const SIZE_WORD = /\b(minuscol|piccol|medi|grand|enorm|mastodontic)[a-z]*/i;

/** "Umanoide", "Drago", "Non morto"... */
export const monsterType = (m: Pick<Monster, "type">) => m.type.split(SIZE_WORD)[0].trim();

export function monsterSize(m: Pick<Monster, "type">): string {
  const stem = m.type.match(SIZE_WORD)?.[1].toLowerCase();
  return SIZES.find((size) => stem && size.toLowerCase().startsWith(stem)) ?? "";
}

const stemOf = (word: string) => word.slice(0, -1);
const LAW = ["legale", "neutrale", "caotico"];
const MORAL = ["buono", "neutrale", "malvagio"];
const ALL_PAIRS = LAW.flatMap((law) => MORAL.map((moral) => [law, moral]));

/** Allineamenti possibili, come coppie (legge, morale). Vuoto = senza allineamento. */
function alignmentsOf(m: Pick<Monster, "type">): string[][] {
  const text = m.type.slice(m.type.lastIndexOf(",") + 1).trim().toLowerCase();
  if (text.startsWith("senza")) return [];
  const any = text.match(/^qualsiasi allineamento ?(non)? ?(\w+)?/);
  if (any) {
    const [, not, word] = any;
    if (!word) return ALL_PAIRS;
    return ALL_PAIRS.filter((pair) => pair.some((a) => stemOf(a) === stemOf(word)) !== !!not);
  }
  return text.split(/\s+o\s+/).map((option) => {
    const [law, moral = law] = option.split(/\s+/);
    const known = (list: string[], word: string) => list.find((a) => stemOf(a) === stemOf(word)) ?? "";
    return [known(LAW, law), known(MORAL, moral)];
  });
}

export function hasAlignment(m: Pick<Monster, "type">, alignment: string): boolean {
  const pairs = alignmentsOf(m);
  if (alignment === "Senza allineamento") return pairs.length === 0;
  const wanted = alignment.toLowerCase();
  // "Neutrale" da solo è l'allineamento neutrale puro, non "neutrale malvagio".
  return pairs.some(([law, moral]) => wanted === "neutrale" ? law === wanted && moral === wanted : law === wanted || moral === wanted);
}

const castsSpells = (m: Monster) =>
  !!m.traits?.some((block) => typeof block === "string" && /^<b>[^<]*Incantesimi/.test(block));

export function matchesMonster(m: Monster, f: MonsterFilterValues): boolean {
  return (
    (!f.tipo || monsterType(m) === f.tipo) &&
    (!f.taglia || monsterSize(m) === f.taglia) &&
    (!f.gsmin || m.cr >= Number(f.gsmin)) &&
    (!f.gsmax || m.cr <= Number(f.gsmax)) &&
    (!f.movimento || m.speed.includes(f.movimento)) &&
    (!f.allineamento || hasAlignment(m, f.allineamento)) &&
    (f.capacita !== "leggendario" || !!m.legendary) &&
    (f.capacita !== "incantatore" || castsSpells(m))
  );
}

/** Filtri scelti, scritti per l'utente. */
export function activeMonsterFilters(f: MonsterFilterValues): string[] {
  return [
    f.tipo,
    f.taglia,
    f.gsmin && `da GS ${formatCr(Number(f.gsmin))}`,
    f.gsmax && `fino a GS ${formatCr(Number(f.gsmax))}`,
    f.movimento && MOVEMENTS[f.movimento],
    f.allineamento,
    f.capacita && FEATURES[f.capacita],
  ].filter((label): label is string => !!label);
}

export const NO_MONSTER_FILTERS: MonsterFilterValues = Object.fromEntries(MONSTER_FILTERS.map((key) => [key, ""]));
