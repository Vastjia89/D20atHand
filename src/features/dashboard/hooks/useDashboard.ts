import { useCallback } from "react";
import { useApp } from "../../../app/providers/useApp";
import type { RecentItem } from "../types";
import type { AppStatus } from "../../../app/state/lib/status";

export function useDashboard() {
  const { state, dispatch } = useApp();
  const dashboard = state.dashboard;

  const setStatus = useCallback((status: AppStatus, error?: string | null) => {
    dispatch({ type: "DASHBOARD_SET_STATUS", payload: { status, error } });
  }, [dispatch]);

  const updateNotes = useCallback((notes: string) => {
    dispatch({ type: "DASHBOARD_UPDATE_NOTES", payload: notes });
  }, [dispatch]);

  const addRecent = useCallback((item: Omit<RecentItem, "at">) => {
    dispatch({ type: "DASHBOARD_ADD_RECENT", payload: item });
  }, [dispatch]);

  return {
    ...dashboard,
    setStatus,
    updateNotes,
    addRecent,
  };
}
