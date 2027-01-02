import { describe, expect, it } from "vitest";
import raw from "../../shared/srd/data/monsters.json?raw";
import type { Monster } from "../../shared/srd/types";
import { attackOutcome, formatDamage, readAbilities, rollAttack, rollDamage } from "./abilities";

const monsters = JSON.parse(raw) as Monster[];
const sheet = (id: string) => readAbilities(monsters.find((m) => m.id === id)!);
const ability = (id: string, name: string) => sheet(id).abilities.find((a) => a.name === name)!;
/** Generatore finto: restituisce i risultati voluti, uno per dado. */
const dice = (sides: number, ...values: number[]) => () => (values.shift()! - 1) / sides;

describe("lettura delle schede ufficiali", () => {
  it("legge attacco e danni di due tipi", () => {
    const bite = ability("drago-rosso-adulto", "Morso");
    expect(bite.attackBonus).toBe(14);
    expect(bite.damage).toHaveLength(1);
    expect(formatDamage(bite.damage[0], false)).toBe("2d10 + 8 perforanti + 2d6 da fuoco");
  });

  it("legge ricarica, usi al giorno e costo leggendario", () => {
    expect(ability("drago-rosso-adulto", "Soffio di fuoco").limit).toEqual({ kind: "recharge", min: 5 });
    expect(ability("drago-rosso-adulto", "Resistenza leggendaria").limit).toEqual({ kind: "daily", uses: 3 });
    expect(ability("drago-rosso-adulto", "Attacco d'ala").cost).toBe(2);
    expect(sheet("drago-rosso-adulto").legendaryUses).toBe(3);
  });

  it("legge i danni fissi delle creature minuscole", () => {
    expect(formatDamage(ability("topo", "Morso").damage[0], true)).toBe("1 perforante");
  });

  it("vale per tutte le azioni leggendarie", () => {
    for (const m of monsters.filter((x) => x.legendary)) expect(readAbilities(m).legendaryUses, m.name).toBe(3);
  });

  it("distingue le alternative e i danni che si ripetono", () => {
    expect(ability("guardia", "Lancia").damage.map((g) => g.note)).toEqual([undefined, "a due mani"]);
    expect(ability("sciame-di-topi", "Morsi").damage.map((g) => g.note)).toEqual([undefined, "sciame a metà PF"]);
    expect(ability("drago-rosso-adulto", "Soffio di fuoco").damage[0].note).toBeUndefined();
    const chain = ability("diavolo-delle-catene", "Catena").damage;
    expect(chain.map((g) => [g.fromAttack, g.note])).toEqual([[true, undefined], [false, "ogni turno"]]);
  });

  it("i dadi letti danno la media scritta nel testo", () => {
    // Nel Giavellotto del bugbear è l'SRD italiano a scrivere 10 per 2d6 + 2.
    for (const m of monsters.filter((x) => x.id !== "bugbear")) {
      for (const a of readAbilities(m).abilities) {
        const text = a.blocks.filter((b) => typeof b === "string").join("\n").replace(/<\/?[bi]>/g, "");
        for (const p of a.damage.flatMap((g) => g.parts)) {
          const average = Math.floor((p.count * (p.sides + 1)) / 2 + p.modifier);
          expect(text, `${m.name}, ${a.name}`).toMatch(new RegExp(`(^|\\D)${average} (\\(${p.count}d${p.sides}|dann)`));
        }
      }
    }
  });

  it("riconosce tutti gli attacchi", () => {
    const missed = monsters.flatMap((m) => readAbilities(m).abilities
      .filter((a) => a.section === "actions" && a.attackBonus === undefined && a.blocks.some((b) => typeof b === "string" && /[+-]\d+ al tiro per colpire/.test(b)))
      .map((a) => `${m.name}: ${a.name}`));
    expect(missed).toEqual([]);
  });
});

describe("tiri", () => {
  const bite = ability("drago-rosso-adulto", "Morso").damage[0];

  it("il critico raddoppia i dadi e non il modificatore", () => {
    expect(rollDamage(bite, false, () => 0)).toEqual({ total: 2 + 8 + 2, detail: "10 perforanti + 2 da fuoco" });
    expect(rollDamage(bite, true, () => 0).total).toBe(4 + 8 + 4);
  });

  it("il critico non tocca i danni da tiro salvezza", () => {
    const breath = ability("drago-rosso-adulto", "Soffio di fuoco").damage[0];
    expect(rollDamage(breath, true, () => 0).total).toBe(18);
  });

  it("vantaggio e svantaggio", () => {
    expect(rollAttack(5, "advantage", dice(20, 4, 15))).toEqual({ natural: 15, total: 20, discarded: 4 });
    expect(rollAttack(5, "disadvantage", dice(20, 4, 15))).toEqual({ natural: 4, total: 9, discarded: 15 });
  });

  it("20 e 1 naturali non guardano la CA", () => {
    expect(attackOutcome({ natural: 20, total: 20 }, 30)).toBe("Colpo critico!");
    expect(attackOutcome({ natural: 1, total: 40 }, 10)).toContain("Manca");
    expect(attackOutcome({ natural: 10, total: 15 }, 15)).toBe("Colpisce");
    expect(attackOutcome({ natural: 10, total: 14 }, 15)).toBe("Manca");
  });
});
