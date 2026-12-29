import type { FavoritesState } from "../types";
import type { FavoritesAction } from "./favorites.actions";

export const initialFavoritesState: FavoritesState = {
  indices: [],
};

export function favoritesReducer(
  state: FavoritesState = initialFavoritesState,
  action: FavoritesAction
): FavoritesState {
  switch (action.type) {
    case "FAVORITES_TOGGLE": {
      const exists = state.indices.includes(action.payload);
      const indices = exists
        ? state.indices.filter((i) => i !== action.payload)
        : [...state.indices, action.payload];
      return { ...state, indices };
    }
    default:
      return state;
  }
}
