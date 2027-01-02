import { patchSheet, xpOf } from "../roster/rules";
import type { RosterEntity } from "../roster/types";
import type { EncounterEntity } from "./types";

export type SheetResult = { fighter: EncounterEntity; person: RosterEntity };

/** Personaggi e PNG che possono riportare le ferite sulla scheda. Le copie di uno stesso PNG restano fuori. */
export function sheetResults(entities: EncounterEntity[], roster: RosterEntity[]): SheetResult[] {
  const idOf = (e: EncounterEntity) => (e.source && "rosterId" in e.source ? e.source.rosterId : undefined);
  return entities.flatMap((fighter) => {
    const id = idOf(fighter);
    const person = id && roster.find((r) => r.id === id && r.type !== "mob");
    return person && entities.filter((e) => idOf(e) === id).length === 1 ? [{ fighter, person }] : [];
  });
}

/** La scheda dopo lo scontro: punti ferita, temporanei e indebolimento, più l'esperienza per i personaggi. */
export function applyResult({ fighter, person }: SheetResult, options: { hp: boolean; xp: number }): RosterEntity {
  let next = person;
  if (options.hp) {
    next = { ...next, hpCurrent: Math.min(person.hpMax, fighter.hpCurrent) };
    // I PNG non hanno una scheda completa: per loro bastano i punti ferita
    if (person.type === "pc") next = patchSheet(next, { tempHp: fighter.tempHp ?? 0, exhaustion: fighter.exhaustion ?? 0 });
  }
  return options.xp && person.type === "pc" ? patchSheet(next, { xp: xpOf(person) + options.xp }) : next;
}
