import type { AbilityKey } from "../../../shared/types/dnd";

/** Quali caratteristiche contano di più per ogni classe. È un consiglio per chi crea, non una regola dell'SRD. */
export const RANKS = ["Primaria", "Secondaria", "Terza", "Sacrificabile"] as const;
export type Rank = (typeof RANKS)[number];
type Priority = Record<Rank, AbilityKey[]> & { note?: string };

const row = (Primaria: AbilityKey[], Secondaria: AbilityKey[], Terza: AbilityKey[], Sacrificabile: AbilityKey[], note?: string): Priority =>
  ({ Primaria, Secondaria, Terza, Sacrificabile, note });

export const PRIORITIES: Record<string, Priority> = {
  Barbaro: row(["str"], ["con"], ["dex"], ["int", "cha"], "La Destrezza serve per la CA senza armatura."),
  Bardo: row(["cha"], ["dex"], ["con"], ["str"]),
  Chierico: row(["wis"], ["con"], ["str", "dex"], ["int", "cha"], "Forza se indossa armature pesanti, altrimenti Destrezza."),
  Druido: row(["wis"], ["con"], ["dex"], ["str", "cha"]),
  Guerriero: row(["str", "dex"], ["con"], ["wis"], ["int", "cha"], "Scegli Forza o Destrezza in base alle armi. La Saggezza serve per i tiri salvezza."),
  Ladro: row(["dex"], ["con"], ["int", "cha"], ["str"], "Intelligenza o Carisma, secondo le abilità che vuoi usare."),
  Mago: row(["int"], ["con"], ["dex"], ["str"], "La Destrezza serve per CA e iniziativa."),
  Monaco: row(["dex"], ["wis"], ["con"], ["str", "int", "cha"]),
  Paladino: row(["str", "dex"], ["cha"], ["con"], ["int"], "Di solito Forza; la Destrezza è l'alternativa."),
  Ranger: row(["dex", "str"], ["wis"], ["con"], ["int", "cha"], "Di solito Destrezza; la Forza è l'alternativa."),
  Stregone: row(["cha"], ["con"], ["dex"], ["str"]),
  Warlock: row(["cha"], ["con"], ["dex"], ["str"]),
};

export const rankOf = (className: string, ability: AbilityKey): Rank | undefined =>
  RANKS.find((r) => PRIORITIES[className]?.[r].includes(ability));
