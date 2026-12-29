import { useCallback } from "react";
import { useApp } from "../../../app/providers/useApp";
import type { DrawerType } from "../types";

export function useUI() {
  const { state, dispatch } = useApp();
  const ui = state.ui;

  const toggleSearch = useCallback((open?: boolean) => {
    dispatch({ type: "UI_TOGGLE_SEARCH", payload: open });
  }, [dispatch]);

  const openDrawer = useCallback((type: DrawerType, index: string) => {
    dispatch({ type: "UI_OPEN_DRAWER", payload: { type, index } });
  }, [dispatch]);

  const closeDrawer = useCallback(() => {
    dispatch({ type: "UI_CLOSE_DRAWER" });
  }, [dispatch]);

  const setFilter = useCallback((key: string, value: string) => {
    dispatch({ type: "UI_SET_FILTER", payload: { key, value } });
  }, [dispatch]);

  return {
    ...ui,
    toggleSearch,
    openDrawer,
    closeDrawer,
    setFilter,
  };
}
