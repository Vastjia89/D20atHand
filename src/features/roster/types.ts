import type { AbilityScores, Speed } from "../../shared/types/dnd";

export type RosterEntityType = "pc" | "npc" | "mob";
export const ROSTER_TYPE_LABELS: Record<RosterEntityType, string> = {
  pc: "PG",
  npc: "PNG",
  mob: "Mostro",
};

export type NpcAttitude = "friendly" | "neutral" | "hostile";

export type RosterEntity = {
  id: string;
  type: RosterEntityType;
  name: string;

  // ---- PC-like ----
  level?: number;
  cr?: number;
  alignment?: string;
  race?: string;
  className?: string;
  background?: string;

  abilities: AbilityScores;
  initiativeBonus?: number;

  // ---- Combat quick ----
  hpMax: number;
  hpCurrent?: number;
  ac?: number;
  speed?: Speed;

  // ---- NPC/DM tools ----
  role?: string;
  /** Scheda ufficiale da cui è partito: ne mostra tratti e azioni. */
  baseSrdId?: string;
  attitude?: NpcAttitude;
  goal?: string;
  hook?: string;
  quirk?: string;
  secret?: string;

  // Quick combat notes
  attackBonus?: number;
  damageNote?: string;
  abilitiesNote?: string;

  // Note/libero
  notes?: string;
};

import type { AsyncFeatureState } from "../../app/state/lib/status";

export type RosterState = AsyncFeatureState & {
  entities: RosterEntity[];
};
