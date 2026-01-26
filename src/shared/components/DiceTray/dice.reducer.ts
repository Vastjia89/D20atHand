import type { DiceAction, DiceState } from "./dice.types";

export const initialDiceState: DiceState = {
  history: [],
};

export function diceReducer(state: DiceState, action: DiceAction): DiceState {
  switch (action.type) {
    case "ROLL":
      return {
        ...state,
        history: [action.payload, ...state.history].slice(0, 50),
        // max 50 tiri (performance + UX)
      };

    case "CLEAR_HISTORY":
      return {
        ...state,
        history: [],
      };

    case "REMOVE_ROLL":
      return {
        ...state,
        history: state.history.filter(r => r.id !== action.payload.id),
      };

    default:
      return state;
  }
}
