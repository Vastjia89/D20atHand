import type { CastMember } from "../encounter/combatants";

/** Scaletta della serata, sessione in corso e timer del Master. I tempi salvati sono in millisecondi. */
export const SCENE_KINDS = ["Esplorazione", "Interazione sociale", "Combattimento", "Pausa", "Altro"];

/** Qualcosa che è successo al tavolo; `at` è l'ora in cui è stato annotato. */
export type SceneEvent = { id: string; at: number; text: string; important: boolean;
  /** Giorno della storia e persone coinvolte. Senza `who` valgono i nomi scritti nel testo. */
  day?: number; who?: string[] };

export type Scene = {
  id: string;
  title: string;
  kind: string;
  /** Durata prevista; 0 = senza limite. */
  minutes: number;
  notes: string;
  done: boolean;
  spent: number;
  /** Assente nelle scalette più vecchie. */
  events?: SceneEvent[];
  /** PNG e mostri scelti per la scena. */
  cast?: CastMember[];
};

export type SessionPlan = {
  id: string;
  name: string;
  date: string;
  scenes: Scene[];
  /** "Il segreto dietro la storia": solo per il Master, da non condividere mai con i giocatori. */
  secret?: string;
  /** Assente se la scaletta non è di una campagna precisa. */
  campaignId?: string;
};

/** `runningSince` è null quando la sessione è in pausa. */
export type LiveSession = { planId: string; sceneId: string; runningSince: number | null };

/** Conto alla rovescia: `endsAt` è null quando è fermo, e allora vale `left`. */
export type SessionTimer = { id: string; name: string; duration: number; left: number; endsAt: number | null };

export type SessionState = { plans: SessionPlan[]; live: LiveSession | null; timers: SessionTimer[] };

export const initialSessionState: SessionState = { plans: [], live: null, timers: [] };

export type SessionAction =
  | { type: "SESSION_PLAN_SAVE"; payload: SessionPlan }
  | { type: "SESSION_PLAN_REMOVE"; payload: { id: string } }
  | { type: "SESSION_GO"; payload: { planId: string; sceneId: string; now: number } }
  | { type: "SESSION_NEXT"; payload: { now: number } }
  | { type: "SESSION_PAUSE"; payload: { now: number } }
  | { type: "SESSION_STOP"; payload: { now: number } }
  | { type: "SESSION_EVENT_ADD"; payload: { planId: string; sceneId: string; event: SceneEvent } }
  | { type: "SESSION_EVENT_EDIT"; payload: { planId: string; eventId: string; changes: Pick<SceneEvent, "day" | "who"> } }
  | { type: "SESSION_EVENTS_DAY"; payload: { planId: string; day: number } }
  | { type: "SESSION_TIMER_ADD"; payload: SessionTimer }
  | { type: "SESSION_TIMER_TOGGLE"; payload: { id: string; now: number } }
  | { type: "SESSION_TIMER_RESET"; payload: { id: string } }
  | { type: "SESSION_TIMER_REMOVE"; payload: { id: string } }
  | { type: "CAMPAIGNS_REMOVE"; payload: { id: string } };

const mapScene = (state: SessionState, planId: string, sceneId: string, change: (s: Scene) => Scene): SessionPlan[] =>
  state.plans.map((p) => p.id !== planId ? p : { ...p, scenes: p.scenes.map((s) => (s.id === sceneId ? change(s) : s)) });

const mapEvents = (state: SessionState, planId: string, change: (e: SceneEvent) => SceneEvent): SessionPlan[] =>
  state.plans.map((p) => p.id !== planId ? p : { ...p, scenes: p.scenes.map((s) => (s.events ? { ...s, events: s.events.map(change) } : s)) });

/** Aggiunge alla scena in corso il tempo passato dall'ultimo avvio e la mette in pausa. */
function settle(state: SessionState, now: number, done = false): SessionState {
  const { live } = state;
  if (!live) return state;
  const elapsed = live.runningSince === null ? 0 : Math.max(0, now - live.runningSince);
  return {
    ...state,
    plans: mapScene(state, live.planId, live.sceneId, (s) => ({ ...s, spent: s.spent + elapsed, done: done || s.done })),
    live: { ...live, runningSince: null },
  };
}

/** La prossima scena da fare: prima quelle dopo la corrente, poi le eventuali saltate. */
export function nextScene(plan: SessionPlan, sceneId: string): Scene | null {
  const index = plan.scenes.findIndex((s) => s.id === sceneId);
  const ordered = [...plan.scenes.slice(index + 1), ...plan.scenes.slice(0, Math.max(0, index))];
  return ordered.find((s) => !s.done) ?? null;
}

