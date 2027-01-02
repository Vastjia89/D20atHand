import { expect, it } from "vitest";
import { loadSrd } from "../../../shared/srd/srd";
import { ABILITIES, ACOLYTE_GEAR, buildCharacter, choicesFor, emptyDraft, missingFor, pointsSpent, rollAbility, rollTotal, spellCount, spellPlan, type Compendium, type Draft } from "./creation";
import { GEAR_GROUPS, STARTING_GEAR, parsePart } from "./gear";

const [races, classes, equipment, spells] = await Promise.all([loadSrd("races"), loadSrd("classes"), loadSrd("equipment"), loadSrd("spells")]);
const c: Compendium = { races, classes, equipment, spells };

const draft = (patch: Partial<Draft>): Draft => ({
  ...emptyDraft(), name: "Prova", method: "serie", assigned: { str: 0, dex: 1, con: 2, int: 3, wis: 4, cha: 5 }, ...patch,
});

/** Risponde a tutto con la prima voce libera, come farebbe chi compila il modulo. */
function complete(start: Draft): Draft {
  let d = start;
  STARTING_GEAR[d.className].forEach((_, row) => { d = { ...d, gear: { ...d.gear, [row]: 0 } }; });
  for (let i = 0; i < 40; i++) {
    const { choices, values, taken } = choicesFor(d, c);
    const next = choices.find((x) => !values[x.id]);
    if (!next) break;
    const free = next.options.find((o) => !next.group || !taken[next.group]?.includes(o)) ?? "Orchi";
    d = { ...d, choices: { ...d.choices, [next.id]: free } };
  }
  for (let i = 0; i < 20; i++) {
    const { values } = choicesFor(d, c);
    const plan = spellPlan(d, c, buildCharacter(d, c, "x"), values);
    const count = spellCount(d, c, plan, values);
    const next = count.options.find((s) => !d.spells.includes(s.id) && count.canAdd(s));
    if (next) d = { ...d, spells: [...d.spells, next.id] };
    else if (plan.prepared) d = { ...d, prepared: count.chosen.filter((s) => s.level === 1).slice(0, plan.prepared).map((s) => s.id) };
  }
  return d;
}

it("4d6 senza il più basso, e 27 punti", () => {
  expect(rollTotal([6, 1, 4, 5])).toBe(15);
  expect(rollTotal([3, 3, 3, 3])).toBe(9);
  for (let i = 0; i < 200; i++) {
    const dice = rollAbility();
    expect(dice).toHaveLength(4);
    expect(dice.every((n) => n >= 1 && n <= 6)).toBe(true);
  }
  expect(pointsSpent({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 })).toBe(27);
  expect(pointsSpent({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBe(27);
});

it("l'equipaggiamento segue le liste ufficiali", () => {
  for (const cls of c.classes) {
    const list = cls.equipment.flatMap((b) => (typeof b === "object" && "list" in b ? b.list : []));
    const rows = STARTING_GEAR[cls.name];
    expect(rows, cls.name).toHaveLength(list.length);
    rows.forEach((alternatives, i) => expect(alternatives.length, `${cls.name} ${i}`).toBe(Math.max(1, list[i].split("<i>").length - 1)));
    for (const part of rows.flat(2)) {
      const { group, id } = parsePart(part);
      expect(group ? c.equipment.some(GEAR_GROUPS[group].has) : c.equipment.some((e) => e.id === id), part).toBe(true);
    }
  }
});

it("ogni razza e ogni classe si completano senza scelte bloccate", () => {
  for (const cls of c.classes) {
    for (const race of c.races) {
      const d = complete(draft({ race: race.name, subrace: race.subraces[0]?.name ?? "", className: cls.name, background: "Accolito", backgroundGear: ACOLYTE_GEAR, gold: 15 }));
      expect(missingFor(d, c), `${race.name} ${cls.name}`).toEqual([]);
      const hero = buildCharacter(d, c, "x");
      const skills = Object.keys(hero.sheet!.skills!).length;
      const fromRace = { Elfo: 1, Mezzorco: 1, Mezzelfo: 2 }[race.name] ?? 0;
      expect(skills, `${race.name} ${cls.name}`).toBe(cls.skills.count + 2 + fromRace);
    }
  }
});

it("calcola un personaggio di 1° livello", () => {
  const fighter = buildCharacter(complete(draft({ race: "Nano", subrace: "Nano delle colline", className: "Guerriero" })), c, "x");
  // 15 Forza, 13+2 Costituzione, 10+1 Saggezza; 10 del Dado Vita + 2 + 1 di Robustezza nanica
  expect(fighter).toMatchObject({ level: 1, hpMax: 13, hpCurrent: 13, ac: 18, speed: { walk: 25 }, initiativeBonus: 2, abilities: { str: 15, con: 15, wis: 11 } });
  const elf = complete(draft({ race: "Elfo", subrace: "Elfo alto", className: "Mago", assigned: { str: 5, dex: 1, con: 2, int: 0, wis: 4, cha: 3 } }));
  const mage = buildCharacter(elf, c, "x");
  expect(mage.abilities).toMatchObject({ dex: 16, int: 16 });
  const spells = mage.sheet!.spells!.map((s) => ({ ...s, level: c.spells.find((x) => x.id === s.id)!.level }));
  expect(spells.filter((s) => s.level === 0)).toHaveLength(4);
  expect(spells.filter((s) => s.level === 1)).toHaveLength(6);
  expect(spells.filter((s) => s.prepared)).toHaveLength(4);
  const cleric = buildCharacter(complete(draft({ race: "Tiefling", className: "Chierico" })), c, "x");
  expect(cleric.sheet!.spells!.filter((s) => s.always).map((s) => s.id).sort()).toEqual(["benedizione", "cura-ferite"]);
  expect(cleric.sheet!.spells!.some((s) => s.id === "taumaturgia")).toBe(true);
});

it("una competenza non si prende due volte e cambiare razza scarta le scelte vecchie", () => {
  const d = draft({ race: "Umano", className: "Ladro", background: "Accolito", choices: { "classe-Ladro-abilità-1": "Percezione", "classe-Ladro-abilità-2": "Intuizione", "background-abilità-1": "Intuizione", "background-abilità-2": "Religione" } });
  expect(choicesFor(d, c).values["background-abilità-1"]).toBeUndefined();
  const elf = { ...d, race: "Elfo" };
  expect(choicesFor(elf, c).values["classe-Ladro-abilità-1"]).toBeUndefined();
  expect(choicesFor(elf, c).taken["abilità"]).toEqual(["Percezione", "Intuizione", "Religione"]);
  expect(missingFor(draft({ name: "", method: "dadi" }), c).filter((m) => m.required).map((m) => m.step)).toEqual(["Inizio", "Razza", "Classe", "Caratteristiche"]);
  expect(ABILITIES).toHaveLength(6);
});
