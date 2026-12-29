import type { AsyncFeatureState } from "../../app/state/lib/status";
import type { AbilityScores } from "../../shared/types/dnd";

export type EncounterSource =
  | { srdId: string }
  | { rosterId: string }
  | { homebrewId: string };

export type EncounterEntity = {
  id: string;
  name: string;
  type: "pc" | "monster";
  /** PNG del Master: non è per forza un nemico. */
  isNpc?: boolean;
  initiative: number;
  hpCurrent: number;
  hpMax: number;
  ac?: number;
  conditions: string[];
  isConcentrating?: boolean;
  /** CD dei tiri salvezza su Costituzione ancora da fare per restare concentrati. */
  concentrationChecks?: number[];
  tempHp?: number;
  /** Tiri salvezza contro morte, solo per i personaggi a 0 punti ferita. */
  deathSaves?: { successes: number; failures: number };
  /** Livello di indebolimento, da 0 a 6. */
  exhaustion?: number;
  notes?: string;
  source?: EncounterSource;
};

/** Mostro scelto nel Builder, prima che il combattimento inizi. */
export type MonsterSelection = {
  id: string;
  name: string;
  /** Identificativo nel compendio (SRD italiano). */
  srdId?: string;
  homebrewId?: string;
  cr: number;
  xp: number;
  ac: number;
  hpMax: number;
  initiativeBonus: number;
};

export type EncounterTemplate = {
  id: string;
  name: string;
  entities: MonsterSelection[];
  difficulty: string;
  totalXp: number;
};

export type HomebrewMonster = {
  id: string;
  name: string;
  type: string;
  cr: number;
  xp: number;
  ac: number;
  hpMax: number;
  abilities: AbilityScores;
  actions: Array<{ name: string; desc: string }>;
  notes: string;
};

export type ActiveEncounter = {
  entities: EncounterEntity[];
  activeIndex: number;
  round: number;
  isCombatActive: boolean;
};

export type EncounterState = AsyncFeatureState & ActiveEncounter;
