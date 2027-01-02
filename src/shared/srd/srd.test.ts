import { expect, test } from "vitest";
import { CONDITIONS } from "../../features/encounter/combatRules";
import { abilityModifier, formatXp, xpForCr } from "../lib/encounterUtils";
import { SRD_CLASSES, filterByName, findSrd, loadSrd, normalizeText, type SrdFile } from "./srd";

const FILES: Array<[SrdFile, number]> = [
  ["spells", 319], ["monsters", 317], ["equipment", 219],
  ["magic-items", 236], ["weapon-properties", 11], ["conditions", 11], ["races", 9], ["classes", 12],
];

test.each(FILES)("%s: %i voci, identificativi unici, solo <b> e <i>", async (file, count) => {
  const entries = await loadSrd(file);
  expect(entries).toHaveLength(count);
  expect(new Set(entries.map((e) => e.id)).size).toBe(count);
  expect(JSON.stringify(entries).replace(/<\/?[bi]>/g, "")).not.toMatch(/[<>]/);
});

test("i punti ferita dei mostri tornano con dadi vita e Costituzione", async () => {
  for (const m of await loadSrd("monsters")) {
    const [, dice, sides, sign, bonus] = /^(\d+)d(\d+)(?: ([+-]) (\d+))?$/.exec(m.hitDice) ?? [];
    const flat = Number(bonus ?? 0) * (sign === "-" ? -1 : 1);
    expect(flat, m.name).toBe(Number(dice) * abilityModifier(m.abilities.con) || 0);
    expect(m.hp, m.name).toBe(Math.max(1, Math.floor((Number(dice) * (Number(sides) + 1)) / 2) + flat));
  }
});

test("i PE dei mostri corrispondono al grado di sfida", async () => {
  for (const m of await loadSrd("monsters")) {
    if (m.cr > 0) expect(m.xp, m.name).toBe(xpForCr(m.cr));
    else expect([0, 10], m.name).toContain(m.xp);
  }
});

test("la Percezione passiva torna con Saggezza e abilità", async () => {
  for (const m of await loadSrd("monsters")) {
    const skill = /Percezione ([+-]\d+)/.exec(m.skills ?? "");
    const bonus = skill ? Number(skill[1]) : abilityModifier(m.abilities.wis);
    expect(m.senses, m.name).toContain(`Percezione passiva ${10 + bonus}`);
  }
});

test("ogni incantesimo ha classi valide e una descrizione", async () => {
  const classes = SRD_CLASSES.map((c) => c.toLowerCase());
  for (const s of await loadSrd("spells")) {
    expect(s.classes.length, s.name).toBeGreaterThan(0);
    expect(classes, s.name).toEqual(expect.arrayContaining(s.classes));
    expect(s.desc.length, s.name).toBeGreaterThan(0);
  }
});

test("le condizioni del combattimento hanno i nomi dell'SRD", async () => {
  const described = (await loadSrd("conditions")).map((c) => c.name);
  // Il PDF italiano dell'SRD 5.1 non riporta il testo di queste quattro.
  const missing = ["Prono", "Spaventato", "Stordito", "Trattenuto"];
  expect([...described, ...missing].sort()).toEqual([...CONDITIONS, "Indebolimento"].sort());
});

test("la ricerca ignora accenti, maiuscole e apostrofi", async () => {
  expect(normalizeText("Velocità dell'Aria")).toBe("velocita dell aria");
  const spells = await loadSrd("spells");
  expect(filterByName(spells, "palla di FUOCO").map((s) => s.name)).toContain("Palla di fuoco");
  expect(await findSrd("spells", "non-esiste")).toBeUndefined();
});

test("migliaia con il punto", () => {
  expect([50, 5900, 155000].map(formatXp)).toEqual(["50", "5.900", "155.000"]);
});
