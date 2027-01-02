import type { AbilityKey, AbilityScores } from "../types/dnd";

/** Testo dell'SRD. Le stringhe possono contenere solo <b> e <i>. */
export type SrdBlock =
  | string
  | { list: string[] }
  | { heading: string }
  | { head: string[]; rows: string[][] };

export type SrdEntry = { id: string; name: string };

export type Spell = SrdEntry & {
  /** 0 = trucchetto. */
  level: number;
  school: string;
  ritual: boolean;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  classes: string[];
  desc: SrdBlock[];
};

export type Monster = SrdEntry & {
  /** Tipo, taglia e allineamento, come nell'SRD: "Aberrazione Grande, legale malvagio". */
  type: string;
  ac: number;
  acNote?: string;
  hp: number;
  hitDice: string;
  speed: string;
  abilities: AbilityScores;
  saves?: string;
  skills?: string;
  vulnerabilities?: string;
  resistances?: string;
  immunities?: string;
  conditionImmunities?: string;
  senses: string;
  languages: string;
  cr: number;
  xp: number;
  desc?: SrdBlock[];
  traits?: SrdBlock[];
  actions?: SrdBlock[];
  reactions?: SrdBlock[];
  legendary?: SrdBlock[];
};

export type Equipment = SrdEntry & {
  category: string;
  cost?: string;
  weight?: string;
  armorClass?: string;
  strength?: string;
  stealth?: string;
  damage?: string;
  properties?: string;
  speed?: string;
  capacity?: string;
  desc?: SrdBlock[];
};

export type MagicItem = SrdEntry & {
  /** Categoria, rarità e sintonia: "Anello, raro (richiede sintonia)". */
  type: string;
  desc: SrdBlock[];
};

export type SrdRule = SrdEntry & { desc: SrdBlock[] };

export type SrdTrait = { name: string; desc: SrdBlock[] };
export type SrdFeature = SrdTrait & { level: number };

export type Race = SrdEntry & {
  bonuses: Partial<AbilityScores>;
  /** In piedi, come nel resto dell'app. */
  speed: number;
  size: string;
  darkvision: boolean;
  traits: SrdTrait[];
  subraces: Array<{ name: string; desc: SrdBlock[]; bonuses: Partial<AbilityScores>; traits: SrdTrait[] }>;
};

export type ClassLevel = {
  /** Privilegi della tabella della classe, in ordine. */
  features: string[];
  /** Slot dal 1° livello in su. Il warlock ha invece "Slot incantesimo" e "Livello di slot" tra i valori. */
  slots?: number[];
  /** Altre colonne della tabella: "Trucchetti conosciuti", "Ira", "Punti Ki"... */
  values?: Record<string, string>;
};

export type CharacterClass = SrdEntry & {
  hitDie: number;
  saves: AbilityKey[];
  armor: string;
  weapons: string;
  tools: string;
  skills: { count: number; from: string[] };
  spellAbility?: AbilityKey;
  equipment: SrdBlock[];
  /** Venti righe: la prima è il 1° livello. */
  levels: ClassLevel[];
  features: SrdFeature[];
  /** Come la classe chiama la sottoclasse: "Dominio Divino", "Tradizione Arcana"... */
  subclassLabel: string;
  subclass: { name: string; desc: SrdBlock[]; features: SrdFeature[] };
};
