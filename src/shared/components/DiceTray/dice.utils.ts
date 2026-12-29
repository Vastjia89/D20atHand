import type { RollMode, RollOutcome, RollResult } from "./dice.types";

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

/** Cosa significa il tiro secondo lo SRD 5.1. Conta il numero naturale del d20, senza modificatore. */
export function getOutcome(roll: RollResult): RollOutcome | null {
  if (!roll.purpose || roll.purpose === "free") return null;
  const natural = roll.chosen ?? roll.rolls[0];

  if (roll.purpose === "attack") {
    if (natural === 20) {
      return { tone: "critical", title: "Colpo critico!", detail: "Colpisce sempre. Ora tira i danni con i dadi raddoppiati." };
    }
    if (natural === 1) {
      return { tone: "failure", title: "Fallimento automatico", detail: "L'attacco manca sempre, qualunque sia la CA." };
    }
    return { tone: "plain", title: "Tiro per colpire", detail: "Colpisce se è pari o superiore alla CA del bersaglio." };
  }

  if (natural === 20) return { tone: "critical", title: "20 naturale!", detail: "Il personaggio recupera 1 punto ferita." };
  if (natural === 1) return { tone: "failure", title: "1 naturale", detail: "Conta come due tiri salvezza contro morte falliti." };
  return roll.total >= 10
    ? { tone: "plain", title: "Superato", detail: "Un tiro salvezza contro morte superato." }
    : { tone: "plain", title: "Fallito", detail: "Un tiro salvezza contro morte fallito." };
}
