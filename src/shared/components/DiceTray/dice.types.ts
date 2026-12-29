// Tipi del dominio "Dice"
// Qui descriviamo COSA è un tiro, non COME avviene

export type RollMode = "normal" | "advantage" | "disadvantage";

/** A cosa serve il d20: solo gli attacchi e i tiri contro morte danno un valore speciale a 1 e 20. */
export type RollPurpose = "free" | "attack" | "death";

export type RollOutcome = {
  tone: "critical" | "failure" | "plain";
  title: string;
  detail: string;
};

export type RollResult = {
  id: string;
  timestamp: number;
  notation: string;      // es: "2d6+3", "d20"
  mode: RollMode;
  rolls: number[];       // risultati dei dadi lanciati
  modifier: number;      // +3 / -1 ecc.
  chosen?: number;       // valore scelto in adv/dis
  total: number;         // risultato finale
  purpose?: RollPurpose; // solo per il d20
  criticalDamage?: boolean; // dadi dei danni già raddoppiati
};

export type DiceState = {
  history: RollResult[];
};

export type DiceAction =
  | { type: "ROLL"; payload: RollResult }
  | { type: "CLEAR_HISTORY" }
  | { type: "REMOVE_ROLL"; payload: { id: string } };
