import { expect, it } from "vitest";
import { initialAppState } from "./initialState";
import { rootReducer } from "./rootReducer";

it("ripristina i dati salvati", () => {
  const state = rootReducer(initialAppState, {
    type: "UPDATE_FROM_BACKEND",
    payload: {
      settings: { language: "en" },
      favorites: { indices: ["spells/aid"] },
      encounter: { round: 4 },
      dashboard: { sessionNotes: "nota", recentItems: [{ index: "aid", name: "Aid", type: "spell", at: 1 }] },
    },
  });
  expect(state.settings).toEqual({ ...initialAppState.settings, language: "en" });
  expect(state.favorites.indices).toEqual(["spells/aid"]);
  expect(state.encounter).toEqual({ ...initialAppState.encounter, round: 4 });
  expect(state.dashboard).toMatchObject({ sessionNotes: "nota", recentItems: [{ index: "aid" }] });
});

it("senza dati salvati mantiene lo stato iniziale", () => {
  expect(rootReducer(initialAppState, { type: "UPDATE_FROM_BACKEND", payload: {} })).toEqual(initialAppState);
});
