import { expect, it } from "vitest";
import { loadSrd, SRD_CLASSES } from "./srd";
import { canAttune, canUseEquipment, matchClass, magicItemKind, maxSpellLevel, RARITIES, raritiesOf } from "./classes";

it("livello massimo degli incantesimi come nelle tabelle delle classi", () => {
  expect([1, 2, 3, 5, 9, 17, 20].map((l) => maxSpellLevel("Mago", l))).toEqual([1, 1, 2, 3, 5, 9, 9]);
  expect([1, 10, 11, 13, 15, 17].map((l) => maxSpellLevel("Warlock", l))).toEqual([1, 5, 6, 7, 8, 9]);
  expect([1, 2, 4, 5, 9, 13, 17, 20].map((l) => maxSpellLevel("Paladino", l))).toEqual([-1, 1, 1, 2, 3, 4, 5, 5]);
  expect(maxSpellLevel("Guerriero", 20)).toBe(-1);
});

it("riconosce la classe scritta dall'utente", () => {
  expect([matchClass("mago"), matchClass(" Mago "), matchClass("Artefice"), matchClass(undefined)]).toEqual(["Mago", "Mago", null, null]);
});

it("le competenze seguono lo SRD", async () => {
  const equipment = await loadSrd("equipment");
  const usable = (className: string) => equipment.filter((e) => /^(Arm|Scud)/.test(e.category) && canUseEquipment(className, e)).map((e) => e.id);
  expect(usable("Mago")).toEqual(["balestra-leggera", "bastone-ferrato", "dardo", "fionda", "pugnale"]);
  expect(usable("Druido")).toHaveLength(10 + 3 + 5 + 1); // armi elencate, armature leggere e medie, scudo
  expect(usable("Ladro")).toContain("stocco");
  expect(usable("Ladro")).not.toContain("spadone");
  expect(usable("Guerriero")).toHaveLength(equipment.filter((e) => /^(Arm|Scud)/.test(e.category)).length);
  const rope = equipment.find((e) => e.category === "Equipaggiamento d'avventura");
  expect(rope && canUseEquipment("Mago", rope)).toBe(true);
});

it("gli oggetti riservati si vedono solo per le classi giuste", async () => {
  const items = await loadSrd("magic-items");
  const who = (id: string) => {
    const item = items.find((i) => i.id === id);
    return item ? SRD_CLASSES.filter((c) => canAttune(c, item)) : [];
  };
  expect(who("sacro-vendicatore")).toEqual(["Paladino"]);
  expect(who("bastone-dei-magi")).toEqual(["Mago", "Stregone", "Warlock"]);
  expect(who("collana-di-grani-di-preghiera")).toEqual(["Chierico", "Druido", "Paladino"]);
  expect(who("bacchetta-dei-fulmini")).toEqual(["Bardo", "Chierico", "Druido", "Mago", "Paladino", "Ranger", "Stregone", "Warlock"]);
  expect(who("talismano-del-bene-puro")).toEqual(SRD_CLASSES);
});

it("ogni oggetto magico ha una rarità e un tipo riconosciuti", async () => {
  const items = await loadSrd("magic-items");
  for (const item of items) {
    expect(raritiesOf(item).length, item.id).toBeGreaterThan(0);
    expect(raritiesOf(item).every((r) => RARITIES.includes(r)), item.id).toBe(true);
  }
  expect(new Set(items.map(magicItemKind)).size).toBe(9);
  expect(raritiesOf({ type: "Bacchetta, non comune (+1), rara (+2) o molto rara (+3)" })).toEqual(["Non comune", "Raro", "Molto raro"]);
  expect(raritiesOf({ type: "Pozione, rarità variabile" })).toEqual(["Rarità variabile"]);
});
