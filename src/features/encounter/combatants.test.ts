import { expect, it } from "vitest";
import type { RosterEntity } from "../roster/types";
import type { Monster } from "../../shared/srd/types";
import { addToCast, castCombatants, sourceKey, templateCast, type Sheets } from "./combatants";

const abilities = { str: 10, dex: 14, con: 10, int: 10, wis: 10, cha: 10 };
const king: RosterEntity = { id: "re", type: "npc", name: "Re Aldric III", abilities, hpMax: 9, ac: 15 };
const guard: Monster = {
  id: "guardia", name: "Guardia", type: "", ac: 16, hp: 11, hitDice: "", speed: "9 m", abilities, senses: "", languages: "", cr: 0.125, xp: 25,
};
const sheets: Sheets = { roster: [king], homebrew: [], monsters: [guard] };
const cast = addToCast([], [
  { name: "Re Aldric III", count: 1, source: { rosterId: "re" } },
  { name: "Guardia", count: 2, source: { srdId: "guardia" } },
]);

it("prende i valori dalle schede e usa un solo tiro per le creature identiche", () => {
  const [aldric, ...guards] = castCombatants(cast, sheets, []);
  expect(aldric).toMatchObject({ name: "Re Aldric III", hpMax: 9, ac: 15, isNpc: true, source: { rosterId: "re" } });
  expect(guards.map((g) => [g.hpMax, g.ac])).toEqual([[11, 16], [11, 16]]);
  expect(guards[0].initiative).toBe(guards[1].initiative);
  expect(guards[0].id).not.toBe(guards[1].id);
  const late = castCombatants([cast[1]], sheets, [{ ...guards[0], initiative: 42 }]);
  expect(late[0].initiative).toBe(42);
});

it("ignora chi non ha più una scheda", () => {
  expect(castCombatants(cast, { ...sheets, roster: [], monsters: [] }, [])).toEqual([]);
});

it("somma i mostri uguali ma non duplica un personaggio", () => {
  const template = { id: "t", name: "", difficulty: "", totalXp: 0, entities: ["guardia", "guardia", undefined].map((srdId) =>
    ({ id: "", name: "Guardia", srdId, cr: 0, xp: 0, ac: 0, hpMax: 0, initiativeBonus: 0 })) };
  const more = addToCast(cast, [...templateCast(template), { name: "Re", count: 1, source: { rosterId: "re" } }]);
  expect(more.map((m) => [sourceKey(m.source), m.count])).toEqual([["roster/re", 1], ["monsters/guardia", 4]]);
});
