import type { Equipment } from "../../shared/srd/types";
import type { AbilityKey, AbilityScores } from "../../shared/types/dnd";
import type { RosterEntity, SheetItem } from "./types";

/**
 * Bonus fissi degli oggetti magici, presi dai testi dello SRD 5.1 in italiano.
 * Ciò che dura poco, ha cariche o vale solo contro certi nemici resta al Master.
 */
export type MagicEffect = {
  /** Senza sintonia l'oggetto funziona come uno non magico. */
  attune?: boolean;
  ac?: number;
  /** Alla CA solo senza armatura né scudo. */
  acUnarmored?: number;
  /** CA base senza armatura, a cui si aggiunge la Destrezza. */
  baseAc?: number;
  saves?: number;
  checks?: number;
  spellAttack?: number;
  spellDc?: number;
  proficiency?: number;
  hpPerLevel?: number;
  /** Archi: competenza e bonus ai danni. */
  bows?: number;
  /** Il punteggio diventa questo, se era più basso. */
  set?: Partial<AbilityScores>;
  /** Il punteggio aumenta, fino a 20. */
  raise?: Partial<AbilityScores>;
  /** Bonus a tiri per colpire e danni dell'arma, o alla CA dell'armatura. "scelto" = +1, +2 o +3. */
  own?: number | "scelto";
  /** Oggetti normali su cui può essere fatto. */
  bases?: string[] | "armi" | "armature";
  /** Cambia il tipo di danno, o rende l'arma accurata. */
  damageType?: string;
  isFinesse?: boolean;
  /** Vale solo per queste classi. */
  onlyFor?: string[];
  variants?: Record<string, MagicEffect>;
};

const SWORDS = ["scimitarra", "spada-corta", "spada-lunga", "spadone", "stocco"];
const SLASHING_SWORDS = ["scimitarra", "spada-lunga", "spadone"];
const AXES = ["ascia", "ascia-bipenne", "ascia-da-battaglia"];
const METAL_ARMOR = ["armatura-a-piastre", "corazza-a-scaglie", "corazza-a-strisce", "corazza-ad-anelli", "corazza-di-piastre", "cotta-di-maglia", "giaco-di-maglia", "mezza-armatura"];
const PLATE = ["armatura-a-piastre"];
const STAFF = ["bastone-ferrato"];
const SHIELD = ["scudo"];

