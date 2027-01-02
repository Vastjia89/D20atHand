import { useCallback } from "react";
import { useApp } from "../../../app/providers/useApp";
import type { EncounterEntity } from "../types";
import type { AppStatus } from "../../../app/state/lib/status";

export function useEncounter() {
  const { state, dispatch } = useApp();
  const encounter = state.encounter;

  const setStatus = useCallback((status: AppStatus, error?: string | null) => {
    dispatch({ type: "ENCOUNTER_SET_STATUS", payload: { status, error } });
  }, [dispatch]);

  const addEntity = useCallback((entity: EncounterEntity) => {
    dispatch({ type: "ENCOUNTER_ADD", payload: entity });
  }, [dispatch]);

  const removeEntity = useCallback((id: string) => {
    dispatch({ type: "ENCOUNTER_REMOVE", payload: { id } });
  }, [dispatch]);

  const setActive = useCallback((index: number) => {
    dispatch({ type: "ENCOUNTER_SET_ACTIVE", payload: { index } });
  }, [dispatch]);

  const nextTurn = useCallback(() => {
    dispatch({ type: "ENCOUNTER_NEXT_TURN" });
  }, [dispatch]);

  const damage = useCallback((id: string, amount: number, source?: string) => {
    dispatch({ type: "ENCOUNTER_DAMAGE", payload: { id, amount, source } });
  }, [dispatch]);

  const heal = useCallback((id: string, amount: number) => {
    dispatch({ type: "ENCOUNTER_HEAL", payload: { id, amount } });
  }, [dispatch]);

  const grantTempHp = useCallback((id: string, amount: number) => {
    dispatch({ type: "ENCOUNTER_TEMP_HP", payload: { id, amount } });
  }, [dispatch]);

  const deathSave = useCallback((id: string, roll: number) => {
    dispatch({ type: "ENCOUNTER_DEATH_SAVE", payload: { id, roll } });
  }, [dispatch]);

  const resolveConcentration = useCallback((id: string, passed: boolean) => {
    dispatch({ type: "ENCOUNTER_CONCENTRATION_CHECK", payload: { id, passed } });
  }, [dispatch]);

  const setExhaustion = useCallback((id: string, level: number) => {
    dispatch({ type: "ENCOUNTER_SET_EXHAUSTION", payload: { id, level } });
  }, [dispatch]);

  const toggleCondition = useCallback((id: string, condition: string) => {
    dispatch({ type: "ENCOUNTER_TOGGLE_CONDITION", payload: { id, condition } });
  }, [dispatch]);

  const sortByInitiative = useCallback(() => {
    dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" });
  }, [dispatch]);

  const setRound = useCallback((round: number) => {
    dispatch({ type: "ENCOUNTER_SET_ROUND", payload: round });
  }, [dispatch]);

  const resetEncounter = useCallback(() => {
    dispatch({ type: "ENCOUNTER_RESET" });
  }, [dispatch]);

  const updateEntity = useCallback((id: string, patch: Partial<EncounterEntity>) => {
    dispatch({ type: "ENCOUNTER_UPDATE_ENTITY", payload: { id, patch } });
  }, [dispatch]);

  const setActiveCombat = useCallback((isActive: boolean) => {
    dispatch({ type: "ENCOUNTER_SET_ACTIVE_COMBAT", payload: isActive });
  }, [dispatch]);

  const reorderEntities = useCallback((entities: EncounterEntity[]) => {
    dispatch({ type: "ENCOUNTER_REORDER", payload: entities });
  }, [dispatch]);

  const undo = useCallback(() => {
    dispatch({ type: "ENCOUNTER_UNDO" });
  }, [dispatch]);

  const setHidden = useCallback((id: string, hidden: boolean) => {
    dispatch({ type: "ENCOUNTER_SET_HIDDEN", payload: { id, hidden } });
  }, [dispatch]);

  const logRoll = useCallback((text: string) => {
    dispatch({ type: "ENCOUNTER_LOG", payload: { text } });
  }, [dispatch]);

  const spendAbility = useCallback(
    (id: string, patch: Pick<EncounterEntity, "used" | "legendaryUsed" | "hasRolledRecharge">, text: string) => {
      dispatch({ type: "ENCOUNTER_USE_ABILITY", payload: { id, patch, text } });
    },
    [dispatch]
  );

  return {
    ...encounter,
    undo,
    setHidden,
    logRoll,
    spendAbility,
    setStatus,
    addEntity,
    removeEntity,
    setActive,
    nextTurn,
    damage,
    heal,
    grantTempHp,
    deathSave,
    resolveConcentration,
    setExhaustion,
    toggleCondition,
    sortByInitiative,
    setRound,
    resetEncounter,
    updateEntity,
    setActiveCombat,
    reorderEntities,
  };
}
