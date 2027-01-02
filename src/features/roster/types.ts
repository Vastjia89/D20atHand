import type { AbilityKey, AbilityScores, Speed } from "../../shared/types/dnd";

export type RosterEntityType = "pc" | "npc" | "mob";
export const ROSTER_TYPE_LABELS: Record<RosterEntityType, string> = {
  pc: "PG",
  npc: "PNG",
  mob: "Mostro",
};

export type NpcAttitude = "friendly" | "neutral" | "hostile";

export type RosterEntity = {
  id: string;
  type: RosterEntityType;
  name: string;

  // ---- PC-like ----
  level?: number;
  cr?: number;
  alignment?: string;
  race?: string;
  className?: string;
  background?: string;

  abilities: AbilityScores;
  initiativeBonus?: number;

  // ---- Combat quick ----
  hpMax: number;
  hpCurrent?: number;
  ac?: number;
  speed?: Speed;

  // ---- NPC/DM tools ----
  role?: string;
  /** Scheda ufficiale da cui è partito: ne mostra tratti e azioni. */
  baseSrdId?: string;
  attitude?: NpcAttitude;
  goal?: string;
  hook?: string;
  quirk?: string;
  secret?: string;

  // Quick combat notes
  attackBonus?: number;
  damageNote?: string;
  abilitiesNote?: string;

  // Note/libero
  notes?: string;

  /** Campagna a cui partecipa il personaggio giocante. */
  campaignId?: string;

  /** Scheda completa di un personaggio giocante. Assente in quelli salvati dalle versioni precedenti. */
  sheet?: CharacterSheet;
};

/** 1 = competenza, 2 = bonus di competenza raddoppiato (Maestria). */
export type SkillRank = 1 | 2;
export type RestKind = "breve" | "lungo";
export const COINS = [["mr", "Rame"], ["ma", "Argento"], ["me", "Electrum"], ["mo", "Oro"], ["mp", "Platino"]] as const;
export type CoinKey = (typeof COINS)[number][0];
export const COIN_KEYS: CoinKey[] = COINS.map(([key]) => key);

/** Usi limitati aggiunti a mano, per esempio le cariche di una bacchetta. */
export type CustomResource = { id: string; name: string; max: number; spent: number; rest: RestKind };

export type SheetItem = {
  id: string;
  name: string;
  quantity: number;
  /** Voce del compendio, se l'oggetto viene da lì. */
  srd?: { file: "equipment" | "magic-items"; id: string };
  equipped?: boolean;
  attuned?: boolean;
  /** Bonus degli oggetti che esistono +1, +2 e +3. */
  bonus?: number;
  /** Arma o armatura del compendio su cui è fatto un oggetto magico. */
  base?: string;
  /** Tipo scelto, per esempio quale pietra di Ioun. */
  variant?: string;
};

export type ClassShare = { className: string; level: number; subclass?: string };

/** Tutto facoltativo: ciò che manca vale zero, oppure si ricava dalla classe. */
export type CharacterSheet = {
  player?: string;
  subrace?: string;
  subclass?: string;
  /** Classi prese dopo la prima. `level` del personaggio resta il totale. */
  multiclass?: ClassShare[];
  /** Tiri salvezza competenti. Se manca si usano quelli della classe. */
  saves?: AbilityKey[];
  skills?: Record<string, SkillRank>;
  /** Stile di Combattimento: Difesa e Tiro cambiano CA e tiri per colpire. */
  fightingStyle?: string;
  languages?: string;
  /** Armi, armature, strumenti e altre competenze scritte a mano. */
  proficiencies?: string;
  xp?: number;
  inspiration?: boolean;
  exhaustion?: number;
  tempHp?: number;
  /** Dadi Vita spesi del tipo della prima classe. */
  hitDiceSpent?: number;
  /** Dadi Vita spesi degli altri tipi, per numero di facce. */
  otherDiceSpent?: Record<string, number>;
  /** Quanto dei punti ferita massimi e dell'iniziativa viene dagli oggetti magici in uso. */
  fromMagic?: { hp: number; initiative: number };
  /** Slot spesi: il primo valore è il 1° livello. */
  slotsSpent?: number[];
  pactSpent?: number;
  /** Usi spesi dei privilegi di classe, per nome. */
  spent?: Record<string, number>;
  resources?: CustomResource[];
  /** `className` dice con quale classe lo conosce, se ne ha più di una. */
  spells?: Array<{ id: string; prepared?: boolean; always?: boolean; className?: string }>;
  items?: SheetItem[];
  coins?: Partial<Record<CoinKey, number>>;
};

import type { AsyncFeatureState } from "../../app/state/lib/status";

export type RosterState = AsyncFeatureState & {
  entities: RosterEntity[];
};
