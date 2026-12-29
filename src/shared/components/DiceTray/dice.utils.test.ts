import type { RollPurpose, RollResult } from "./dice.types";
import { afterEach, expect, it, vi } from "vitest";
import { getOutcome, parseDiceNotation, parseModifier, rollDice } from "./dice.utils";

afterEach(() => vi.restoreAllMocks());

it("legge le notazioni valide e rifiuta le altre", () => {
  expect(parseDiceNotation("d20")).toEqual({ count: 1, sides: 20, modifier: 0 });
  expect(parseDiceNotation(" 2D6 + 3 ")).toEqual({ count: 2, sides: 6, modifier: 3 });
  expect(parseDiceNotation("0d6")).toBeNull();
  expect(parseDiceNotation("ciao")).toBeNull();
});

it("parseModifier usa 0 se il testo non è un numero", () => {
  expect(["", "+3", "-1", "abc"].map(parseModifier)).toEqual([0, 3, -1, 0]);
});

it("vantaggio e svantaggio scelgono il dado giusto", () => {
  const random = vi.spyOn(Math, "random");
  random.mockReturnValueOnce(0.1).mockReturnValueOnce(0.9); // 3 e 19
  expect(rollDice("d20", "advantage", 2)).toMatchObject({ rolls: [3, 19], chosen: 19, total: 21 });
  random.mockReturnValueOnce(0.1).mockReturnValueOnce(0.9);
  expect(rollDice("d20", "disadvantage", 2)).toMatchObject({ rolls: [3, 19], chosen: 3, total: 5 });
});

it("1 e 20 naturali contano solo per attacchi e tiri contro morte", () => {
  const roll = (natural: number, purpose?: RollPurpose, modifier = 0): RollResult => ({
    id: "x", timestamp: 0, notation: "d20", mode: "normal", rolls: [natural], modifier, total: natural + modifier, purpose,
  });
  expect(getOutcome(roll(20, "attack"))?.tone).toBe("critical");
  expect(getOutcome(roll(1, "attack", 30))?.tone).toBe("failure");
  // 20 raggiunto con il modificatore non è un critico
  expect(getOutcome(roll(15, "attack", 5))?.tone).toBe("plain");
  expect(getOutcome(roll(20, "death"))?.detail).toContain("1 punto ferita");
  expect(getOutcome(roll(1, "death"))?.detail).toContain("due");
  expect([9, 10].map((n) => getOutcome(roll(n, "death"))?.title)).toEqual(["Fallito", "Superato"]);
  expect([getOutcome(roll(20, "free")), getOutcome(roll(1))]).toEqual([null, null]);
});

it("con vantaggio e svantaggio conta il dado scelto", () => {
  const base = { id: "x", timestamp: 0, notation: "d20", rolls: [20, 1], modifier: 0, purpose: "attack" as const };
  expect(getOutcome({ ...base, mode: "advantage", chosen: 20, total: 20 })?.tone).toBe("critical");
  expect(getOutcome({ ...base, mode: "disadvantage", chosen: 1, total: 1 })?.tone).toBe("failure");
});
