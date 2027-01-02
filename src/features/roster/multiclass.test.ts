import { expect, it } from "vitest";
import { missingForMulticlass } from "../../shared/srd/classes";
import { loadSrd } from "../../shared/srd/srd";
import { MAGIC_EFFECTS, abilityScore, baseOptions, itemLabel, wornGear } from "./magic";
import * as rules from "./rules";
import type { CharacterSheet, RosterEntity, SheetItem } from "./types";

const [classes, equipment, magicItems] = await Promise.all([loadSrd("classes"), loadSrd("equipment"), loadSrd("magic-items")]);
const hero = (className: string, level: number, sheet: CharacterSheet = {}, abilities = {}): RosterEntity => ({
  id: "x", type: "pc", name: "Prova", className, level, hpMax: 40, hpCurrent: 40, initiativeBonus: 2, ac: 12,
  abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 14, cha: 13, ...abilities }, sheet,
});
const of = (e: RosterEntity) => rules.entriesOf(e, classes);
const magic = (id: string, patch: Partial<SheetItem> = {}): SheetItem => ({ id, name: magicItems.find((m) => m.id === id)!.name, quantity: 1, equipped: true, attuned: true, srd: { file: "magic-items", id }, ...patch });

it("esempio dell'SRD: ranger 4 / mago 3", () => {
  const e = hero("Ranger", 7, { multiclass: [{ className: "Mago", level: 3 }] });
  expect(rules.classLabel(e)).toBe("Ranger 4 / Mago 3");
  expect(rules.slotsOf(of(e)).filter(Boolean)).toEqual([4, 3, 2]);
  expect(rules.preparedLimit(e, of(e)[1])).toBe(6);
  expect(rules.hitDicePools(e, of(e))).toEqual([{ die: 10, max: 4, spent: 0 }, { die: 6, max: 3, spent: 0 }]);
  expect(rules.proficiencyOf(e)).toBe(3);
});

it("la tabella degli slot multiclasse è quella di un incantatore pieno", () => {
  const wizard = classes.find((c) => c.name === "Mago")!;
  for (let n = 2; n <= 20; n++) {
    const e = hero("Mago", n, { multiclass: [{ className: "Chierico", level: 1 }] });
    expect(rules.slotsOf(of(e)), `${n}`).toEqual(wizard.levels[n - 1].slots);
  }
  // Un solo incantatore usa la propria tabella; il paladino di 1° non ha ancora incantesimi
  const e = hero("Mago", 4, { multiclass: [{ className: "Paladino", level: 1 }] });
  expect(rules.slotsOf(of(e)).filter(Boolean)).toEqual([4, 2]);
});

it("dadi vita di tipi diversi, privilegi condivisi e patto", () => {
  let e = hero("Chierico", 10, { multiclass: [{ className: "Paladino", level: 4 }] });
  // SRD: chierico 6 / paladino 4 usa Incanalare Divinità due volte
  expect(rules.classResources(e, of(e)).filter((r) => r.name === "Incanalare Divinità").map((r) => r.max)).toEqual([2]);
  e = rules.shortRest(e, of(e), { 8: 5, 10: 4 }, 0);
  expect(rules.hitDicePools(e, of(e)).map((p) => p.spent)).toEqual([5, 4]);
  expect(rules.hitDicePools(rules.longRest(e, true, of(e)), of(e)).map((p) => p.spent)).toEqual([4, 0]);
  const mixed = hero("Warlock", 4, { multiclass: [{ className: "Mago", level: 1 }] });
  expect(rules.castOptions(mixed, of(mixed), 1)).toEqual([{ level: 1, isPact: false }, { level: 2, isPact: true }]);
});

it("salire in un'altra classe", () => {
  expect(missingForMulticlass("Guerriero", hero("", 1).abilities)).toBe("");
  expect(missingForMulticlass("Paladino", hero("", 1).abilities)).toBe("FOR 13");
  let e = hero("Mago", 3);
  e = rules.levelUp(e, rules.levelUpHp(e, 6, {}, "Guerriero"), {}, "Guerriero");
  expect(e).toMatchObject({ level: 4, hpMax: 48, sheet: { multiclass: [{ className: "Guerriero", level: 1 }] } });
  expect(rules.levelUp(e, 1).sheet?.multiclass?.[0].level).toBe(1);
  expect(rules.classLabel(rules.levelUp(e, 1, {}, "Guerriero"))).toBe("Mago 3 / Guerriero 2");
  // Competenze ridotte: il guerriero come seconda classe dà le armi da guerra
  const sword = equipment.find((g) => g.id === "spada-lunga")!;
  expect([rules.weaponAttack(hero("Mago", 3), sword)?.isProficient, rules.weaponAttack(e, sword)?.isProficient]).toEqual([false, true]);
  // Punti ferita fissi: il massimo del dado vale solo al 1° livello del personaggio
  expect(rules.suggestedHp(e, of(e))).toBe(6 + 2 + 2 * (4 + 2) + (6 + 2));
  // Difesa Senza Armatura non si ottiene due volte
  const both = hero("Monaco", 2, { multiclass: [{ className: "Barbaro", level: 1 }] }, { con: 18 });
  expect(rules.armorClass(both, [])).toBe(14);
});

