import type { CharacterClass } from "../../../shared/srd/types";
import type { ClassEntry } from "../rules";
import type { RosterEntity } from "../types";

export type SheetProps = {
  entity: RosterEntity;
  /** La prima classe. */
  cls?: CharacterClass;
  /** Tutte le classi, dalla prima presa. */
  entries: ClassEntry[];
  /** Salva la modifica; con un testo si può annullare. */
  onChange: (next: RosterEntity, undoLabel?: string) => void;
};

export type SheetRoll = { title: string; total: number; detail: string; tone?: "critical" | "failure" };
export type RollProps = {
  /** Tira un d20 con vantaggio o svantaggio, secondo la scelta fatta nella scheda. */
  onRoll: (title: string, bonus: number) => void;
  onResult: (roll: SheetRoll) => void;
};
