import type { RosterAction } from "./roster.actions";
import type { RosterState } from "../types";

export const initialRosterState: RosterState = {
  status: "idle",
  error: null,
  entities: [],
};

export function rosterReducer(
  state: RosterState = initialRosterState,
  action: RosterAction
): RosterState {
  switch (action.type) {
    case "ROSTER_SET_STATUS":
      return { ...state, status: action.payload.status, error: action.payload.error ?? null };

    case "ROSTER_ADD":
      return { ...state, entities: [action.payload, ...state.entities] };

    case "ROSTER_REMOVE":
      return {
        ...state,
        entities: state.entities.filter((x) => x.id !== action.payload.id),
      };

    case "ROSTER_UPDATE":
      return {
        ...state,
        entities: state.entities.map((x) =>
          x.id === action.payload.id ? action.payload : x
        ),
      };

    default:
      return state;
  }
}
