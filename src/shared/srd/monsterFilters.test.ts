import { expect, it } from "vitest";
import { loadSrd } from "./srd";
import { hasAlignment, matchesMonster, monsterSize, monsterType, SIZES, type MonsterFilterValues } from "./monsterFilters";

const monsters = await loadSrd("monsters");
const find = (filters: MonsterFilterValues) => monsters.filter((m) => matchesMonster(m, filters)).map((m) => m.id);

it("riconosce tipo e taglia di ogni mostro", () => {
  expect(new Set(monsters.map(monsterType)).size).toBe(15);
  expect(monsters.every((m) => SIZES.includes(monsterSize(m)))).toBe(true);
  const swarm = { type: "Sciame Medio di bestie Minuscole, senza allineamento" };
  expect([monsterType(swarm), monsterSize(swarm)]).toEqual(["Sciame", "Media"]);
});

it("combina i filtri", () => {
  expect(find({})).toHaveLength(317);
  expect(find({ tipo: "Drago", taglia: "Mastodontica" })).toHaveLength(10 + monsters.filter((m) => m.id === "testuggine-dragona").length);
  expect(find({ gsmin: "0.25", gsmax: "0.25" })).toHaveLength(32);
  expect(find({ gsmin: "0", gsmax: "0" })).toHaveLength(29);
  expect(find({ capacita: "leggendario" })).toHaveLength(30);
  expect(find({ capacita: "incantatore" })).toEqual(expect.arrayContaining(["lich", "mago", "couatl"]));
  expect(find({ capacita: "incantatore" })).not.toContain("goblin");
  expect(find({ movimento: "nuotare" })).toContain("coccodrillo");
  expect(find({ movimento: "volare" })).not.toContain("coccodrillo");
});

it("legge gli allineamenti, anche quelli aperti", () => {
  const is = (text: string, alignment: string) => hasAlignment({ type: `Umanoide Medio, ${text}` }, alignment);
  expect([is("caotica malvagia", "Malvagio"), is("caotica malvagia", "Caotico"), is("caotica malvagia", "Neutrale")]).toEqual([true, true, false]);
  expect([is("neutrale", "Neutrale"), is("neutrale malvagio", "Neutrale")]).toEqual([true, false]);
  expect([is("senza allineamento", "Senza allineamento"), is("senza allineamento", "Buono")]).toEqual([true, false]);
  expect([is("qualsiasi allineamento", "Buono"), is("qualsiasi allineamento non buono", "Buono")]).toEqual([true, false]);
  expect([is("qualsiasi allineamento caotico", "Caotico"), is("qualsiasi allineamento caotico", "Legale")]).toEqual([true, false]);
  expect([is("neutrale buono o neutrale malvagio", "Buono"), is("neutrale buono o neutrale malvagio", "Malvagio")]).toEqual([true, true]);
});