export const MAGIC_EFFECTS: Record<string, MagicEffect> = {
  // Armi
  "arma-1-2-o-3": { own: "scelto", bases: "armi" },
  ammazzadraghi: { own: 1, bases: SWORDS },
  ammazzagiganti: { own: 1, bases: [...AXES, ...SWORDS] },
  "arco-del-giuramento": { attune: true, bases: ["arco-lungo"] },
  "arma-spietata": { bases: "armi" },
  "ascia-del-berserker": { attune: true, own: 1, hpPerLevel: 1, bases: AXES },
  difensiva: { attune: true, own: 3, bases: SWORDS },
  "giavellotto-del-fulmine": { bases: ["giavellotto"] },
  "lama-del-sole": { attune: true, own: 2, bases: ["spada-lunga"], damageType: "radiosi", isFinesse: true },
  "lama-della-fortuna": { attune: true, own: 1, saves: 1, bases: SWORDS },
  "lingua-di-fiamme": { attune: true, bases: SWORDS },
  "martello-dei-fulmini": { own: 1, bases: ["maglio"] },
  "martello-nanico-da-lancio": { attune: true, own: 3, bases: ["martello-da-guerra"] },
  "mazza-del-terrore": { attune: true, bases: ["mazza"] },
  "mazza-della-distruzione": { attune: true, bases: ["mazza"] },
  "mazza-della-punizione": { own: 1, bases: ["mazza"] },
  "pugnale-avvelenato": { own: 1, bases: ["pugnale"] },
  "sacro-vendicatore": { attune: true, own: 3, bases: SWORDS },
  "scimitarra-della-velocita": { attune: true, own: 2, bases: ["scimitarra"] },
  "spada-affilata": { attune: true, bases: SLASHING_SWORDS },
  "spada-danzante": { attune: true, bases: SWORDS },
  "spada-del-ferimento": { attune: true, bases: SWORDS },
  "spada-del-furto-vitale": { attune: true, bases: SWORDS },
  "spada-ruba-nove-vite": { attune: true, own: 2, bases: SWORDS },
  "spada-vorpal": { attune: true, own: 3, bases: SLASHING_SWORDS },
  "spadone-del-gelo": { attune: true, bases: SWORDS },
  "tridente-del-comando-dei-pesci": { attune: true, bases: ["tridente"] },
  // Bastoni, bacchette e verghe
  "bacchetta-del-mago-da-guerra-1-2-o-3": { attune: true, own: "scelto" },
  "bastone-dei-boschi": { attune: true, own: 2, spellAttack: 2, bases: STAFF },
  "bastone-dei-magi": { attune: true, own: 2, spellAttack: 2, bases: STAFF },
  "bastone-dei-tuoni-e-fulmini": { attune: true, own: 2, bases: STAFF },
  "bastone-del-colpo-possente": { attune: true, own: 3, bases: STAFF },
  "bastone-del-potere": { attune: true, own: 2, ac: 2, saves: 2, spellAttack: 2, bases: STAFF },
  "verga-della-potenza-divina": { attune: true, own: 3, bases: ["mazza"] },
  // Armature e scudi
  "armatura-1-2-o-3": { own: "scelto", bases: "armature" },
  "armatura-a-piastre-della-forma-eterea": { attune: true, bases: PLATE },
  "armatura-adamantina": { bases: METAL_ARMOR },
  "armatura-completa-nanica": { own: 2, bases: PLATE },
  "armatura-dell-invulnerabilita": { attune: true, bases: PLATE },
  "armatura-della-resistenza": { attune: true, bases: "armature" },
  "armatura-della-vulnerabilita": { attune: true, bases: PLATE },
  "armatura-demoniaca": { attune: true, own: 1, bases: PLATE },
  "armatura-di-cuoio-borchiato-incantata": { own: 1, bases: ["cuoio-borchiato"] },
  "armatura-in-mithral": { bases: METAL_ARMOR },
  "corazza-di-scaglie-di-drago": { attune: true, own: 1, bases: ["corazza-a-scaglie"] },
  "giaco-di-maglia-elfico": { own: 1, bases: ["giaco-di-maglia"] },
  "scudo-1-2-o-3": { own: "scelto", bases: SHIELD },
  "scudo-animato": { attune: true, bases: SHIELD },
  "scudo-anti-incantesimi": { attune: true, bases: SHIELD },
  "scudo-attiraproiettili": { attune: true, bases: SHIELD },
  "scudo-catturafrecce": { attune: true, bases: SHIELD },
  // Oggetti indossati
  "amuleto-della-salute": { attune: true, set: { con: 19 } },
  "anello-di-protezione": { attune: true, ac: 1, saves: 1 },
  "bracciali-dell-arciere": { attune: true, bows: 2 },
  "bracciali-della-difesa": { attune: true, acUnarmored: 2 },
  "cintura-della-forza-dei-giganti": {
    attune: true,
    variants: {
      "Giganti delle colline": { set: { str: 21 } },
      "Giganti delle pietre/del gelo": { set: { str: 23 } },
      "Giganti del fuoco": { set: { str: 25 } },
      "Giganti delle nuvole": { set: { str: 27 } },
      "Giganti delle tempeste": { set: { str: 29 } },
    },
  },
  "cintura-nanica": { attune: true, raise: { con: 2 } },
  "fascia-dell-intelletto": { attune: true, set: { int: 19 } },
  "guanti-del-potere-orchesco": { attune: true, set: { str: 19 } },
  "mantello-della-protezione": { attune: true, ac: 1, saves: 1 },
  "pietra-della-buona-fortuna-pietrafortuna": { attune: true, checks: 1, saves: 1 },
  "pietra-di-ioun": {
    attune: true,
    variants: {
      Agilità: { raise: { dex: 2 } },
      Assorbimento: {},
      "Assorbimento superiore": {},
      Autorità: { raise: { cha: 2 } },
      Consapevolezza: {},
      Forza: { raise: { str: 2 } },
      Intelletto: { raise: { int: 2 } },
      Intuizione: { raise: { wis: 2 } },
      Maestria: { proficiency: 1 },
      Protezione: { ac: 1 },
      Rigenerazione: {},
      Riserva: {},
      Sostentamento: {},
      Tempra: { raise: { con: 2 } },
    },
  },
  "talismano-del-bene-puro": { attune: true, spellAttack: 2, onlyFor: ["Chierico", "Paladino"] },
  "talismano-del-male-estremo": { attune: true, spellAttack: 2, onlyFor: ["Chierico", "Paladino"] },
  "tunica-dell-arcimago": { attune: true, baseAc: 15, spellAttack: 2, spellDc: 2 },
  "tunica-delle-stelle": { attune: true, saves: 1 },
};

const NUMBERS = ["ac", "acUnarmored", "saves", "checks", "spellAttack", "spellDc", "proficiency", "hpPerLevel", "bows"] as const;
type Totals = Record<(typeof NUMBERS)[number] | "baseAc", number> & { set: Partial<AbilityScores>; raise: Partial<AbilityScores> };

export const effectOf = (item: SheetItem): MagicEffect | undefined =>
  item.srd?.file === "magic-items" ? MAGIC_EFFECTS[item.srd.id] : undefined;

