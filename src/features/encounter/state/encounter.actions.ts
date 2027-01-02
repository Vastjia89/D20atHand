import type { EncounterEntity } from "../types";
import type { AppStatus } from "../../../app/state/lib/status";

export type EncounterAction =
  | { type: "ENCOUNTER_SET_STATUS"; payload: { status: AppStatus; error?: string | null } }
  | { type: "ENCOUNTER_ADD"; payload: EncounterEntity }
  | { type: "ENCOUNTER_REMOVE"; payload: { id: string } }
  | { type: "ENCOUNTER_SET_ACTIVE"; payload: { index: number } }
  | { type: "ENCOUNTER_NEXT_TURN" }
  | { type: "ENCOUNTER_DAMAGE"; payload: { id: string; amount: number; source?: string } }
  | { type: "ENCOUNTER_HEAL"; payload: { id: string; amount: number } }
  | { type: "ENCOUNTER_TEMP_HP"; payload: { id: string; amount: number } }
  | { type: "ENCOUNTER_DEATH_SAVE"; payload: { id: string; roll: number } }
  | { type: "ENCOUNTER_CONCENTRATION_CHECK"; payload: { id: string; passed: boolean } }
  | { type: "ENCOUNTER_SET_EXHAUSTION"; payload: { id: string; level: number } }
  | { type: "ENCOUNTER_TOGGLE_CONDITION"; payload: { id: string; condition: string } }
  | { type: "ENCOUNTER_SORT_BY_INITIATIVE" }
  | { type: "ENCOUNTER_REORDER"; payload: EncounterEntity[] }
  | { type: "ENCOUNTER_UPDATE_ENTITY"; payload: { id: string; patch: Partial<EncounterEntity> } }
  | { type: "ENCOUNTER_USE_ABILITY"; payload: { id: string; patch: Pick<EncounterEntity, "used" | "legendaryUsed" | "hasRolledRecharge">; text: string } }
  | { type: "ENCOUNTER_SET_HIDDEN"; payload: { id: string; hidden: boolean } }
  | { type: "ENCOUNTER_LOG"; payload: { text: string } }
  | { type: "ENCOUNTER_UNDO" }
  | { type: "ENCOUNTER_SET_ROUND"; payload: number }
  | { type: "ENCOUNTER_START"; payload: EncounterEntity[] }
  | { type: "ENCOUNTER_RESET" }
  | { type: "ENCOUNTER_SET_ACTIVE_COMBAT"; payload: boolean };
