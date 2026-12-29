import { describe, expect, it } from "vitest";
import { abilityModifier, calculateDifficulty, feetToMeters, formatCr, getXpMultiplier, rollD20, xpForCr } from "./encounterUtils";

describe("calculateDifficulty", () => {
  it("è Trivial senza eroi o senza mostri", () => {
    expect(calculateDifficulty([], []).difficulty).toBe("Trivial");
    expect(calculateDifficulty([], [50]).difficulty).toBe("Trivial");
    expect(calculateDifficulty([1, 1], []).difficulty).toBe("Trivial");
  });

  it("applica il moltiplicatore per numero di mostri", () => {
    // 2 goblin (50 XP) contro 4 eroi di livello 1: 100 XP × 1,5; soglia Easy 100, Medium 200
    expect(calculateDifficulty([1, 1, 1, 1], [50, 50])).toMatchObject({
      totalXp: 100,
      adjustedXp: 150,
      difficulty: "Easy",
    });
  });

  it("include il valore esatto della soglia", () => {
    expect(calculateDifficulty([1, 1, 1, 1], [200]).difficulty).toBe("Medium");
    expect(calculateDifficulty([1, 1, 1, 1], [400]).difficulty).toBe("Deadly");
  });
});

it("getXpMultiplier segue le fasce delle regole", () => {
  expect([0, 1, 2, 3, 6, 7, 10, 11, 14, 15].map((n) => getXpMultiplier(n))).toEqual([1, 1, 1.5, 2, 2, 2.5, 2.5, 3, 3, 4]);
});

it("corregge il moltiplicatore per gruppi piccoli e grandi", () => {
  expect([1, 2, 15].map((n) => getXpMultiplier(n, 2))).toEqual([1.5, 2, 5]);
  expect([1, 2, 15].map((n) => getXpMultiplier(n, 6))).toEqual([0.5, 1, 3]);
});

it("trova i PE anche per i gradi di sfida frazionari", () => {
  expect([0.125, 0.25, 0.5, 1, 30].map(xpForCr)).toEqual([25, 50, 100, 200, 155000]);
  expect(formatCr(0.25)).toBe("1/4");
});

it("converte i piedi in metri come il manuale italiano", () => {
  expect([5, 30, 40].map(feetToMeters)).toEqual(["1,5 m", "9 m", "12 m"]);
});

it("abilityModifier arrotonda per difetto", () => {
  expect([1, 7, 10, 11, 14, 20].map(abilityModifier)).toEqual([-5, -2, 0, 0, 2, 5]);
});

it("rollD20 resta tra 1 e 20", () => {
  const rolls = Array.from({ length: 500 }, rollD20);
  expect(rolls.every((r) => Number.isInteger(r) && r >= 1 && r <= 20)).toBe(true);
});
