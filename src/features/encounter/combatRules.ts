import type { EncounterEntity } from "./types";

/**
 * Regole di combattimento di D&D 5e (regole base 2014, capitoli "Combat" e "Spellcasting").
 * Qui stanno solo funzioni pure: ricevono un combattente e ne restituiscono uno nuovo.
 */

export const UNCONSCIOUS = "Privo di sensi";

/** Le condizioni del regolamento. L'indebolimento ha sei livelli ed è gestito a parte. */
export const CONDITIONS = [
  "Accecato", "Affascinato", "Afferrato", "Assordato", "Avvelenato", "Incapacitato", "Invisibile",
  "Paralizzato", "Pietrificato", UNCONSCIOUS, "Prono", "Spaventato", "Stordito", "Trattenuto",
] as const;

/** Condizioni che rendono incapacitati: interrompono la concentrazione. */
const INCAPACITATING: string[] = ["Incapacitato", "Paralizzato", "Pietrificato", UNCONSCIOUS, "Stordito"];

export const MAX_EXHAUSTION = 6;

/** Il quarto livello di indebolimento dimezza il massimo dei punti ferita. */
export function maxHp(e: EncounterEntity): number {
  return (e.exhaustion ?? 0) >= 4 ? Math.floor(e.hpMax / 2) : e.hpMax;
}

export function isDead(e: EncounterEntity): boolean {
  return (e.deathSaves?.failures ?? 0) >= 3 || (e.exhaustion ?? 0) >= MAX_EXHAUSTION;
}

export function isStable(e: EncounterEntity): boolean {
  return !isDead(e) && e.hpCurrent === 0 && (e.deathSaves?.successes ?? 0) >= 3;
}

/** Fuori combattimento. I mostri di norma muoiono a 0 punti ferita, i personaggi no. */
export function isOut(e: EncounterEntity): boolean {
  return isDead(e) || (e.type === "monster" && e.hpCurrent === 0);
}

function endConcentration(e: EncounterEntity): EncounterEntity {
  return { ...e, isConcentrating: false, concentrationChecks: [] };
}

function addCondition(e: EncounterEntity, condition: string): EncounterEntity {
  return e.conditions.includes(condition) ? e : { ...e, conditions: [...e.conditions, condition] };
}

export function toggleCondition(e: EncounterEntity, condition: string): EncounterEntity {
  if (e.conditions.includes(condition)) {
    return { ...e, conditions: e.conditions.filter((c) => c !== condition) };
  }
  const next = addCondition(e, condition);
  return INCAPACITATING.includes(condition) ? endConcentration(next) : next;
}

export function setExhaustion(e: EncounterEntity, level: number): EncounterEntity {
  const exhaustion = Math.max(0, Math.min(MAX_EXHAUSTION, level));
  const next = { ...e, exhaustion };
  const clamped = { ...next, hpCurrent: Math.min(next.hpCurrent, maxHp(next)) };
  return isDead(clamped) ? endConcentration(clamped) : clamped;
}

export function applyDamage(e: EncounterEntity, damage: number): EncounterEntity {
  if (damage <= 0 || isDead(e)) return e;

  // I punti ferita temporanei si perdono per primi.
  const tempHp = e.tempHp ?? 0;
  const next = { ...e, tempHp: Math.max(0, tempHp - damage) };
  const toHp = Math.max(0, damage - tempHp);

  if (e.type === "pc" && e.hpCurrent === 0) {
    if (toHp === 0) return next;
    // Un personaggio stabile che subisce danni ricomincia i tiri salvezza da zero.
    const saves = isStable(e) ? { successes: 0, failures: 0 } : e.deathSaves ?? { successes: 0, failures: 0 };
    const failures = toHp >= maxHp(e) ? 3 : saves.failures + 1;
    return { ...next, deathSaves: { ...saves, failures } };
  }

  const hpCurrent = Math.max(0, e.hpCurrent - toHp);
  if (hpCurrent > 0) {
    // Ogni fonte di danno richiede il proprio tiro salvezza su Costituzione.
    const dc = Math.max(10, Math.floor(damage / 2));
    const concentrationChecks = e.isConcentrating ? [...(e.concentrationChecks ?? []), dc] : [];
    return { ...next, hpCurrent, concentrationChecks };
  }

  const downed = endConcentration({ ...next, hpCurrent: 0 });
  if (e.type === "monster") return downed;

  // Morte istantanea: il danno in eccesso è almeno pari al massimo dei punti ferita.
  const diesInstantly = toHp - e.hpCurrent >= maxHp(e);
  return addCondition({ ...downed, deathSaves: { successes: 0, failures: diesInstantly ? 3 : 0 } }, UNCONSCIOUS);
}

export function applyHealing(e: EncounterEntity, healing: number): EncounterEntity {
  // Chi è morto non recupera punti ferita finché una magia non lo riporta in vita.
  if (healing <= 0 || isDead(e)) return e;
  const wakesUp = e.type === "pc" && e.hpCurrent === 0;
  return {
    ...e,
    hpCurrent: Math.min(maxHp(e), e.hpCurrent + healing),
    deathSaves: undefined,
    conditions: wakesUp ? e.conditions.filter((c) => c !== UNCONSCIOUS) : e.conditions,
  };
}

/** I punti ferita temporanei non si sommano: resta il valore più alto. Zero li toglie. */
export function grantTempHp(e: EncounterEntity, amount: number): EncounterEntity {
  return { ...e, tempHp: amount <= 0 ? 0 : Math.max(e.tempHp ?? 0, amount) };
}

/** Tiro salvezza contro morte: `roll` è il risultato del d20, senza modificatori. */
export function applyDeathSave(e: EncounterEntity, roll: number): EncounterEntity {
  if (e.type !== "pc" || e.hpCurrent > 0 || isDead(e) || isStable(e)) return e;
  if (roll === 20) return applyHealing(e, 1);

  const { successes, failures } = e.deathSaves ?? { successes: 0, failures: 0 };
  const deathSaves =
    roll >= 10
      ? { successes: successes + 1, failures }
      : { successes, failures: Math.min(3, failures + (roll === 1 ? 2 : 1)) };
  return { ...e, deathSaves };
}

/** Toglie il primo controllo in attesa; se è fallito, la concentrazione finisce. */
export function resolveConcentration(e: EncounterEntity, passed: boolean): EncounterEntity {
  return passed ? { ...e, concentrationChecks: e.concentrationChecks?.slice(1) } : endConcentration(e);
}

/** "Goblin", "Goblin" -> "Goblin 1", "Goblin 2". Chi ha già un numero lo mantiene. */
export function withUniqueName(others: EncounterEntity[], added: EncounterEntity): EncounterEntity[] {
  const numbers = others
    .map((e) => (e.name === added.name ? 1 : e.name.startsWith(`${added.name} `) ? Number(e.name.slice(added.name.length + 1)) : NaN))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (numbers.length === 0) return [...others, added];

  return [
    ...others.map((e) => (e.name === added.name ? { ...e, name: `${e.name} 1` } : e)),
    { ...added, name: `${added.name} ${Math.max(...numbers) + 1}` },
  ];
}
