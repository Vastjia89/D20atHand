import { SRD_CLASSES, normalizeText } from "./srd";
import type { Equipment, MagicItem } from "./types";

/** Regole delle classi prese dallo SRD 5.1: competenze, incantesimi e oggetti riservati. */

/** Chi conosce trucchetti e arriva al 9° livello di incantesimo. */
const FULL_CASTERS = ["Bardo", "Chierico", "Druido", "Mago", "Stregone", "Warlock"];
/** Chi inizia dal 2° livello e arriva al 5° livello di incantesimo. */
const HALF_CASTERS = ["Paladino", "Ranger"];

export const isCaster = (className: string) =>
  FULL_CASTERS.includes(className) || HALF_CASTERS.includes(className);

/** Il nome ufficiale della classe, se quello scritto corrisponde a una classe dell'SRD. */
export function matchClass(name: string | undefined): string | null {
  const wanted = normalizeText(name ?? "");
  return SRD_CLASSES.find((c) => normalizeText(c) === wanted) ?? null;
}

/**
 * Livello massimo degli incantesimi per una classe a un certo livello del personaggio.
 * 0 = solo trucchetti (se la classe li ha), -1 = ancora nessun incantesimo.
 */
export function maxSpellLevel(className: string, level: number): number {
  const valid = Math.min(20, Math.max(1, level));
  if (FULL_CASTERS.includes(className)) return Math.min(9, Math.ceil(valid / 2));
  if (HALF_CASTERS.includes(className)) return valid < 2 ? -1 : Math.ceil(valid / 4);
  return -1;
}

type Proficiency = { armor: string[]; simple?: boolean; martial?: boolean; weapons?: string[] };
const LIGHT = "Armature leggere";
const MEDIUM = "Armature medie";
const HEAVY = "Armature pesanti";
const SHIELD = "Scudi";
const FEW_WEAPONS = ["balestra-leggera", "bastone-ferrato", "dardo", "fionda", "pugnale"];
const AGILE_WEAPONS = ["balestra-a-mano", "spada-corta", "spada-lunga", "stocco"];

const PROFICIENCIES: Record<string, Proficiency> = {
  Barbaro: { armor: [LIGHT, MEDIUM, SHIELD], simple: true, martial: true },
  Bardo: { armor: [LIGHT], simple: true, weapons: AGILE_WEAPONS },
  Chierico: { armor: [LIGHT, MEDIUM, SHIELD], simple: true },
  Druido: {
    armor: [LIGHT, MEDIUM, SHIELD],
    weapons: ["bastone-ferrato", "dardo", "falcetto", "fionda", "giavellotto", "lancia", "mazza", "pugnale", "randello", "scimitarra"],
  },
  Guerriero: { armor: [LIGHT, MEDIUM, HEAVY, SHIELD], simple: true, martial: true },
  Ladro: { armor: [LIGHT], simple: true, weapons: AGILE_WEAPONS },
  Mago: { armor: [], weapons: FEW_WEAPONS },
  Monaco: { armor: [], simple: true, weapons: ["spada-corta"] },
  Paladino: { armor: [LIGHT, MEDIUM, HEAVY, SHIELD], simple: true, martial: true },
  Ranger: { armor: [LIGHT, MEDIUM, SHIELD], simple: true, martial: true },
  Stregone: { armor: [], weapons: FEW_WEAPONS },
  Warlock: { armor: [LIGHT], simple: true },
};

/** Vero se la classe ha competenza nell'oggetto. Ciò che non è arma né armatura va bene per tutti. */
export function canUseEquipment(className: string, item: Pick<Equipment, "id" | "category">): boolean {
  const known = PROFICIENCIES[className];
  if (!known) return true;
  const { id, category } = item;
  if (category.startsWith("Armature") || category === SHIELD) return known.armor.includes(category);
  if (!category.startsWith("Armi")) return true;
  if (known.weapons?.includes(id)) return true;
  return category.endsWith("semplici") ? !!known.simple : !!known.martial;
}

/** Falso solo se la sintonia è riservata ad altre classi, come nel "Sacro vendicatore". */
export function canAttune(className: string, item: Pick<MagicItem, "type">): boolean {
  const requirement = item.type.match(/richiede sintonia con ([^)]*)/)?.[1];
  if (!requirement) return true;
  if (requirement.includes("incantatore")) return isCaster(className);
  const words = normalizeText(requirement).split(/[^a-z]+/);
  const reserved = SRD_CLASSES.filter((c) => words.includes(normalizeText(c)));
  return reserved.length === 0 || reserved.includes(className);
}

export const RARITIES = ["Comune", "Non comune", "Raro", "Molto raro", "Leggendario", "Rarità variabile"];

/** Tutte le rarità di un oggetto: alcuni ne hanno più di una, secondo il bonus. */
export function raritiesOf(item: Pick<MagicItem, "type">): string[] {
  const found = item.type.match(/non comune|molto rar[oa]|leggendari[oa]|variabile|rar[oa]\b|comune/g) ?? [];
  const names = found.map((r) => {
    if (r === "variabile") return "Rarità variabile";
    const masculine = r.replace(/a$/, "o");
    return masculine[0].toUpperCase() + masculine.slice(1);
  });
  return [...new Set(names)];
}

/** "Anello", "Arma", "Bacchetta"... */
export const magicItemKind = (item: Pick<MagicItem, "type">) => item.type.split(/[,(]/)[0].trim();
