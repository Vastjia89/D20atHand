import { expect, it } from "vitest";
import { loadSrd } from "../../shared/srd/srd";
import { isNpcSheet, valuesFromSheet } from "./baseSheet";

it("riconosce le schede ufficiali per PNG e ne copia i valori", async () => {
  const monsters = await loadSrd("monsters");
  const names = monsters.filter(isNpcSheet).map((m) => m.name);
  expect(names).toEqual(expect.arrayContaining(["Nobile", "Guardia", "Popolano", "Gladiatore"]));
  expect(names).not.toContain("Goblin");
  const noble = monsters.find((m) => m.name === "Nobile")!;
  expect(valuesFromSheet(noble)).toMatchObject({ baseSrdId: noble.id, hpMax: 9, ac: 15, initiativeBonus: 1, speed: { walk: 30 } });
});
