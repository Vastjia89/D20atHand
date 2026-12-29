import type { UIState } from "../types";
import type { UIAction } from "./ui.actions";

export const initialUIState: UIState = {
  isSearchOpen: false,
  activeDrawer: null,
  filters: {},
};

export function uiReducer(state: UIState = initialUIState, action: UIAction): UIState {
  switch (action.type) {
    case "UI_TOGGLE_SEARCH":
      return { ...state, isSearchOpen: action.payload ?? !state.isSearchOpen };
    case "UI_OPEN_DRAWER":
      return { ...state, activeDrawer: action.payload };
    case "UI_CLOSE_DRAWER":
      return { ...state, activeDrawer: null };
    case "UI_SET_FILTER":
      return {
        ...state,
        filters: { ...state.filters, [action.payload.key]: action.payload.value },
      };
    default:
      return state;
  }
}
