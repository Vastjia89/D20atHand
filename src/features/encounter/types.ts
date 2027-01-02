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
  /** Usi già spesi delle capacità limitate, per chiave. Quelle con ricarica valgono 1 finché non tornano. */
  used?: Record<string, number>;
  /** Azioni leggendarie spese dall'inizio del suo ultimo turno. */
  legendaryUsed?: number;
  /** Ha già tirato la ricarica in questo turno. */
  hasRolledRecharge?: boolean;
  /** Nascosto ai giocatori: non compare sul loro schermo. */
  hidden?: boolean;
  /** Numero con cui i giocatori lo vedono quando i nomi dei mostri sono coperti. */
  number?: number;
};

/** Riga del registro del combattimento. */
export type LogEntry = { n: number; round: number; text: string };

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
  /** Assente nei combattimenti salvati dalle versioni precedenti. */
  log?: LogEntry[];
};

/** Stato a cui torna Annulla; `text` è l'azione che verrebbe annullata. */
export type Snapshot = Required<ActiveEncounter> & { text: string };

/** `past` vale solo finché l'app resta aperta: non si salva. */
export type EncounterState = AsyncFeatureState & Required<ActiveEncounter> & { past: Snapshot[] };
