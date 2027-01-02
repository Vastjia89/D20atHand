import { expect, it } from "vitest";
import type { RosterEntity } from "../roster/types";
import { formatCoins, giveCoins, giveItem, splitCoins, stackItem, type Loot } from "./loot";

const hero: RosterEntity = { id: "a", type: "pc", name: "Brina", hpMax: 1, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, sheet: { coins: { mo: 5 } } };
const potion = { id: "p", name: "Pozione di guarigione", quantity: 3, srd: { file: "magic-items" as const, id: "pozione-di-guarigione" } };

it("divide le monete senza crearne né perderne", () => {
  const { each, left } = splitCoins({ mo: 100, ma: 2 }, 3);
  expect([each.mo, left.mo, each.ma, left.ma]).toEqual([33, 1, 0, 2]);
  expect(giveCoins(hero, each).sheet?.coins).toEqual({ mo: 38 });
  expect(splitCoins({ mo: 7 }, 0).left.mo).toBe(7);
  expect(formatCoins({ mr: 3, mo: 10 })).toBe("10 mo, 3 mr");
});

it("sposta gli oggetti nello zaino e unisce quelli uguali", () => {
  let loot: Loot = { coins: {}, items: [potion] };
  let person = hero;
  ({ loot, person } = giveItem(loot, person, "p", 1, "n1"));
  expect([loot.items[0].quantity, person.sheet?.items?.[0]]).toMatchObject([2, { id: "n1", quantity: 1 }]);
  ({ loot, person } = giveItem(loot, person, "p", 99, "n2"));
  expect(loot.items).toEqual([]);
  expect(person.sheet?.items).toMatchObject([{ id: "n1", quantity: 3 }]);
  // Una spada +1 non si confonde con una +2
  const sword = { name: "Arma", quantity: 1, srd: { file: "magic-items" as const, id: "arma-1-2-o-3" }, bonus: 1 };
  expect(stackItem([{ ...sword, id: "s" }], { ...sword, bonus: 2 }, "t")).toHaveLength(2);
});
