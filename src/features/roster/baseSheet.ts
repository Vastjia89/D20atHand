import { abilityModifier } from "../../shared/lib/encounterUtils";
import type { Monster } from "../../shared/srd/types";
import type { RosterEntity } from "./types";

/** Schede che l'SRD pensa per i PNG: umanoidi "di qualsiasi razza", come il nobile o la guardia. */
export const isNpcSheet = (monster: Monster) => monster.type.includes("qualsiasi razza");

/** Valori di gioco copiati dalla scheda ufficiale; poi si possono modificare. */
export function valuesFromSheet(monster: Monster) {
  const meters = /^(\d+(?:,\d+)?) m/.exec(monster.speed)?.[1];
  return {
    baseSrdId: monster.id,
    hpMax: monster.hp,
    ac: monster.ac,
    abilities: { ...monster.abilities },
    initiativeBonus: abilityModifier(monster.abilities.dex),
    // L'app salva le velocità in piedi: 1,5 metri = 5 piedi
    speed: { walk: meters ? Math.round((Number(meters.replace(",", ".")) / 1.5) * 5) : 0 },
  } satisfies Partial<RosterEntity>;
}
