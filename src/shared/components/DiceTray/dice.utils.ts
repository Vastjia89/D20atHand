import type { RollMode, RollResult } from "./dice.types";

// Parser per notazioni tipo: d20, 2d6+3, 1d8-1
export function parseDiceNotation(input: string) {
  const cleaned = input.trim().toLowerCase().replace(/\s+/g, "");
  const match = cleaned.match(/^(\d*)d(\d+)([+-]\d+)?$/);

  if (!match) return null;

  const count = match[1] === "" ? 1 : Number(match[1]);
  const sides = Number(match[2]);
  const modifier = match[3] ? Number(match[3]) : 0;

  if (count < 1 || sides < 2) return null;

  return { count, sides, modifier };
}

// Accetta: "3", "+3", "-1", "" (->0). Se invalido -> 0.
export function parseModifier(input: string): number {
  const cleaned = input.trim();
  if (!cleaned) return 0;

  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

export function rollDice(
  notation: string,
  mode: RollMode,
  modifierOverride?: number
): RollResult | null {
  const parsed = parseDiceNotation(notation);
  if (!parsed) return null;

  const { count, sides, modifier: notationModifier } = parsed;

  const modifier =
    typeof modifierOverride === "number" ? modifierOverride : notationModifier;

  // Advantage / Disadvantage solo su d20 singolo
  if (mode !== "normal" && sides === 20 && count === 1) {
    const a = rollDie(20);
    const b = rollDie(20);
    const chosen = mode === "advantage" ? Math.max(a, b) : Math.min(a, b);
    const total = chosen + modifier;

    return {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      notation,
      mode,
      rolls: [a, b],
      chosen,
      modifier,
      total,
    };
  }

  // Roll normale (anche multiplo)
  const rolls = Array.from({ length: count }, () => rollDie(sides));
  const total = rolls.reduce((sum, r) => sum + r, 0) + modifier;

  return {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    notation,
    mode: "normal",
    rolls,
    modifier,
    total,
  };
}
