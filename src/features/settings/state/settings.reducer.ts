import type { SettingsState } from "../types";
import type { SettingsAction } from "./settings.actions";

export const initialSettingsState: SettingsState = {
  theme: "dark",
  showDiceDetails: true,
  language: "it",
};

export function settingsReducer(
  state: SettingsState = initialSettingsState,
  action: SettingsAction
): SettingsState {
  switch (action.type) {
    case "SET_THEME":
      return { ...state, theme: action.payload };
    case "SET_LANGUAGE":
      return { ...state, language: action.payload };
    case "TOGGLE_DICE_DETAILS":
      return { ...state, showDiceDetails: !state.showDiceDetails };
    default:
      return state;
  }
}
