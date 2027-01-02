import type { CharacterClass, Equipment, MagicItem, Monster, Race, Spell, SrdEntry, SrdRule } from "./types";

/**
 * Compendio in italiano ufficiale, preso dal System Reference Document 5.1
 * (CC-BY-4.0). I testi stanno nell'app: niente traduzioni automatiche né
 * servizi esterni. Ogni file si carica solo quando serve.
 */
type SrdFiles = {
  spells: Spell;
  monsters: Monster;
  equipment: Equipment;
  "magic-items": MagicItem;
  "weapon-properties": SrdRule;
  conditions: SrdRule;
  races: Race;
  classes: CharacterClass;
};
export type SrdFile = keyof SrdFiles;

const importers: Record<SrdFile, () => Promise<{ default: string }>> = {
  spells: () => import("./data/spells.json?raw"),
  monsters: () => import("./data/monsters.json?raw"),
  equipment: () => import("./data/equipment.json?raw"),
  "magic-items": () => import("./data/magic-items.json?raw"),
  "weapon-properties": () => import("./data/weapon-properties.json?raw"),
  conditions: () => import("./data/conditions.json?raw"),
  races: () => import("./data/races.json?raw"),
  classes: () => import("./data/classes.json?raw"),
};

export function isSrdFile(value: string | undefined): value is SrdFile {
  return !!value && value in importers;
}

const loaded = new Map<SrdFile, Promise<SrdEntry[]>>();

export function loadSrd<F extends SrdFile>(file: F): Promise<Array<SrdFiles[F]>> {
  let data = loaded.get(file);
  if (!data) {
    data = importers[file]().then((module) => JSON.parse(module.default) as SrdEntry[]);
    data.catch(() => loaded.delete(file)); // così si può riprovare
    loaded.set(file, data);
  }
  return data as Promise<Array<SrdFiles[F]>>;
}

export async function findSrd<F extends SrdFile>(file: F, id: string): Promise<SrdFiles[F] | undefined> {
  return (await loadSrd(file)).find((entry) => entry.id === id);
}

/** Toglie accenti, maiuscole e apostrofi: "velocita" trova "Velocità". */
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function filterByName<T extends { name: string }>(entries: T[], query: string): T[] {
  const q = normalizeText(query);
  return q ? entries.filter((entry) => normalizeText(entry.name).includes(q)) : entries;
}

/** Nomi dell'SRD 5.1 italiano, nell'ordine alfabetico. */
export const SRD_RACES = [
  "Dragonide", "Elfo", "Gnomo", "Halfling", "Mezzelfo", "Mezzorco", "Nano", "Tiefling", "Umano",
];
export const SRD_CLASSES = [
  "Barbaro", "Bardo", "Chierico", "Druido", "Guerriero", "Ladro",
  "Mago", "Monaco", "Paladino", "Ranger", "Stregone", "Warlock",
];
