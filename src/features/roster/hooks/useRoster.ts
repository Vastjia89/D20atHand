import { useCallback } from "react";
import { useApp } from "../../../app/providers/useApp";
import type { RosterEntity } from "../types";
import type { AppStatus } from "../../../app/state/lib/status";
import { persistenceService } from "../../../shared/persistence/persistence.service";

export function useRoster() {
  const { state, dispatch } = useApp();
  const roster = state.roster;

  const setStatus = useCallback((status: AppStatus, error?: string | null) => {
    dispatch({ type: "ROSTER_SET_STATUS", payload: { status, error } });
  }, [dispatch]);

  const addEntity = useCallback((entity: RosterEntity) => {
    dispatch({ type: "ROSTER_ADD", payload: entity });
    persistenceService.saveRosterEntity(entity);
  }, [dispatch]);

  const removeEntity = useCallback((id: string, { keepImage = false } = {}) => {
    dispatch({ type: "ROSTER_REMOVE", payload: { id } });
    persistenceService.removeRosterEntity(id, keepImage);
  }, [dispatch]);

  const updateEntity = useCallback((entity: RosterEntity) => {
    dispatch({ type: "ROSTER_UPDATE", payload: entity });
    persistenceService.saveRosterEntity(entity);
  }, [dispatch]);

  return {
    ...roster,
    setStatus,
    addEntity,
    removeEntity,
    updateEntity,
  };
}
