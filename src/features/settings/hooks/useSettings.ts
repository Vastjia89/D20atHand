import { useCallback } from "react";
import { useApp } from "../../../app/providers/useApp";
import type { Theme } from "../types";

export function useSettings() {
  const { state, dispatch } = useApp();
  const settings = state.settings;

  const setTheme = useCallback((theme: Theme) => {
    dispatch({ type: "SET_THEME", payload: theme });
  }, [dispatch]);

  const setLanguage = useCallback((lang: "en" | "it") => {
    dispatch({ type: "SET_LANGUAGE", payload: lang });
  }, [dispatch]);

  const toggleDiceDetails = useCallback(() => {
    dispatch({ type: "TOGGLE_DICE_DETAILS" });
  }, [dispatch]);

  return {
    ...settings,
    setTheme,
    setLanguage,
    toggleDiceDetails,
  };
}
