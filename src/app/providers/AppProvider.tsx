import { useEffect, useMemo, useReducer } from "react";
import { appReducer, initialAppState } from "../state/app.reducer";
import { AppContext } from "./AppContext";
import type { AppState, AbilityScores, Speed, RosterEntity } from "../state/app.types";

const STORAGE_KEY = "d20-at-hand:appState";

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
  // leggiamo in modo safe eventuali campi vecchi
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

function ensureStateShape(s: AppState): AppState {
  return {
    ...initialAppState,
    ...s,
    settings: { ...initialAppState.settings, ...(s.settings ?? {}) },
    encounter: { ...initialAppState.encounter, ...(s.encounter ?? {}) },
    roster: {
      ...initialAppState.roster,
      ...(s.roster ?? {}),
      entities: (s.roster?.entities ?? []).map(migrateRosterEntity),
    },
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialAppState, (base) => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;

      const parsed = JSON.parse(raw) as AppState;
      return ensureStateShape(parsed);
    } catch {
      return base;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
