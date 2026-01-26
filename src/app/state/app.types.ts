// Tipi = "contratto" dello stato globale.
// Servono a rendere chiaro cosa contiene lo state e a prevenire errori.

export type Theme = "light" | "dark";

export type AbilityKey = "str" | "dex" | "con" | "int" | "wis" | "cha";

export type EncounterSource =
  | { api: "dnd5eapi"; index: string }
  | { rosterId: string };

export type EncounterEntity = {
  id: string;
  name: string;
  type: "pc" | "monster";
  initiative: number;
  hpCurrent: number;
  hpMax: number;
  conditions: string[];
  source?: EncounterSource; // collegamento a risorsa API o roster
};

export type AppSettings = {
  theme: Theme;
  showDiceDetails: boolean;
};

export type RosterEntityType = "pc" | "npc" | "mob";

export type Speed = {
  walk: number;
  fly?: number;
  swim?: number;
  climb?: number;
  burrow?: number;
};

export type NpcAttitude = "friendly" | "neutral" | "hostile";

export type RosterEntity = {
  id: string;
  type: RosterEntityType;
  name: string;

  // ---- PC-like ----
  level?: number;          // utile per pc/npc
  cr?: number;             // utile per mob
  alignment?: string;
  race?: string;
  className?: string;
  background?: string;

  abilities: Record<AbilityKey, number>;
  initiativeBonus?: number;

  // ---- Combat quick ----
  hpMax: number;
  hpCurrent?: number;
  ac?: number;
  speed?: Speed;

  // ---- NPC/DM tools (campi dedicati) ----
  role?: string;           // es: Guard, Merchant, Cultist, Boss
  attitude?: NpcAttitude;  // friendly/neutral/hostile
  goal?: string;           // obiettivo / motivazione
  hook?: string;           // aggancio narrativo (1 riga)
  quirk?: string;          // tratto / tic / dettaglio memorabile
  secret?: string;         // cosa nasconde

  // Quick combat notes (DM-friendly)
  attackBonus?: number;    // es: +5
  damageNote?: string;     // es: "1d8+3 slashing"
  abilitiesNote?: string;  // es: "Pack Tactics; Nimble Escape"

  // Note/libero
  notes?: string;

  // (facoltativi) riferimenti al compendio / api
  source?: { api: "dnd5eapi"; endpoint: string; index: string };
};

export type AppState = {
  settings: {
    theme: Theme;
    showDiceDetails: boolean;
  };

  encounter: {
    entities: EncounterEntity[];
    activeIndex: number;
  };

  roster: {
    entities: RosterEntity[];
  };
};
