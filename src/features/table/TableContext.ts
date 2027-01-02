import { createContext, useContext } from "react";
import type { Answer } from "./proposal";
import type { GameTable, Seat } from "./service";

export type TableValue = {
  table: GameTable | null;
  seats: Seat[];
  error: string;
  open: () => void;
  /** Scollega i telefoni. Codice e posti restano per la prossima volta. */
  pause: () => void;
  /** Cancella codice e posti. */
  remove: () => void;
  assign: (seatId: string, characterId: string | null) => void;
  removeSeat: (seatId: string) => void;
  /** Approva o rifiuta la proposta di un giocatore. */
  answer: (seat: Seat, answer: Answer) => void;
};

export const TableContext = createContext<TableValue | null>(null);

export function useTable() {
  const value = useContext(TableContext);
  if (!value) throw new Error("useTable va usato dentro TableProvider");
  return value;
}