export function sessionReducer(state: SessionState = initialSessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "SESSION_PLAN_SAVE": {
      const plan = action.payload;
      const exists = state.plans.some((p) => p.id === plan.id);
      const plans = exists ? state.plans.map((p) => (p.id === plan.id ? plan : p)) : [plan, ...state.plans];
      // Se si elimina la scena in corso, la sessione non ha più dove stare.
      const lost = state.live?.planId === plan.id && !plan.scenes.some((s) => s.id === state.live?.sceneId);
      return { ...state, plans, live: lost ? null : state.live };
    }
    case "SESSION_PLAN_REMOVE": {
      const { id } = action.payload;
      return { ...state, plans: state.plans.filter((p) => p.id !== id), live: state.live?.planId === id ? null : state.live };
    }
    case "CAMPAIGNS_REMOVE":
      // Eliminando una campagna le sue scalette restano, senza campagna
      return { ...state, plans: state.plans.map((p) => (p.campaignId === action.payload.id ? { ...p, campaignId: undefined } : p)) };
    case "SESSION_GO": {
      const { planId, sceneId, now } = action.payload;
      if (!state.plans.find((p) => p.id === planId)?.scenes.some((s) => s.id === sceneId)) return state;
      const settled = settle(state, now);
      return {
        ...settled,
        plans: mapScene(settled, planId, sceneId, (s) => ({ ...s, done: false })),
        live: { planId, sceneId, runningSince: now },
      };
    }
    case "SESSION_NEXT": {
      const { live } = state;
      if (!live) return state;
      const settled = settle(state, action.payload.now, true);
      const plan = settled.plans.find((p) => p.id === live.planId);
      const next = plan && nextScene(plan, live.sceneId);
      return { ...settled, live: next ? { ...live, sceneId: next.id, runningSince: action.payload.now } : null };
    }
    case "SESSION_PAUSE": {
      if (!state.live) return state;
      return state.live.runningSince === null
        ? { ...state, live: { ...state.live, runningSince: action.payload.now } }
        : settle(state, action.payload.now);
    }
    case "SESSION_STOP":
      return { ...settle(state, action.payload.now), live: null };
    case "SESSION_EVENT_ADD": {
      const { planId, sceneId, event } = action.payload;
      return { ...state, plans: mapScene(state, planId, sceneId, (s) => ({ ...s, events: [...(s.events ?? []), event] })) };
    }
    case "SESSION_EVENT_EDIT": {
      const { planId, eventId, changes } = action.payload;
      return { ...state, plans: mapEvents(state, planId, (e) => (e.id === eventId ? { ...e, ...changes } : e)) };
    }
    case "SESSION_EVENTS_DAY":
      // Solo agli avvenimenti che non hanno ancora un giorno
      return { ...state, plans: mapEvents(state, action.payload.planId, (e) => ({ ...e, day: e.day ?? action.payload.day })) };
    case "SESSION_TIMER_ADD":
      return { ...state, timers: [...state.timers, action.payload] };
    case "SESSION_TIMER_TOGGLE": {
      const { id, now } = action.payload;
      return {
        ...state,
        timers: state.timers.map((t) => {
          if (t.id !== id) return t;
          if (t.endsAt !== null && t.endsAt > now) return { ...t, left: t.endsAt - now, endsAt: null };
          // Fermo o scaduto: riparte, da capo se era finito
          return { ...t, endsAt: now + (t.endsAt === null && t.left > 0 ? t.left : t.duration) };
        }),
      };
    }
    case "SESSION_TIMER_RESET":
      return { ...state, timers: state.timers.map((t) => (t.id === action.payload.id ? { ...t, left: t.duration, endsAt: null } : t)) };
    case "SESSION_TIMER_REMOVE":
      return { ...state, timers: state.timers.filter((t) => t.id !== action.payload.id) };
    default:
      return state;
  }
}

const FORGOTTEN_AFTER = 8 * 60 * 60 * 1000;

/** Una sessione lasciata accesa da molte ore torna in pausa, senza contare tutto quel tempo. */
export function restoreSession(saved: Partial<SessionState> | null, now: number): SessionState {
  const state = { ...initialSessionState, ...saved };
  const since = state.live?.runningSince ?? null;
  if (state.live && since !== null && now - since > FORGOTTEN_AFTER) return { ...state, live: { ...state.live, runningSince: null } };
  return state;
}

export const timerLeft = (t: SessionTimer, now: number) => (t.endsAt === null ? t.left : Math.max(0, t.endsAt - now));

/** Tempo già passato in una scena, compreso quello in corso. */
export function sceneSpent(scene: Scene, live: LiveSession | null, now: number): number {
  const running = live?.sceneId === scene.id && live.runningSince !== null ? Math.max(0, now - live.runningSince) : 0;
  return scene.spent + running;
}

export const MINUTE = 60_000;

/** Quanto manca alla fine secondo la scaletta. Una scena in ritardo non toglie tempo alle altre. */
export function timeToEnd(plan: SessionPlan, live: LiveSession | null, now: number): number {
  return plan.scenes
    .filter((s) => !s.done)
    .reduce((sum, s) => sum + Math.max(0, s.minutes * MINUTE - sceneSpent(s, live, now)), 0);
}
