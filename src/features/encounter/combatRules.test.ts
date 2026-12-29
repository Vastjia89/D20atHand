import { describe, expect, it } from "vitest";
import {
  applyDamage, applyDeathSave, applyHealing, grantTempHp, isDead, isStable, resolveConcentration,
  setExhaustion, toggleCondition, UNCONSCIOUS, withUniqueName,
} from "./combatRules";
import type { EncounterEntity } from "./types";

const pc = (patch: Partial<EncounterEntity> = {}): EncounterEntity => ({
  id: "pc", name: "Brina", type: "pc", initiative: 10, hpCurrent: 12, hpMax: 12, conditions: [], ...patch,
});
const goblin = (patch: Partial<EncounterEntity> = {}) => pc({ id: "g", name: "Goblin", type: "monster", ...patch });

describe("danni e cure", () => {
  it("i punti ferita temporanei assorbono per primi", () => {
    expect(applyDamage(pc({ tempHp: 5 }), 7)).toMatchObject({ tempHp: 0, hpCurrent: 10 });
  });

  it("la cura non supera il massimo", () => {
    expect(applyHealing(pc({ hpCurrent: 14, hpMax: 20 }), 8).hpCurrent).toBe(20);
  });

  it("i punti ferita temporanei non si sommano", () => {
    expect(grantTempHp(pc({ tempHp: 10 }), 12).tempHp).toBe(12);
    expect(grantTempHp(pc({ tempHp: 10 }), 4).tempHp).toBe(10);
  });

  it("i punti ferita temporanei non svegliano chi è a 0", () => {
    const down = grantTempHp(applyDamage(pc(), 12), 5);
    expect(down.hpCurrent).toBe(0);
    expect(down.conditions).toContain(UNCONSCIOUS);
  });
});

describe("a 0 punti ferita", () => {
  it("il personaggio sviene e si riprende con una cura", () => {
    const down = applyDamage(pc({ hpCurrent: 6 }), 10);
    expect(down).toMatchObject({ hpCurrent: 0, conditions: [UNCONSCIOUS], deathSaves: { successes: 0, failures: 0 } });
    expect(applyHealing(down, 3)).toMatchObject({ hpCurrent: 3, conditions: [], deathSaves: undefined });
  });

  it("muore subito se il danno in eccesso raggiunge il massimo", () => {
    // Esempio del regolamento: massimo 12, attuali 6, danno 18.
    expect(isDead(applyDamage(pc({ hpCurrent: 6 }), 18))).toBe(true);
    expect(isDead(applyDamage(pc({ hpCurrent: 6 }), 17))).toBe(false);
  });

  it("subire danni conta come un fallimento, o uccide se il danno è enorme", () => {
    const down = applyDamage(pc(), 12);
    expect(applyDamage(down, 3).deathSaves?.failures).toBe(1);
    expect(isDead(applyDamage(down, 12))).toBe(true);
  });

  it("un mostro non sviene e non fa tiri salvezza", () => {
    const dead = applyDamage(goblin(), 30);
    expect(dead).toMatchObject({ hpCurrent: 0, conditions: [] });
    expect(dead.deathSaves).toBeUndefined();
  });

  it("chi è morto non si cura", () => {
    const dead = applyDamage(pc(), 24);
    expect(applyHealing(dead, 10)).toBe(dead);
  });
});

describe("tiri salvezza contro morte", () => {
  const down = applyDamage(pc(), 12);

  it("da 10 in su è un successo, sotto è un fallimento", () => {
    expect(applyDeathSave(down, 10).deathSaves).toEqual({ successes: 1, failures: 0 });
    expect(applyDeathSave(down, 9).deathSaves).toEqual({ successes: 0, failures: 1 });
  });

  it("1 vale due fallimenti, 20 fa recuperare 1 punto ferita", () => {
    expect(applyDeathSave(down, 1).deathSaves?.failures).toBe(2);
    expect(applyDeathSave(down, 20)).toMatchObject({ hpCurrent: 1, conditions: [], deathSaves: undefined });
  });

  it("tre successi rendono stabili, e un danno fa ricominciare", () => {
    const stable = [12, 15, 10].reduce(applyDeathSave, down);
    expect(isStable(stable)).toBe(true);
    expect(applyDamage(stable, 2).deathSaves).toEqual({ successes: 0, failures: 1 });
  });
});

describe("concentrazione", () => {
  it("la CD è 10 o metà del danno, con un tiro per ogni fonte", () => {
    let mage = pc({ hpMax: 60, hpCurrent: 60, isConcentrating: true });
    mage = applyDamage(applyDamage(mage, 7), 25);
    expect(mage.concentrationChecks).toEqual([10, 12]);
    mage = resolveConcentration(mage, true);
    expect(mage).toMatchObject({ isConcentrating: true, concentrationChecks: [12] });
    expect(resolveConcentration(mage, false).isConcentrating).toBe(false);
  });

  it("finisce se si è incapacitati o a 0 punti ferita", () => {
    const mage = pc({ isConcentrating: true });
    expect(toggleCondition(mage, "Stordito").isConcentrating).toBe(false);
    expect(toggleCondition(mage, "Prono").isConcentrating).toBe(true);
    expect(applyDamage(mage, 12).isConcentrating).toBe(false);
  });
});

it("l'indebolimento dimezza il massimo al livello 4 e uccide al 6", () => {
  expect(setExhaustion(pc(), 4).hpCurrent).toBe(6);
  expect(applyHealing(setExhaustion(pc({ hpCurrent: 1 }), 4), 20).hpCurrent).toBe(6);
  expect(isDead(setExhaustion(pc(), 6))).toBe(true);
});

it("dà un numero ai combattenti con lo stesso nome", () => {
  const names = [goblin(), goblin(), goblin({ name: "Goblin Capo" }), goblin()]
    .reduce<EncounterEntity[]>(withUniqueName, [])
    .map((e) => e.name);
  expect(names).toEqual(["Goblin 1", "Goblin 2", "Goblin Capo", "Goblin 3"]);
});
