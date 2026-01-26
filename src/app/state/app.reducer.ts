import type { AppState, RosterEntity } from "./app.types";
import type { AppAction } from "./app.actions";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export const initialAppState: AppState = {
  settings: { theme: "dark", showDiceDetails: true },
  encounter: { entities: [], activeIndex: 0 },
  roster: { entities: [] },
};

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_THEME":
      return { ...state, settings: { ...state.settings, theme: action.payload } };

    case "TOGGLE_DICE_DETAILS":
      return {
        ...state,
        settings: { ...state.settings, showDiceDetails: !state.settings.showDiceDetails },
      };

    // =====================
    // Encounter
    // =====================
    case "ENCOUNTER_ADD":
      return {
        ...state,
        encounter: { ...state.encounter, entities: [action.payload, ...state.encounter.entities] },
      };

    case "ENCOUNTER_REMOVE": {
      const entities = state.encounter.entities.filter((e) => e.id !== action.payload.id);
      const activeIndex = entities.length === 0 ? 0 : clamp(state.encounter.activeIndex, 0, entities.length - 1);
      return { ...state, encounter: { ...state.encounter, entities, activeIndex } };
    }

    case "ENCOUNTER_SET_ACTIVE": {
      const len = state.encounter.entities.length;
      const activeIndex = len === 0 ? 0 : clamp(action.payload.index, 0, len - 1);
      return { ...state, encounter: { ...state.encounter, activeIndex } };
    }

    case "ENCOUNTER_NEXT_TURN": {
      const len = state.encounter.entities.length;
      if (len === 0) return state;
      return {
        ...state,
        encounter: { ...state.encounter, activeIndex: (state.encounter.activeIndex + 1) % len },
      };
    }

    case "ENCOUNTER_UPDATE_HP":
      return {
        ...state,
        encounter: {
          ...state.encounter,
          entities: state.encounter.entities.map((e) =>
            e.id === action.payload.id ? { ...e, hpCurrent: action.payload.hpCurrent } : e
          ),
        },
      };

    case "ENCOUNTER_TOGGLE_CONDITION":
      return {
        ...state,
        encounter: {
          ...state.encounter,
          entities: state.encounter.entities.map((e) => {
            if (e.id !== action.payload.id) return e;
            const has = e.conditions.includes(action.payload.condition);
            return {
              ...e,
              conditions: has
                ? e.conditions.filter((c) => c !== action.payload.condition)
                : [...e.conditions, action.payload.condition],
            };
          }),
        },
      };

    case "ENCOUNTER_SORT_BY_INITIATIVE": {
      const sorted = [...state.encounter.entities].sort((a, b) => b.initiative - a.initiative);
      return { ...state, encounter: { ...state.encounter, entities: sorted, activeIndex: 0 } };
    }

    // =====================
    // Roster
    // =====================
    case "ROSTER_ADD":
      return {
        ...state,
        roster: { entities: [action.payload, ...state.roster.entities] },
      };

    case "ROSTER_REMOVE":
      return {
        ...state,
        roster: {
          entities: state.roster.entities.filter((x: RosterEntity) => x.id !== action.payload.id),
        },
      };

    case "ROSTER_UPDATE":
      return {
        ...state,
        roster: {
          entities: state.roster.entities.map((x: RosterEntity) =>
            x.id === action.payload.id ? { ...x, ...action.payload.patch } : x
          ),
        },
      };

    default:
      return state;
  }
}