it("ogni effetto magico corrisponde al compendio", () => {
  for (const [id, effect] of Object.entries(MAGIC_EFFECTS)) {
    const item = magicItems.find((m) => m.id === id);
    expect(item, id).toBeDefined();
    expect(!!effect.attune, id).toBe(item!.type.includes("sintonia"));
    if (effect.bases) expect(baseOptions(magic(id), equipment).length, id).toBe(Array.isArray(effect.bases) ? effect.bases.length : baseOptions(magic(id), equipment).length);
    const text = JSON.stringify(item!.desc);
    if (typeof effect.own === "number") expect(text, id).toContain(`+${effect.own}`);
    for (const variant of Object.keys(effect.variants ?? {})) expect(text, id).toContain(variant);
  }
  // Armi e armature magiche: nessuna dimenticata, a parte le munizioni che non si impugnano
  const missing = magicItems.filter((m) => /^(Arma|Armatura) /.test(m.type) && !MAGIC_EFFECTS[m.id]).map((m) => m.id);
  expect(missing.sort()).toEqual(["freccia-assassina", "munizione-1-2-o-3"]);
});

it("i bonus entrano da soli e spariscono togliendo l'oggetto", () => {
  const before = hero("Mago", 4, { items: [] });
  const put = (e: RosterEntity, items: SheetItem[]) => rules.changeGear(e, { ...e, sheet: { ...e.sheet, items } }, equipment);
  const worn = put(before, [magic("anello-di-protezione"), magic("amuleto-della-salute"), magic("pietra-di-ioun", { variant: "Agilità" })]);
  // CA 10 + Des 16 (+3) + 1; Cos 14 → 19: +2 PF per livello
  expect(worn).toMatchObject({ ac: 14, hpMax: 48, hpCurrent: 48, initiativeBonus: 3 });
  expect(worn.abilities).toEqual(before.abilities);
  expect(abilityScore(worn, "con")).toBe(19);
  expect(rules.saveBonus(worn, "str")).toBe(1);
  const off = put(worn, []);
  expect(off).toMatchObject({ ac: 12, hpMax: 40, hpCurrent: 40, initiativeBonus: 2 });
  // Senza sintonia niente bonus; una CA scritta a mano non si tocca
  expect(put(before, [magic("anello-di-protezione", { attuned: false })]).ac).toBe(12);
  expect(put({ ...before, ac: 17 }, [magic("anello-di-protezione")]).ac).toBe(17);
  // Salendo di livello l'amuleto vale anche per il livello nuovo
  expect(rules.levelUp(worn, 6).hpMax).toBe(48 + 6 + 2);
});

it("armi e armature magiche", () => {
  const e = hero("Guerriero", 1, { items: [magic("arma-1-2-o-3", { bonus: 2, base: "spada-lunga" }), magic("armatura-1-2-o-3", { bonus: 1, base: "cotta-di-maglia" }), magic("scudo-1-2-o-3", { bonus: 3 }), magic("lama-del-sole")] });
  const gear = wornGear(e, equipment);
  expect(gear.map((g) => g.name)).toEqual(["Spada lunga +2", "Cotta di maglia +1", "Scudo +3", "Lama del sole"]);
  expect([magic("arma-1-2-o-3", { bonus: 2 }), magic("ammazzadraghi", { base: "stocco" }), magic("pietra-di-ioun", { variant: "Tempra" })].map((i) => itemLabel(i, equipment))).toEqual(["Arma +2", "Ammazzadraghi (stocco)", "Pietra di Ioun (Tempra)"]);
  expect(rules.armorClass(e, gear)).toBe(17 + 5);
  expect(rules.weaponAttack(e, gear[0])).toMatchObject({ attack: 4, bonus: 2 });
  // Accurata: usa la Destrezza, danni radiosi
  expect(rules.weaponAttack(e, gear[3])).toMatchObject({ attack: 6, bonus: 4, type: "radiosi" });
  const mage = hero("Mago", 1, { items: [magic("tunica-dell-arcimago"), magic("bacchetta-del-mago-da-guerra-1-2-o-3", { bonus: 3 })] });
  expect(rules.armorClass(mage, [])).toBe(17);
  expect(rules.spellcasting(mage, classes.find((c) => c.name === "Mago"))).toEqual({ ability: "int", attack: 10, dc: 15 });
});
