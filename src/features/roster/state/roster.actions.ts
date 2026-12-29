import type { RosterEntity } from "../types";
import type { AppStatus } from "../../../app/state/lib/status";

export type RosterAction =
  | { type: "ROSTER_SET_STATUS"; payload: { status: AppStatus; error?: string | null } }
  | { type: "ROSTER_ADD"; payload: RosterEntity }
  | { type: "ROSTER_REMOVE"; payload: { id: string } }
  | { type: "ROSTER_UPDATE"; payload: RosterEntity };
