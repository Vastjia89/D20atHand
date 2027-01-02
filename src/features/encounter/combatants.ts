import { abilityModifier, rollD20 } from "../../shared/lib/encounterUtils";
import type { Monster } from "../../shared/srd/types";
import type { RosterEntity } from "../roster/types";
import type { EncounterEntity, EncounterSource, EncounterTemplate, HomebrewMonster } from "./types";

/** Creatura scelta per una scena. I valori si leggono dalla scheda solo quando entra in campo. */
export type CastMember = { id: string; name: string; count: number; source: EncounterSource };

export type Sheets = { roster: RosterEntity[]; homebrew: HomebrewMonster[]; monsters: Monster[] };

export const sourceKey = (source?: EncounterSource): string =>
  !source ? "" : "rosterId" in source ? `roster/${source.rosterId}`
    : "homebrewId" in source ? `homebrew/${source.homebrewId}`
    : `monsters/${source.srdId}`;

export function rosterCombatant(entity: RosterEntity): EncounterEntity {
  return {
    id: crypto.randomUUID(),
    name: entity.name || "Senza nome",
    type: entity.type === "pc" ? "pc" : "monster",
    ...(entity.type === "npc" && { isNpc: true }),
    initiative: rollD20() + (entity.initiativeBonus ?? 0),
    hpMax: entity.hpMax,
    hpCurrent: entity.hpCurrent ?? entity.hpMax,
    ac: entity.ac,
    conditions: [],
    ...(entity.sheet?.tempHp && { tempHp: entity.sheet.tempHp }),
    ...(entity.sheet?.exhaustion && { exhaustion: entity.sheet.exhaustion }),
    source: { rosterId: entity.id },
  };
}

/** Il combattente di una creatura scelta, o null se la sua scheda non esiste più. */
export function memberCombatant({ source }: CastMember, sheets: Sheets): EncounterEntity | null {
  if ("rosterId" in source) {
    const entity = sheets.roster.find((e) => e.id === source.rosterId);
    return entity ? rosterCombatant(entity) : null;
  }
  const monster = "homebrewId" in source
    ? sheets.homebrew.find((m) => m.id === source.homebrewId)
    : sheets.monsters.find((m) => m.id === source.srdId);
  if (!monster) return null;
  const hpMax = "hpMax" in monster ? monster.hpMax : monster.hp;
  return {
    id: crypto.randomUUID(),
    name: monster.name,
    type: "monster",
    initiative: rollD20() + abilityModifier(monster.abilities.dex),
    hpMax,
    hpCurrent: hpMax,
    ac: monster.ac,
    conditions: [],
    source,
  };
}

/** Combattenti pronti. Regola: le creature identiche condividono un solo tiro di iniziativa. */
export function castCombatants(members: CastMember[], sheets: Sheets, inFight: EncounterEntity[]): EncounterEntity[] {
  return members.flatMap((member) => {
    const first = memberCombatant(member, sheets);
    if (!first) return [];
    const twin = inFight.find((e) => sourceKey(e.source) === sourceKey(member.source));
    const initiative = twin?.initiative ?? first.initiative;
    return Array.from({ length: member.count }, () => ({ ...first, id: crypto.randomUUID(), initiative }));
  });
}

/** Aggiunge alle creature della scena: i mostri già presenti aumentano, un personaggio resta uno solo. */
export function addToCast(cast: CastMember[], added: Omit<CastMember, "id">[]): CastMember[] {
  return added.reduce<CastMember[]>((list, member) => {
    const key = sourceKey(member.source);
    if (!list.some((m) => sourceKey(m.source) === key)) return [...list, { ...member, id: crypto.randomUUID() }];
    if ("rosterId" in member.source) return list;
    return list.map((m) => (sourceKey(m.source) === key ? { ...m, count: Math.min(MAX_COUNT, m.count + member.count) } : m));
  }, cast);
}

export const MAX_COUNT = 30;

/** I mostri di un incontro salvato. Quelli senza una scheda riconoscibile restano fuori. */
export function templateCast(template: EncounterTemplate): Omit<CastMember, "id">[] {
  return template.entities.flatMap(({ name, srdId, homebrewId }): Omit<CastMember, "id">[] =>
    srdId ? [{ name, count: 1, source: { srdId } }] : homebrewId ? [{ name, count: 1, source: { homebrewId } }] : []);
}
