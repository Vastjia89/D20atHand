import { expect, it } from "vitest";
import { encounterReducer, initialEncounterState } from "./state/encounter.reducer";
import type { EncounterAction } from "./state/encounter.actions";
import type { EncounterEntity, EncounterState } from "./types";

const entity = (id: string, initiative: number): EncounterEntity => ({
  id, name: id, type: "monster", initiative, hpCurrent: 10, hpMax: 10, conditions: [],
});
const play = (state: EncounterState, ...actions: EncounterAction[]) => actions.reduce(encounterReducer, state);
const fight = () => play(initialEncounterState, { type: "ENCOUNTER_START", payload: [entity("drago", 20), entity("goblin", 5)] });
const last = (state: EncounterState) => state.log[state.log.length - 1].text;

it("annulla un danno e lo scrive nel registro", () => {
  const hurt = play(fight(), { type: "ENCOUNTER_DAMAGE", payload: { id: "goblin", amount: 12, source: "Morso di drago" } });
  expect(last(hurt)).toBe("goblin subisce 12 danni (Morso di drago): 0 PF. Sconfitto");
  const back = play(hurt, { type: "ENCOUNTER_UNDO" });
  expect(back.entities[1].hpCurrent).toBe(10);
  expect(last(back)).toContain("Annullato: goblin subisce 12 danni");
});

it("annulla anche turno e round", () => {
  const next = play(fight(), { type: "ENCOUNTER_NEXT_TURN" }, { type: "ENCOUNTER_NEXT_TURN" });
  expect(next.round).toBe(2);
  expect(play(next, { type: "ENCOUNTER_UNDO" })).toMatchObject({ round: 1, activeIndex: 1 });
});

it("annullare non cancella le note scritte dopo", () => {
  const state = play(
    fight(),
    { type: "ENCOUNTER_DAMAGE", payload: { id: "goblin", amount: 3 } },
    { type: "ENCOUNTER_UPDATE_ENTITY", payload: { id: "goblin", patch: { notes: "fugge" } } },
    { type: "ENCOUNTER_UNDO" }
  );
  expect(state.entities[1]).toMatchObject({ hpCurrent: 10, notes: "fugge" });
});

it("si può tornare al combattimento azzerato o sostituito", () => {
  const hurt = play(fight(), { type: "ENCOUNTER_DAMAGE", payload: { id: "goblin", amount: 3 } });
  expect(play(hurt, { type: "ENCOUNTER_RESET" }, { type: "ENCOUNTER_UNDO" }).entities).toHaveLength(2);
  const replaced = play(hurt, { type: "ENCOUNTER_START", payload: [entity("lupo", 1)] });
  expect(replaced.log).toHaveLength(1);
  const back = play(replaced, { type: "ENCOUNTER_UNDO" });
  expect(back.entities.map((e) => e.id)).toEqual(["drago", "goblin"]);
  expect(back.log).toEqual(hurt.log);
});

it("senza nulla da annullare non cambia niente", () => {
  expect(play(initialEncounterState, { type: "ENCOUNTER_UNDO" })).toBe(initialEncounterState);
});

it("le azioni leggendarie tornano all'inizio del proprio turno", () => {
  const spent = play(
    fight(),
    { type: "ENCOUNTER_NEXT_TURN" },
    { type: "ENCOUNTER_USE_ABILITY", payload: { id: "drago", patch: { legendaryUsed: 2 }, text: "drago usa Attacco d'ala" } }
  );
  expect(spent.entities[0].legendaryUsed).toBe(2);
  expect(play(spent, { type: "ENCOUNTER_NEXT_TURN" }).entities[0].legendaryUsed).toBe(0);
});

it("chi si nasconde riceve un numero nuovo quando torna visibile", () => {
  const start = fight();
  expect(start.entities.map((e) => e.number)).toEqual([1, 2]);
  const hidden = play(start, { type: "ENCOUNTER_SET_HIDDEN", payload: { id: "drago", hidden: true } });
  expect(hidden.entities[0].number).toBeUndefined();
  const shown = play(hidden, { type: "ENCOUNTER_SET_HIDDEN", payload: { id: "drago", hidden: false } });
  expect(shown.entities[0].number).toBe(3);
});
