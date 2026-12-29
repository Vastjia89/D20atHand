import { expect, it } from "vitest";
import {
  initialSessionState, MINUTE, nextScene, restoreSession, sceneSpent, sessionReducer, timerLeft, timeToEnd,
  type Scene, type SessionAction, type SessionPlan, type SessionState,
} from "./session.reducer";

const scene = (id: string, minutes: number): Scene => ({ id, title: id, kind: "Altro", minutes, notes: "", done: false, spent: 0 });
const plan: SessionPlan = { id: "p", name: "Serata", date: "", scenes: [scene("a", 10), scene("b", 20), scene("c", 30)] };
const run = (state: SessionState, ...actions: SessionAction[]) => actions.reduce(sessionReducer, state);
const started = run(initialSessionState, { type: "SESSION_PLAN_SAVE", payload: plan }, { type: "SESSION_GO", payload: { planId: "p", sceneId: "a", now: 0 } });
const spent = (state: SessionState) => state.plans[0].scenes.map((s) => s.spent / MINUTE);

it("conta il tempo di ogni scena, escluse le pause", () => {
  const state = run(started,
    { type: "SESSION_PAUSE", payload: { now: 4 * MINUTE } },
    { type: "SESSION_PAUSE", payload: { now: 10 * MINUTE } },
    { type: "SESSION_NEXT", payload: { now: 13 * MINUTE } });
  expect(spent(state)).toEqual([7, 0, 0]);
  expect(state.plans[0].scenes[0].done).toBe(true);
  expect(state.live).toEqual({ planId: "p", sceneId: "b", runningSince: 13 * MINUTE });
  expect(sceneSpent(state.plans[0].scenes[1], state.live, 15 * MINUTE)).toBe(2 * MINUTE);
  expect(timeToEnd(state.plans[0], state.live, 15 * MINUTE)).toBe(48 * MINUTE);
});

it("dopo l'ultima torna alle scene saltate, poi finisce", () => {
  const jumped = run(started, { type: "SESSION_GO", payload: { planId: "p", sceneId: "c", now: MINUTE } });
  expect(nextScene(jumped.plans[0], "c")?.id).toBe("a");
  const end = run(jumped, ...[2, 3, 4].map((m): SessionAction => ({ type: "SESSION_NEXT", payload: { now: m * MINUTE } })));
  expect(end.live).toBeNull();
  expect(spent(end)).toEqual([2, 1, 1]);
});

it("annota gli avvenimenti nella loro scena e li conserva", () => {
  const add = (id: string, sceneId: string): SessionAction =>
    ({ type: "SESSION_EVENT_ADD", payload: { planId: "p", sceneId, event: { id, at: 0, text: id, important: false } } });
  const state = run(started, add("1", "a"), add("2", "a"), { type: "SESSION_NEXT", payload: { now: MINUTE } }, add("3", "b"), { type: "SESSION_STOP", payload: { now: MINUTE } });
  expect(state.plans[0].scenes.map((s) => s.events?.map((e) => e.id))).toEqual([["1", "2"], ["3"], undefined]);
});

it("terminare conserva i tempi, eliminare la scena in corso ferma la sessione", () => {
  const stopped = run(started, { type: "SESSION_STOP", payload: { now: 5 * MINUTE } });
  expect([stopped.live, spent(stopped)]).toEqual([null, [5, 0, 0]]);
  const removed = run(started, { type: "SESSION_PLAN_SAVE", payload: { ...plan, scenes: plan.scenes.slice(1) } });
  expect(removed.live).toBeNull();
});

it("il timer si ferma, riparte e ricomincia da capo se è scaduto", () => {
  const toggle = (now: number): SessionAction => ({ type: "SESSION_TIMER_TOGGLE", payload: { id: "t", now } });
  const timer = { id: "t", name: "Turno", duration: MINUTE, left: MINUTE, endsAt: null };
  let state = run(initialSessionState, { type: "SESSION_TIMER_ADD", payload: timer }, toggle(1000), toggle(21_000));
  expect(timerLeft(state.timers[0], 99_000)).toBe(40_000);
  state = run(state, toggle(100_000));
  expect([timerLeft(state.timers[0], 110_000), timerLeft(state.timers[0], 200_000)]).toEqual([30_000, 0]);
  expect(timerLeft(run(state, toggle(200_000)).timers[0], 200_000)).toBe(MINUTE);
});

it("una sessione dimenticata accesa torna in pausa", () => {
  expect(restoreSession(started, 60 * MINUTE).live?.runningSince).toBe(0);
  expect(restoreSession(started, 600 * MINUTE).live?.runningSince).toBeNull();
  expect(restoreSession(null, 0)).toEqual(initialSessionState);
});
