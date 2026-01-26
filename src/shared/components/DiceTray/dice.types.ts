// Tipi del dominio "Dice"
// Qui descriviamo COSA è un tiro, non COME avviene

export type RollMode = "normal" | "advantage" | "disadvantage";

export type RollResult = {
  id: string;
  timestamp: number;
  notation: string;      // es: "2d6+3", "d20"
  mode: RollMode;
  rolls: number[];       // risultati dei dadi lanciati
  modifier: number;      // +3 / -1 ecc.
  chosen?: number;       // valore scelto in adv/dis
  total: number;         // risultato finale
};

export type DiceState = {
  history: RollResult[];
};

export type DiceAction =
  | { type: "ROLL"; payload: RollResult }
  | { type: "CLEAR_HISTORY" }
  | { type: "REMOVE_ROLL"; payload: { id: string } };
