import type { EncounterAction } from "./encounter.actions";
import type { EncounterEntity, EncounterState } from "../types";
import {
  applyDamage, applyDeathSave, applyHealing, grantTempHp, isOut, resolveConcentration, setExhaustion,
  toggleCondition, withUniqueName,
} from "../combatRules";
import { addLog, remember, undo } from "../history";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export const initialEncounterState: EncounterState = {
  status: "idle",
  error: null,
  entities: [],
  activeIndex: 0,
  round: 1,
  isCombatActive: false,
  log: [],
  past: [],
};

const byInitiative = (a: EncounterEntity, b: EncounterEntity) => b.initiative - a.initiative;

function updateOne(
  state: EncounterState,
  id: string,
  change: (e: EncounterEntity) => EncounterEntity
): EncounterState {
  return { ...state, entities: state.entities.map((e) => (e.id === id ? change(e) : e)) };
}

/** Cambia l'ordine senza spostare il turno: resta a chi stava agendo. */
function withOrder(state: EncounterState, entities: EncounterEntity[]): EncounterState {
  // Prima del combattimento non c'è un turno da conservare: inizia il primo.
  const activeId = state.isCombatActive ? state.entities[state.activeIndex]?.id : undefined;
  const activeIndex = Math.max(0, entities.findIndex((e) => e.id === activeId));
  return { ...state, entities, activeIndex };
}

/** All'inizio del proprio turno una creatura recupera le azioni leggendarie e può tirare la ricarica. */
function beginTurn(state: EncounterState): EncounterState {
  const active = state.entities[state.activeIndex];
  if (!active?.legendaryUsed && !active?.hasRolledRecharge) return state;
  return updateOne(state, active.id, (e) => ({ ...e, legendaryUsed: 0, hasRolledRecharge: false }));
}

/** Dà ai mostri visibili un numero che non cambia più: i giocatori possono dire "attacco la creatura 3". */
function withNumbers(entities: EncounterEntity[]): EncounterEntity[] {
  let last = Math.max(0, ...entities.map((e) => e.number ?? 0));
  return entities.map((e) => (e.type === "monster" && !e.hidden && !e.number ? { ...e, number: ++last } : e));
}

/** Ogni cambiamento passa da qui: registro e Annulla restano sempre allineati. */
export function encounterReducer(
  state: EncounterState = initialEncounterState,
  action: EncounterAction
): EncounterState {
  if (action.type === "ENCOUNTER_UNDO") return undo(state);
  return remember(state, applyAction(state, action), action);
}

function applyAction(state: EncounterState, action: EncounterAction): EncounterState {
  switch (action.type) {
    case "ENCOUNTER_SET_STATUS":
      return { ...state, status: action.payload.status, error: action.payload.error ?? null };

    case "ENCOUNTER_ADD":
      return withOrder(state, withNumbers(withUniqueName(state.entities, action.payload)));

    case "ENCOUNTER_REMOVE": {
      const entities = state.entities.filter((e) => e.id !== action.payload.id);
      const active = state.entities[state.activeIndex];
      if (active?.id !== action.payload.id) return withOrder(state, entities);

      // Esce chi stava agendo: tocca al successivo, o al primo del round dopo.
      if (state.activeIndex < entities.length) return beginTurn({ ...state, entities });
      const startsNewRound = state.isCombatActive && entities.length > 0;
      return beginTurn({ ...state, entities, activeIndex: 0, round: startsNewRound ? state.round + 1 : state.round });
    }

    case "ENCOUNTER_SET_ACTIVE": {
      const len = state.entities.length;
      const activeIndex = len === 0 ? 0 : clamp(action.payload.index, 0, len - 1);
      return { ...state, activeIndex };
    }

    case "ENCOUNTER_NEXT_TURN": {
      const len = state.entities.length;
      if (len === 0) return state;
      // Salta chi è fuori combattimento, a meno che lo siano tutti.
      const allOut = state.entities.every(isOut);
      let steps = 1;
      while (!allOut && isOut(state.entities[(state.activeIndex + steps) % len])) steps++;
      const nextIndex = (state.activeIndex + steps) % len;
      const nextRound = state.activeIndex + steps >= len ? state.round + 1 : state.round;
      return beginTurn({ ...state, activeIndex: nextIndex, round: nextRound, isCombatActive: true });
    }

    case "ENCOUNTER_DAMAGE":
      return updateOne(state, action.payload.id, (e) => applyDamage(e, action.payload.amount));

    case "ENCOUNTER_HEAL":
      return updateOne(state, action.payload.id, (e) => applyHealing(e, action.payload.amount));

    case "ENCOUNTER_TEMP_HP":
      return updateOne(state, action.payload.id, (e) => grantTempHp(e, action.payload.amount));

    case "ENCOUNTER_DEATH_SAVE":
      return updateOne(state, action.payload.id, (e) => applyDeathSave(e, action.payload.roll));

    case "ENCOUNTER_CONCENTRATION_CHECK":
      return updateOne(state, action.payload.id, (e) => resolveConcentration(e, action.payload.passed));

    case "ENCOUNTER_SET_EXHAUSTION":
      return updateOne(state, action.payload.id, (e) => setExhaustion(e, action.payload.level));

    case "ENCOUNTER_TOGGLE_CONDITION":
      return updateOne(state, action.payload.id, (e) => toggleCondition(e, action.payload.condition));

    case "ENCOUNTER_SORT_BY_INITIATIVE":
      return withOrder(state, [...state.entities].sort(byInitiative));

    case "ENCOUNTER_REORDER":
      return withOrder(state, action.payload);

    case "ENCOUNTER_UPDATE_ENTITY":
      return updateOne(state, action.payload.id, (e) => ({ ...e, ...action.payload.patch }));

    case "ENCOUNTER_USE_ABILITY":
      return updateOne(state, action.payload.id, (e) => ({ ...e, ...action.payload.patch }));

    case "ENCOUNTER_SET_HIDDEN": {
      const { id, hidden } = action.payload;
      // Chi si nasconde perde il numero: ne riceve uno nuovo quando torna visibile.
      const next = updateOne(state, id, (e) => ({ ...e, hidden, number: undefined }));
      return { ...next, entities: withNumbers(next.entities) };
    }

    case "ENCOUNTER_LOG":
      return { ...state, log: addLog(state.log, state.round, action.payload.text) };

    case "ENCOUNTER_SET_ROUND":
      return { ...state, round: action.payload };

    case "ENCOUNTER_START":
      return {
        ...state,
        entities: withNumbers(action.payload.reduce(withUniqueName, []).sort(byInitiative)),
        activeIndex: 0,
        round: 1,
        isCombatActive: true,
      };

    case "ENCOUNTER_RESET":
      return { ...state, entities: [], activeIndex: 0, round: 1, isCombatActive: false };

    case "ENCOUNTER_SET_ACTIVE_COMBAT":
      return { ...state, isCombatActive: action.payload };

    default:
      return state;
  }
}
