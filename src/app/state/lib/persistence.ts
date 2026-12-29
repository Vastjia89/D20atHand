import type { AppState } from "../app.types";
import { initialAppState } from "../initialState";
import type { AbilityScores, Speed } from "../../../shared/types/dnd";
import type { RosterEntity } from "../../../features/roster/types";

export const STORAGE_KEY = "d20-at-hand:appState";

function defaultAbilities(): AbilityScores {
  return { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function isSpeed(v: unknown): v is Speed {
  if (!isObject(v)) return false;
  const walk = v["walk"];
  return typeof walk === "number";
}

function isAbilityScores(v: unknown): v is AbilityScores {
  if (!isObject(v)) return false;
  const keys = ["str", "dex", "con", "int", "wis", "cha"] as const;
  return keys.every((k) => typeof v[k] === "number");
}

function migrateRosterEntity(e: RosterEntity): RosterEntity {
  const raw = e as unknown as Record<string, unknown>;
  const hpMax = typeof raw.hpMax === "number" ? raw.hpMax : 10;
  const speedRaw = raw.speed;
  const speed: Speed = isSpeed(speedRaw) ? speedRaw : { walk: 30 };
  const abilitiesRaw = raw.abilities;
  const abilities: AbilityScores = isAbilityScores(abilitiesRaw) ? abilitiesRaw : defaultAbilities();
  const ac = typeof raw.ac === "number" ? raw.ac : 13;
  const hpCurrentRaw = raw.hpCurrent;
  const hpCurrent = typeof hpCurrentRaw === "number" ? hpCurrentRaw : hpMax;

  return {
    ...e,
    hpMax,
    hpCurrent,
    ac,
    speed,
    abilities,
  };
}

export function ensureStateShape(s: Partial<AppState>): AppState {
  return {
    ...initialAppState,
    ...s,
    settings: { 
      ...initialAppState.settings, 
      ...(s.settings ?? {}) 
    },
    encounter: { 
      ...initialAppState.encounter, 
      ...(s.encounter ?? {}) 
    },
    roster: {
      ...initialAppState.roster,
      ...(s.roster ?? {}),
      entities: (s.roster?.entities ?? []).map(migrateRosterEntity),
    },
    dashboard: {
      ...initialAppState.dashboard,
      ...(s.dashboard ?? {})
    },
    ui: {
      ...initialAppState.ui,
      ...(s.ui ?? {})
    },
    favorites: {
      ...initialAppState.favorites,
      ...(s.favorites ?? {})
    }
  };
}

export function loadStoredState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialAppState;

    const parsed = JSON.parse(raw) as Partial<AppState>;
    return ensureStateShape(parsed);
  } catch {
    return initialAppState;
  }
}

export function saveStateToStorage(state: AppState) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
