export type AbilityKey = "str" | "dex" | "con" | "int" | "wis" | "cha";
export type AbilityScores = Record<AbilityKey, number>;

export type Speed = {
  walk: number;
  fly?: number;
  swim?: number;
  climb?: number;
  burrow?: number;
};

export const ABILITY_LABELS: Record<AbilityKey, string> = {
  str: "FOR", dex: "DES", con: "COS", int: "INT", wis: "SAG", cha: "CAR",
};
