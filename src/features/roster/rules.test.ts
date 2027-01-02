import { expect, it } from "vitest";
import { abilityModifier } from "../../shared/lib/encounterUtils";
import { maxSpellLevel } from "../../shared/srd/classes";
import { SRD_CLASSES, SRD_RACES, loadSrd } from "../../shared/srd/srd";
import * as rules from "./rules";
import type { RosterEntity } from "./types";

const classes = await loadSrd("classes");
const races = await loadSrd("races");
const equipment = await loadSrd("equipment");
const cls = (name: string) => classes.find((c) => c.name === name)!;
const of = (e: RosterEntity) => rules.entriesOf(e, classes);
const slot = (level: number, isPact = false) => ({ level, isPact });
const gear = (...ids: string[]) => ids.map((id) => equipment.find((e) => e.id === id)!);

const hero = (className: string, level: number, rest: Partial<RosterEntity> = {}): RosterEntity => ({
  id: "x", type: "pc", name: "Prova", className, level, hpMax: 20, hpCurrent: 20,
  abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 15, cha: 13 }, ...rest,
});

it("il compendio ha tutte le classi e le razze, con dati coerenti", () => {
  expect(classes.map((c) => c.name)).toEqual(SRD_CLASSES);
  expect(races.map((r) => r.name)).toEqual(SRD_RACES);
  for (const c of classes) {
    expect(c.levels, c.name).toHaveLength(20);
    expect(c.features.length, c.name).toBeGreaterThan(5);
    c.skills.from.forEach((s) => expect(rules.SKILLS.map((k) => k.name), c.name).toContain(s));
    // Gli slot della tabella arrivano proprio al livello massimo di incantesimo già usato dai filtri
    c.levels.forEach((l, i) => {
      if (l.slots?.some(Boolean)) expect(l.slots.filter(Boolean).length, `${c.name} ${i + 1}`).toBe(maxSpellLevel(c.name, i + 1));
    });
  }
  for (const r of races) {
    const text = JSON.stringify(r.traits.find((t) => t.name === "Linguaggi"));
    rules.RACE_LANGUAGES[r.name].split(", ").forEach((l) => expect(text, r.name).toContain(l === "uno a scelta" ? "extra" : l));
  }
  expect(JSON.stringify([classes, races]).replace(/<\/?[bi]>/g, "")).not.toMatch(/[<>]/);
});

it("calcola competenza, tiri salvezza, abilità e Percezione passiva", () => {
  expect([1, 4, 5, 9, 13, 17, 20].map(rules.proficiencyBonus)).toEqual([2, 2, 3, 4, 5, 6, 6]);
  // Esempio dello SRD: 1° livello, Saggezza 15, competenza in Percezione = 14
  const cleric = hero("Chierico", 1, { sheet: { skills: { Percezione: 1 } } });
  expect(rules.passivePerception(cleric)).toBe(14);
  expect(rules.saveBonus(cleric, "wis", cls("Chierico"))).toBe(4);
  expect(rules.saveBonus(cleric, "dex", cls("Chierico"))).toBe(2);
  expect(rules.skillBonus(hero("Ladro", 1, { sheet: { skills: { Furtività: 2 } } }), "Furtività")).toBe(6);
  expect(rules.skillBonus(hero("Bardo", 2), "Storia")).toBe(4);
  const champion = hero("Guerriero", 7, { sheet: { subclass: "Campione" } });
  expect(rules.skillBonus(champion, "Atletica")).toBe(2);
  expect(rules.skillBonus(champion, "Storia")).toBe(3);
  expect(rules.spellcasting(hero("Mago", 5), cls("Mago"))).toEqual({ ability: "int", attack: 6, dc: 14 });
  expect(rules.spellcasting(champion, cls("Guerriero"))).toBeNull();
});

it("spende e recupera gli slot, anche quelli del warlock", () => {
  let mage = hero("Mago", 3);
  expect(rules.slotsOf(of(mage)).filter(Boolean)).toEqual([4, 2]);
  expect(rules.preparedLimit(mage, of(mage)[0])).toBe(6);
  mage = rules.spendSlot(rules.spendSlot(mage, of(mage), slot(2)), of(mage), slot(2));
  expect(rules.castOptions(mage, of(mage), 2)).toEqual([]);
  expect(rules.castOptions(mage, of(mage), 1)).toEqual([slot(1)]);
  expect(rules.castOptions(rules.shortRest(mage, of(mage), {}, 0), of(mage), 2)).toEqual([]);
  expect(rules.castOptions(rules.longRest(mage, true, of(mage)), of(mage), 2)).toEqual([slot(2)]);

  const warlock = of(hero("Warlock", 1));
  const spent = rules.spendSlot(hero("Warlock", 1), warlock, slot(1, true));
  expect(rules.castOptions(spent, warlock, 1)).toEqual([]);
  expect(rules.castOptions(rules.shortRest(spent, warlock, {}, 0), warlock, 1)).toEqual([slot(1, true)]);
  expect(rules.preparedLimit(hero("Paladino", 1), of(hero("Paladino", 1))[0])).toBeNull();
  expect(rules.preparedLimit(hero("Paladino", 5), of(hero("Paladino", 5))[0])).toBe(3);
});

