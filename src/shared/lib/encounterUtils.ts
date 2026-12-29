/**
 * 5e Encounter Difficulty XP Thresholds per Character Level
 */
export const XP_THRESHOLDS: Record<number, { easy: number; medium: number; hard: number; deadly: number }> = {
  1: { easy: 25, medium: 50, hard: 75, deadly: 100 },
  2: { easy: 50, medium: 100, hard: 150, deadly: 200 },
  3: { easy: 75, medium: 150, hard: 225, deadly: 400 },
  4: { easy: 125, medium: 250, hard: 375, deadly: 500 },
  5: { easy: 250, medium: 500, hard: 750, deadly: 1100 },
  6: { easy: 300, medium: 600, hard: 900, deadly: 1400 },
  7: { easy: 350, medium: 750, hard: 1100, deadly: 1700 },
  8: { easy: 450, medium: 900, hard: 1400, deadly: 2100 },
  9: { easy: 550, medium: 1100, hard: 1600, deadly: 2400 },
  10: { easy: 600, medium: 1200, hard: 1900, deadly: 2800 },
  11: { easy: 800, medium: 1600, hard: 2400, deadly: 3600 },
  12: { easy: 1000, medium: 2000, hard: 3000, deadly: 4500 },
  13: { easy: 1100, medium: 2200, hard: 3400, deadly: 5100 },
  14: { easy: 1250, medium: 2500, hard: 3800, deadly: 5700 },
  15: { easy: 1400, medium: 2800, hard: 4300, deadly: 6400 },
  16: { easy: 1600, medium: 3200, hard: 4800, deadly: 7200 },
  17: { easy: 2000, medium: 3900, hard: 5900, deadly: 8800 },
  18: { easy: 2100, medium: 4200, hard: 6300, deadly: 9500 },
  19: { easy: 2400, medium: 4900, hard: 7300, deadly: 10900 },
  20: { easy: 2800, medium: 5700, hard: 8500, deadly: 12700 },
};

const MULTIPLIERS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];

/**
 * Moltiplicatore dei PE in base al numero di mostri. Con meno di tre personaggi
 * si usa il valore successivo della tabella, con sei o più quello precedente.
 */
export function getXpMultiplier(numMonsters: number, partySize = 4): number {
  if (numMonsters <= 0) return 1;
  const row = [1, 2, 6, 10, 14].findIndex((max) => numMonsters <= max);
  const base = row === -1 ? 6 : row + 1;
  const shift = partySize < 3 ? 1 : partySize >= 6 ? -1 : 0;
  return MULTIPLIERS[base + shift];
}

/** GS come sul manuale: 0.25 -> "1/4". */
export function formatCr(cr: number): string {
  return cr > 0 && cr < 1 ? `1/${Math.round(1 / cr)}` : String(cr);
}

/** PE previsti dal regolamento per un grado di sfida. */
/** 5900 → "5.900", come nei manuali italiani. */
export function formatXp(xp: number): string {
  return String(xp).replace(/\B(?=(\d{3})+$)/g, ".");
}

export function xpForCr(cr: number): number {
  return CR_TO_XP[formatCr(cr)] ?? 0;
}

/** Le distanze del manuale italiano sono in metri: 5 piedi = 1,5 metri. */
export function feetToMeters(feet: number): string {
  return `${String(Math.round(feet * 3) / 10).replace(".", ",")} m`;
}

export type EncounterDifficulty = "Trivial" | "Easy" | "Medium" | "Hard" | "Deadly";

/**
 * Calculates difficulty based on party levels and monster XPs
 */
export function calculateDifficulty(
  partyLevels: number[],
  monsterXps: number[]
): {
  totalXp: number;
  adjustedXp: number;
  difficulty: EncounterDifficulty;
  thresholds: { easy: number; medium: number; hard: number; deadly: number };
} {
  const partyThresholds = partyLevels.reduce(
    (acc, lvl) => {
      const t = XP_THRESHOLDS[lvl] || XP_THRESHOLDS[1];
      return {
        easy: acc.easy + t.easy,
        medium: acc.medium + t.medium,
        hard: acc.hard + t.hard,
        deadly: acc.deadly + t.deadly,
      };
    },
    { easy: 0, medium: 0, hard: 0, deadly: 0 }
  );

  const totalRawXp = monsterXps.reduce((a, b) => a + b, 0);
  const adjustedXp = totalRawXp * getXpMultiplier(monsterXps.length, partyLevels.length);

  let difficulty: EncounterDifficulty = "Trivial";
  // Senza eroi o senza mostri non c'è una difficoltà da stimare.
  if (partyLevels.length === 0 || adjustedXp === 0) difficulty = "Trivial";
  else if (adjustedXp >= partyThresholds.deadly) difficulty = "Deadly";
  else if (adjustedXp >= partyThresholds.hard) difficulty = "Hard";
  else if (adjustedXp >= partyThresholds.medium) difficulty = "Medium";
  else if (adjustedXp >= partyThresholds.easy) difficulty = "Easy";

  return {
    totalXp: totalRawXp,
    adjustedXp,
    difficulty,
    thresholds: partyThresholds,
  };
}

/** Ability modifier: 10 -> 0, 14 -> +2, 7 -> -2. */
export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/** Rolls a d20 (1-20). */
export function rollD20(): number {
  return Math.floor(Math.random() * 20) + 1;
}

/**
 * CR to XP Conversion Table
 */
export const CR_TO_XP: Record<string, number> = {
  "0": 10,
  "1/8": 25,
  "1/4": 50,
  "1/2": 100,
  "1": 200,
  "2": 450,
  "3": 700,
  "4": 1100,
  "5": 1800,
  "6": 2300,
  "7": 2900,
  "8": 3900,
  "9": 5000,
  "10": 5900,
  "11": 7200,
  "12": 8400,
  "13": 10000,
  "14": 11500,
  "15": 13000,
  "16": 15000,
  "17": 18000,
  "18": 20000,
  "19": 22000,
  "20": 25000,
  "21": 33000,
  "22": 41000,
  "23": 50000,
  "24": 62000,
  "25": 75000,
  "26": 90000,
  "27": 105000,
  "28": 120000,
  "29": 135000,
  "30": 155000,
};
