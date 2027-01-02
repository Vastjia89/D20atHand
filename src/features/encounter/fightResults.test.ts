import { expect, it } from "vitest";
import type { RosterEntity } from "../roster/types";
import { rosterCombatant } from "./combatants";
import { applyResult, sheetResults } from "./fightResults";

const person = (id: string, type: RosterEntity["type"], rest: Partial<RosterEntity> = {}): RosterEntity => ({
  id, type, name: id, hpMax: 20, hpCurrent: 20, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, ...rest,
});

it("riporta sulla scheda ferite, temporanei, indebolimento ed esperienza", () => {
  const hero = person("Brina", "pc", { hpCurrent: 15, sheet: { xp: 100, exhaustion: 1, tempHp: 3, player: "Anna" } });
  const guard = person("Guardia", "npc");
  const wolf = person("Lupo", "mob");
  const fight = [rosterCombatant(hero), rosterCombatant(guard), rosterCombatant(guard), rosterCombatant(wolf)];
  expect(fight[0]).toMatchObject({ hpCurrent: 15, tempHp: 3, exhaustion: 1 });

  const results = sheetResults(fight, [hero, guard, wolf]);
  expect(results.map((r) => r.person.id)).toEqual(["Brina"]);
  results[0].fighter = { ...results[0].fighter, hpCurrent: 4, tempHp: undefined, exhaustion: 2 };
  expect(applyResult(results[0], { hp: true, xp: 50 })).toMatchObject({ hpCurrent: 4, sheet: { xp: 150, exhaustion: 2, tempHp: 0, player: "Anna" } });
  expect(applyResult(results[0], { hp: false, xp: 0 })).toBe(hero);
  expect(sheetResults([fight[1]], [guard])).toHaveLength(1);
});