it("i riposi seguono le regole", () => {
  const tired = hero("Monaco", 8, {
    hpCurrent: 3,
    sheet: { hitDiceSpent: 8, spent: { "Punti Ki": 5 }, exhaustion: 2, tempHp: 4, resources: [{ id: "r", name: "Bacchetta", max: 7, spent: 3, rest: "lungo" }] },
  });
  const short = rules.shortRest({ ...tired, sheet: { ...tired.sheet, hitDiceSpent: 1 } }, of(tired), { 8: 2 }, 9);
  expect(short).toMatchObject({ hpCurrent: 12, sheet: { hitDiceSpent: 3, spent: {}, exhaustion: 2, resources: [{ spent: 3 }] } });
  // Otto Dadi Vita: ne tornano fino a quattro
  const long = rules.longRest(tired, true, of(tired));
  expect(long).toMatchObject({ hpCurrent: 20, sheet: { hitDiceSpent: 4, exhaustion: 1, tempHp: 0, resources: [{ spent: 0 }] } });
  expect(rules.longRest(tired, false).sheet?.exhaustion).toBe(2);
  const down = hero("Monaco", 8, { hpCurrent: 0 });
  expect(rules.longRest(down, true)).toBe(down);
  expect(rules.takeDamage(tired, 6)).toMatchObject({ hpCurrent: 1, sheet: { tempHp: 0 } });
});

it("il passaggio di livello aumenta punti ferita e punteggi", () => {
  // Esempio dello SRD: guerriero di 7°, Costituzione da 17 a 18 all'8° livello: +8 al massimo, oltre al Dado Vita
  const fighter = hero("Guerriero", 7, { hpMax: 60, hpCurrent: 60, abilities: { ...hero("", 1).abilities, con: 17 } });
  const gain = rules.levelUpHp(fighter, 6, { con: 1 });
  expect(gain).toBe(6 + 3 + 8);
  expect(rules.levelUp(fighter, gain, { con: 1 })).toMatchObject({ level: 8, hpMax: 77, hpCurrent: 77, abilities: { con: 18 } });
  expect(rules.levelUp({ ...fighter, hpCurrent: 10 }, gain).hpCurrent).toBe(10);
  expect(rules.levelUp(hero("Mago", 3, { initiativeBonus: 2 }), 5, { dex: 2 }).initiativeBonus).toBe(3);
  expect(rules.isAbilityIncrease(cls("Ranger"), 8)).toBe(true);
  expect(rules.isAbilityIncrease(cls("Mago"), 5)).toBe(false);
  expect(rules.xpOf(hero("Mago", 3))).toBe(900);
  expect(rules.canLevelUp(hero("Mago", 1, { sheet: { xp: 299 } }))).toBe(false);
  expect(rules.canLevelUp(hero("Mago", 1, { sheet: { xp: 300 } }))).toBe(true);
  expect(rules.canLevelUp(hero("Mago", 20, { sheet: { xp: 999999 } }))).toBe(false);
  expect(rules.suggestedHp(hero("Mago", 3), of(hero("Mago", 3)))).toBe(6 + 2 + 2 * (4 + 2));
  expect(rules.suggestedHp(hero("Mago", 3, { sheet: { subrace: "Nano delle colline" } }), of(hero("Mago", 3)))).toBe(23);
});

it("ricava CA e attacchi dall'equipaggiamento", () => {
  expect(rules.armorClass(hero("Mago", 1), [])).toBe(12);
  expect(rules.armorClass(hero("Guerriero", 1), gear("cotta-di-maglia", "scudo"))).toBe(18);
  expect(rules.armorClass(hero("Chierico", 1, { abilities: { ...hero("", 1).abilities, dex: 18 } }), gear("corazza-a-scaglie"))).toBe(16);
  expect(rules.armorClass(hero("Barbaro", 1), gear("scudo"))).toBe(16);
  expect(rules.armorClass(hero("Monaco", 1), [])).toBe(14);
  expect(rules.armorClass(hero("Monaco", 1), gear("scudo"))).toBe(14);
  const [sword, rapier, bow, net] = gear("spada-lunga", "stocco", "arco-lungo", "rete");
  expect(rules.weaponAttack(hero("Guerriero", 1), sword)).toEqual({ attack: 2, dice: "1d8", bonus: 0, type: "taglienti", versatile: "1d10", isProficient: true });
  expect(rules.weaponAttack(hero("Ladro", 1), rapier)).toMatchObject({ attack: 4, bonus: 2 });
  expect(rules.weaponAttack(hero("Mago", 1), bow)).toMatchObject({ attack: 2, isProficient: false });
  expect(rules.weaponAttack(hero("Mago", 1, { race: "Elfo", sheet: { subrace: "Elfo alto" } }), bow)).toMatchObject({ attack: 4, isProficient: true });
  expect(rules.weaponAttack(hero("Guerriero", 1), net)).toBeNull();
  expect(rules.carryingCapacity(hero("Mago", 1))).toBe(75);
});

it("i privilegi a usi limitati hanno numeri validi a ogni livello", () => {
  for (const c of classes) {
    for (let level = 1; level <= 20; level++) {
      for (const r of rules.classResources(hero(c.name, level), of(hero(c.name, level)))) {
        expect(Number.isInteger(r.max) && r.max > 0, `${c.name} ${level} ${r.name}`).toBe(true);
      }
    }
  }
  const names = (n: string, l: number) => rules.classResources(hero(n, l), of(hero(n, l))).map((r) => `${r.name} ${r.max}`);
  expect(names("Barbaro", 1)).toEqual(["Ira 2"]);
  expect(names("Barbaro", 20)).toEqual([]);
  expect(names("Monaco", 1)).toEqual([]);
  expect(names("Paladino", 3)).toEqual(["Percezione del Divino 2", "Imposizione delle Mani 15", "Incanalare Divinità 1"]);
  expect(abilityModifier(13)).toBe(1);
});
