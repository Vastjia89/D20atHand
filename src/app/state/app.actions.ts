import type { EncounterEntity, RosterEntity, Theme } from "./app.types";

export type AppAction =
  | { type: "SET_THEME"; payload: Theme }
  | { type: "TOGGLE_DICE_DETAILS" }
  | { type: "ENCOUNTER_ADD"; payload: EncounterEntity }
  | { type: "ENCOUNTER_REMOVE"; payload: { id: string } }
  | { type: "ENCOUNTER_SET_ACTIVE"; payload: { index: number } }
  | { type: "ENCOUNTER_NEXT_TURN" }
  | { type: "ENCOUNTER_UPDATE_HP"; payload: { id: string; hpCurrent: number } }
  | { type: "ENCOUNTER_TOGGLE_CONDITION"; payload: { id: string; condition: string } }
  | { type: "ENCOUNTER_SORT_BY_INITIATIVE" }
  | { type: "ROSTER_ADD"; payload: RosterEntity }
  | { type: "ROSTER_REMOVE"; payload: { id: string } }
  | { type: "ROSTER_UPDATE"; payload: { id: string; patch: Partial<RosterEntity> } };
