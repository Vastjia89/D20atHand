import { useCallback } from "react";
import { useApp } from "../../../app/providers/useApp";

export function useFavorites() {
  const { state, dispatch } = useApp();
  const favorites = state.favorites;

  const toggleFavorite = useCallback((index: string) => {
    dispatch({ type: "FAVORITES_TOGGLE", payload: index });
  }, [dispatch]);

  const isFavorite = useCallback((index: string) => {
    return favorites.indices.includes(index);
  }, [favorites.indices]);

  return {
    ...favorites,
    toggleFavorite,
    isFavorite,
  };
}
