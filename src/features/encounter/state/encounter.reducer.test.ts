import { describe, expect, it } from "vitest";
import { encounterReducer, initialEncounterState } from "./encounter.reducer";
import type { EncounterEntity } from "../types";

const entity = (id: string, initiative: number): EncounterEntity => ({
  id, name: id, type: "monster", initiative, hpCurrent: 10, hpMax: 10, conditions: [],
});
const start = (...entities: EncounterEntity[]) =>
  encounterReducer(initialEncounterState, { type: "ENCOUNTER_START", payload: entities });

it("inizia con i combattenti ordinati per iniziativa", () => {
  const old = { ...start(entity("vecchio", 1)), round: 5 };
  const state = encounterReducer(old, { type: "ENCOUNTER_START", payload: [entity("a", 3), entity("b", 18)] });
  expect(state.entities.map((e) => e.id)).toEqual(["b", "a"]);
  expect(state).toMatchObject({ activeIndex: 0, round: 1, isCombatActive: true });
});

it("aumenta il round quando tutti hanno agito", () => {
  let state = start(entity("a", 2), entity("b", 1));
  state = encounterReducer(state, { type: "ENCOUNTER_NEXT_TURN" });
  expect(state).toMatchObject({ activeIndex: 1, round: 1 });
  state = encounterReducer(state, { type: "ENCOUNTER_NEXT_TURN" });
  expect(state).toMatchObject({ activeIndex: 0, round: 2 });
});

it("salta i mostri sconfitti", () => {
  let state = start(entity("a", 3), entity("b", 2), entity("c", 1));
  state = encounterReducer(state, { type: "ENCOUNTER_DAMAGE", payload: { id: "b", amount: 99 } });
  state = encounterReducer(state, { type: "ENCOUNTER_NEXT_TURN" });
  expect(state).toMatchObject({ activeIndex: 2, round: 1 });
});

it("aggiunge e toglie una condizione", () => {
  const toggle = { type: "ENCOUNTER_TOGGLE_CONDITION", payload: { id: "a", condition: "Avvelenato" } } as const;
  const on = encounterReducer(start(entity("a", 1)), toggle);
  expect(on.entities[0].conditions).toEqual(["Avvelenato"]);
  expect(encounterReducer(on, toggle).entities[0].conditions).toEqual([]);
});

describe("il turno resta a chi sta agendo", () => {
  // Turno di "b", secondo di tre.
  const fight = () =>
    encounterReducer(start(entity("a", 15), entity("b", 10), entity("c", 5)), { type: "ENCOUNTER_NEXT_TURN" });
  const activeId = (state: typeof initialEncounterState) => state.entities[state.activeIndex]?.id;

  it("se arriva un combattente più veloce", () => {
    let state = encounterReducer(fight(), { type: "ENCOUNTER_ADD", payload: entity("nuovo", 20) });
    expect(activeId(state)).toBe("b");
    state = encounterReducer(state, { type: "ENCOUNTER_SORT_BY_INITIATIVE" });
    expect(state.entities.map((e) => e.id)).toEqual(["nuovo", "a", "b", "c"]);
    expect(activeId(state)).toBe("b");
  });

  it("se cambia l'ordine", () => {
    const state = fight();
    const reversed = [...state.entities].reverse();
    expect(activeId(encounterReducer(state, { type: "ENCOUNTER_REORDER", payload: reversed }))).toBe("b");
  });

  it("se esce un altro combattente", () => {
    expect(activeId(encounterReducer(fight(), { type: "ENCOUNTER_REMOVE", payload: { id: "a" } }))).toBe("b");
  });

  it("se esce chi agisce, tocca al successivo", () => {
    let state = encounterReducer(fight(), { type: "ENCOUNTER_REMOVE", payload: { id: "b" } });
    expect(activeId(state)).toBe("c");
    expect(state.round).toBe(1);
    state = encounterReducer(state, { type: "ENCOUNTER_REMOVE", payload: { id: "c" } });
    expect(activeId(state)).toBe("a");
    expect(state.round).toBe(2);
  });
});

it("prima del combattimento inizia chi ha l'iniziativa più alta", () => {
  let state = encounterReducer(initialEncounterState, { type: "ENCOUNTER_ADD", payload: entity("lento", 3) });
  state = encounterReducer(state, { type: "ENCOUNTER_ADD", payload: entity("veloce", 18) });
  state = encounterReducer(state, { type: "ENCOUNTER_SORT_BY_INITIATIVE" });
  expect(state.entities[state.activeIndex].id).toBe("veloce");
});