/** Nome con le scelte fatte: "Arma, +1, +2 o +3" diventa "Pugnale +2", "Ammazzadraghi" diventa "Ammazzadraghi (stocco)". */
export function itemLabel(item: SheetItem, equipment: Equipment[]): string {
  const effect = effectOf(item);
  if (!effect) return item.name;
  const options = baseOptions(item, equipment);
  const base = options.length === 1 ? options[0] : options.find((g) => g.id === item.base);
  if (effect.own === "scelto") return `${base?.name ?? item.name.replace(/,? ?\+1.*$/, "")} +${item.bonus ?? 1}`;
  const detail = item.variant ?? (options.length > 1 ? base?.name.toLowerCase() : undefined);
  return detail ? `${item.name} (${detail})` : item.name;
}

/** L'oggetto è in uso e, se serve, in sintonia. */
export const isActive = (item: SheetItem) => !!item.equipped && (!effectOf(item)?.attune || !!item.attuned);

/** Bonus proprio di un'arma o armatura magica, 0 se manca la sintonia. */
export function ownBonus(item: SheetItem): number {
  const own = effectOf(item)?.own;
  if (!own || !isActive(item)) return 0;
  return own === "scelto" ? item.bonus ?? 1 : own;
}

/** Somma di tutti gli oggetti magici in uso. Due copie dello stesso oggetto contano una volta. */
export function magicOf(e: RosterEntity): Totals {
  const total: Totals = { ac: 0, acUnarmored: 0, baseAc: 0, saves: 0, checks: 0, spellAttack: 0, spellDc: 0, proficiency: 0, hpPerLevel: 0, bows: 0, set: {}, raise: {} };
  const seen = new Set<string>();
  const classes = [e.className, ...(e.sheet?.multiclass ?? []).map((m) => m.className)];
  for (const item of e.sheet?.items ?? []) {
    const effect = effectOf(item);
    const key = `${item.srd?.id}/${item.variant ?? ""}`;
    if (!effect || !isActive(item) || seen.has(key)) continue;
    if (effect.onlyFor && !effect.onlyFor.some((c) => classes.includes(c))) continue;
    seen.add(key);
    // La bacchetta del mago da guerra non è un'arma: il suo bonus va agli incantesimi
    if (effect.own === "scelto" && !effect.bases) total.spellAttack += ownBonus(item);
    for (const part of [effect, effect.variants?.[item.variant ?? ""]]) {
      if (!part) continue;
      for (const k of NUMBERS) total[k] += part[k] ?? 0;
      total.baseAc = Math.max(total.baseAc, part.baseAc ?? 0);
      for (const [k, n] of Object.entries(part.set ?? {}) as Array<[AbilityKey, number]>) total.set[k] = Math.max(total.set[k] ?? 0, n);
      for (const [k, n] of Object.entries(part.raise ?? {}) as Array<[AbilityKey, number]>) total.raise[k] = (total.raise[k] ?? 0) + n;
    }
  }
  return total;
}

/** Punteggio di caratteristica con gli oggetti in uso. Quello scritto sulla scheda non cambia. */
export function abilityScore(e: RosterEntity, key: AbilityKey, magic = magicOf(e)): number {
  const base = e.abilities[key];
  const raised = Math.max(base, Math.min(20, base + (magic.raise[key] ?? 0)));
  return Math.max(raised, magic.set[key] ?? 0);
}

export type WornGear = Equipment & { itemId?: string; magic?: number };

/** Armi, armature e scudi tra cui scegliere per un oggetto magico. Vuoto se non è un'arma né un'armatura. */
export function baseOptions(item: SheetItem, equipment: Equipment[]): Equipment[] {
  const bases = effectOf(item)?.bases;
  if (!bases) return [];
  if (bases === "armi") return equipment.filter((g) => g.category.startsWith("Armi"));
  if (bases === "armature") return equipment.filter((g) => g.category.startsWith("Armature"));
  return equipment.filter((g) => bases.includes(g.id));
}

/** Ciò che impugna o indossa, pronto per CA e attacchi: gli oggetti magici diventano la loro arma o armatura. */
export function wornGear(e: RosterEntity, equipment: Equipment[]): WornGear[] {
  return (e.sheet?.items ?? []).filter((i) => i.equipped).flatMap((item): WornGear[] => {
    if (item.srd?.file === "equipment") {
      const found = equipment.find((g) => g.id === item.srd?.id);
      return found ? [{ ...found, itemId: item.id }] : [];
    }
    const options = baseOptions(item, equipment);
    const base = options.length === 1 ? options[0] : options.find((g) => g.id === item.base);
    if (!base) return [];
    const effect = effectOf(item)!;
    const magic = ownBonus(item);
    const name = effect.own === "scelto" ? `${base.name}${magic ? ` +${magic}` : ""}` : options.length > 1 ? `${item.name} (${base.name.toLowerCase()})` : item.name;
    return [{
      ...base, name, magic, itemId: item.id,
      ...(isActive(item) && effect.damageType && { damage: base.damage?.replace(/ .+$/, ` ${effect.damageType}`) }),
      ...(isActive(item) && effect.isFinesse && { properties: ["Accurata", base.properties].filter(Boolean).join(", ") }),
    }];
  });
}
