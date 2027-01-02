import type { EncounterEntity } from "../encounter/types";
import type { CharacterSheet, RosterEntity } from "../roster/types";

/** Tutto ciò che di un personaggio esce verso il telefono del suo giocatore. */
export type PlayerSheet = {
  character: RosterEntity;
  /** Solo mentre combatte. */
  fight?: { conditions: string[] };
};

const SHEET_KEYS = [
  "player", "subrace", "subclass", "multiclass", "saves", "skills", "fightingStyle", "languages", "proficiencies", "xp", "inspiration",
  "exhaustion", "tempHp", "hitDiceSpent", "otherDiceSpent", "fromMagic", "slotsSpent", "pactSpent", "spent", "resources", "spells", "items", "coins",
] as const satisfies ReadonlyArray<keyof CharacterSheet>;

/**
 * Costruisce la scheda campo per campo, senza mai copiare il personaggio intero:
 * le note e gli altri campi del DM restano sul suo dispositivo.
 */
export function buildPlayerSheet(e: RosterEntity, fighter?: EncounterEntity): PlayerSheet {
  const sheet = Object.fromEntries(SHEET_KEYS.filter((k) => e.sheet?.[k] !== undefined).map((k) => [k, e.sheet![k]])) as CharacterSheet;
  return {
    character: {
      id: e.id, type: "pc", name: e.name, level: e.level, className: e.className, race: e.race, background: e.background, alignment: e.alignment,
      abilities: e.abilities, initiativeBonus: e.initiativeBonus, ac: e.ac, speed: e.speed, hpMax: e.hpMax,
      // In combattimento valgono i punti ferita dell'incontro, non ancora riportati sulla scheda
      hpCurrent: fighter?.hpCurrent ?? e.hpCurrent ?? e.hpMax,
      sheet: fighter ? { ...sheet, tempHp: fighter.tempHp ?? 0, exhaustion: fighter.exhaustion ?? 0 } : sheet,
    },
    ...(fighter && { fight: { conditions: fighter.conditions } }),
  };
}

export const formatCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;
