import type { AbilityScores } from "../types/dnd";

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
