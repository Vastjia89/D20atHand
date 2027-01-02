import { isDead, isOut, isStable } from "./combatRules";
import type { EncounterAction } from "./state/encounter.actions";
import type { EncounterEntity, EncounterState, LogEntry, Snapshot } from "./types";

const MAX_UNDO = 50;
const MAX_LOG = 300;
const START_TEXT = "Inizia il combattimento";

const byId = (state: EncounterState, id: string) => state.entities.find((e) => e.id === id);
const hp = (e: EncounterEntity) => `${e.hpCurrent} PF${e.tempHp ? ` +${e.tempHp} temporanei` : ""}`;

function fate(before: EncounterEntity, after: EncounterEntity): string {
  if (isDead(after) && !isDead(before)) return ". È morto";
  if (isStable(after) && !isStable(before)) return ". È stabile";
  if (after.hpCurrent > 0 || before.hpCurrent === 0) return "";
  return isOut(after) ? ". Sconfitto" : ". È morente";
}

/** Frase per il registro, o null se l'azione non cambia il combattimento (e non si annulla). */
function describe(before: EncounterState, after: EncounterState, action: EncounterAction): string | null {
  switch (action.type) {
    case "ENCOUNTER_START":
      return START_TEXT;
    case "ENCOUNTER_RESET":
      return before.entities.length > 0 ? "Fine del combattimento" : null;
    case "ENCOUNTER_ADD":
      return `${byId(after, action.payload.id)?.name ?? action.payload.name} entra in combattimento`;
    case "ENCOUNTER_REMOVE": {
      const removed = byId(before, action.payload.id);
      return removed ? `${removed.name} esce dal combattimento` : null;
    }
    case "ENCOUNTER_NEXT_TURN": {
      const next = after.entities[after.activeIndex];
      return next ? `Tocca a ${next.name}` : null;
    }
    case "ENCOUNTER_REORDER":
      return "Ordine dei turni cambiato";
    case "ENCOUNTER_SET_ROUND":
      return `Round ${action.payload}`;
    case "ENCOUNTER_DAMAGE":
    case "ENCOUNTER_HEAL":
    case "ENCOUNTER_TEMP_HP":
    case "ENCOUNTER_DEATH_SAVE":
    case "ENCOUNTER_CONCENTRATION_CHECK":
    case "ENCOUNTER_SET_EXHAUSTION":
    case "ENCOUNTER_TOGGLE_CONDITION":
    case "ENCOUNTER_UPDATE_ENTITY":
    case "ENCOUNTER_USE_ABILITY": {
      const a = byId(before, action.payload.id);
      const b = byId(after, action.payload.id);
      return a && b && a !== b ? describeEntity(a, b, action) : null;
    }
    default:
      return null;
  }
}

function describeEntity(a: EncounterEntity, b: EncounterEntity, action: EncounterAction): string | null {
  switch (action.type) {
    case "ENCOUNTER_DAMAGE": {
      const { amount, source } = action.payload;
      return `${b.name} subisce ${amount} ${amount === 1 ? "danno" : "danni"}${source ? ` (${source})` : ""}: ${hp(b)}${fate(a, b)}`;
    }
    case "ENCOUNTER_HEAL":
      return `${b.name} recupera ${b.hpCurrent - a.hpCurrent} punti ferita: ${hp(b)}`;
    case "ENCOUNTER_TEMP_HP":
      return `${b.name} ha ${b.tempHp ?? 0} punti ferita temporanei`;
    case "ENCOUNTER_DEATH_SAVE":
      return `${b.name}, tiro salvezza contro morte: ${action.payload.roll}${fate(a, b)}`;
    case "ENCOUNTER_CONCENTRATION_CHECK":
      return `${b.name} ${action.payload.passed ? "mantiene" : "perde"} la concentrazione`;
    case "ENCOUNTER_SET_EXHAUSTION":
      return `${b.name}: indebolimento ${b.exhaustion ?? 0}`;
    case "ENCOUNTER_TOGGLE_CONDITION": {
      const { condition } = action.payload;
      return `${b.name}: ${b.conditions.includes(condition) ? "" : "non più "}${condition.toLowerCase()}`;
    }
    case "ENCOUNTER_USE_ABILITY":
      return action.payload.text;
    case "ENCOUNTER_UPDATE_ENTITY": {
      const { patch } = action.payload;
      if (patch.initiative !== undefined) return `${b.name}: iniziativa ${b.initiative}`;
      if (patch.isConcentrating !== undefined) return `${b.name} ${b.isConcentrating ? "si concentra" : "non è più concentrato"}`;
      if (patch.deathSaves !== undefined) return `${b.name}: tiri salvezza contro morte corretti`;
      return null; // le note non entrano nel registro
    }
    default:
      return null;
  }
}

export function addLog(log: LogEntry[], round: number, text: string): LogEntry[] {
  return [...log, { n: (log[log.length - 1]?.n ?? 0) + 1, round, text }].slice(-MAX_LOG);
}

/** Aggiunge al nuovo stato la riga del registro e il punto a cui tornare con Annulla. */
export function remember(before: EncounterState, after: EncounterState, action: EncounterAction): EncounterState {
  if (before === after) return after;
  const text = describe(before, after, action);
  if (text === null) return after;
  const { entities, activeIndex, round, isCombatActive, log } = before;
  const snapshot: Snapshot = { entities, activeIndex, round, isCombatActive, log, text };
  const isNewFight = action.type === "ENCOUNTER_START";
  return {
    ...after,
    past: [...before.past, snapshot].slice(-MAX_UNDO),
    log: addLog(isNewFight ? [] : before.log, after.round, text),
  };
}

export function undo(state: EncounterState): EncounterState {
  const last = state.past[state.past.length - 1];
  if (!last) return state;
  const { text, log, ...fight } = last;
  // Un nuovo combattimento ha un registro suo: annullandolo torna quello di prima.
  return {
    ...state,
    ...fight,
    // Note e visibilità non si annullano: chi le ha scritte dopo non deve perderle.
    entities: fight.entities.map((e) => {
      const now = byId(state, e.id);
      return now ? { ...e, notes: now.notes, hidden: now.hidden, number: now.number } : e;
    }),
    past: state.past.slice(0, -1),
    log: text === START_TEXT ? log : addLog(state.log, last.round, `Annullato: ${text}`),
  };
}
