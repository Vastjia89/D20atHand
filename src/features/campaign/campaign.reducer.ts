import type { Calendar, PastEvent } from "../calendar/calendar";
import type { Loot } from "../loot/loot";
import type { GameMap } from "../maps/maps";

/** Memoria della campagna: persone, luoghi, fazioni e missioni, collegati tra loro e alle sessioni. */
export const ENTRY_KINDS = ["PNG", "Luogo", "Fazione", "Missione", "Oggetto", "Altro"] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

export const QUEST_STATES = ["In corso", "Conclusa", "Fallita"] as const;
export type QuestState = (typeof QUEST_STATES)[number];

export type CampaignEntry = {
  id: string;
  kind: EntryKind;
  name: string;
  /** Quello che i personaggi sanno o hanno visto. */
  text: string;
  /** Solo per il Master. */
  secret?: string;
  /** Solo per le missioni. */
  quest?: QuestState;
  /** Giorno della storia in cui la missione scade. */
  dueDay?: number;
  /** Voci collegate: ogni legame è scritto in entrambe. */
  links: string[];
  /** Scalette in cui la voce è comparsa. */
  plans: string[];
  /** Chi è, in due parole. Solo per i PNG. */
  role?: string;
  /** Codice dei valori di combattimento del PNG. Resta anche se si tolgono, perché le scene lo usano. */
  rosterId?: string;
  /** Assente se la voce non è di una campagna precisa. */
  campaignId?: string;
};

/** Che genere di rapporto è: decide il colore della linea. */
export type Tone = "alleato" | "nemico" | "famiglia" | "affari" | "altro";
/** Com'è il legame da un certo giorno in poi; senza giorno vale dall'inizio. */
export type BondStep = { day?: number; label: string; tone: Tone };
/** Un legame con un nome, da una persona a un'altra: voci del diario o personaggi giocanti. */
export type Bond = {
  id: string;
  from: string;
  to: string;
  /** Vale allo stesso modo nei due versi. */
  isMutual: boolean;
  secret?: boolean;
  steps: BondStep[];
};

/** Una delle campagne del Master: divide personaggi giocanti, diario e scalette. */
export type Campaign = { id: string; name: string; story?: string;
  /** Temi da evitare e accordi presi con il gruppo. */
  pacts?: string };

/** Quello che cambia durante la campagna e non è una voce del diario. */
export type CampaignBook = { notes?: string; loot?: Loot; calendar?: Calendar; past?: PastEvent[] };

export type CampaignState = {
  entries: CampaignEntry[];
  /** Assenti nei dati salvati dalle versioni precedenti. */
  campaigns?: Campaign[];
  /** Campagna in uso. Se manca si vede tutto. */
  activeId?: string;
  /** Bottino, calendario e note di ogni campagna. Il registro "" vale quando non ce n'è una in uso. */
  books?: Record<string, CampaignBook>;
  /** Le immagini stanno a parte, con le altre. */
  maps?: GameMap[];
  bonds?: Bond[];
  /** Com'è andata l'unione tra diario e schede dei PNG; "off" se il Master è tornato indietro. */
  npcMerge?: "off" | { at: number; linked: number; created: number; isSeen?: boolean };
};
export const bookOf = (state: CampaignState, id = ""): CampaignBook => state.books?.[id] ?? {};
export const initialCampaignState: CampaignState = { entries: [] };

export type CampaignAction =
  | { type: "CAMPAIGNS_SAVE"; payload: Pick<Campaign, "id"> & Partial<Campaign> }
  | { type: "CAMPAIGNS_REMOVE"; payload: { id: string } }
  | { type: "CAMPAIGNS_USE"; payload: { id?: string } }
  | { type: "CAMPAIGN_BOOK"; payload: { id?: string; patch: Partial<CampaignBook> } }
  | { type: "CAMPAIGN_MAP"; payload: GameMap }
  | { type: "CAMPAIGN_MAP_REMOVE"; payload: { id: string } }
  | { type: "BOND_SAVE"; payload: Bond }
  | { type: "BOND_REMOVE"; payload: { id: string } }
  | { type: "CAMPAIGN_NPC_SEEN" }
  | { type: "CAMPAIGN_ADD"; payload: CampaignEntry }
  | { type: "CAMPAIGN_EDIT"; payload: { id: string; changes: Partial<Omit<CampaignEntry, "id" | "links">> } }
  | { type: "CAMPAIGN_REMOVE"; payload: { id: string } }
  | { type: "CAMPAIGN_LINK"; payload: { a: string; b: string; linked: boolean } };

export function campaignReducer(state: CampaignState = initialCampaignState, action: CampaignAction): CampaignState {
  switch (action.type) {
    case "CAMPAIGNS_SAVE": {
      const list = state.campaigns ?? [];
      const isKnown = list.some((c) => c.id === action.payload.id);
      return { ...state, campaigns: isKnown ? list.map((c) => (c.id === action.payload.id ? { ...c, ...action.payload } : c)) : [...list, { name: "", ...action.payload }] };
    }
    case "CAMPAIGNS_REMOVE":
      return {
        ...state,
        // Le voci restano, senza campagna
        entries: state.entries.map((e) => (e.campaignId === action.payload.id ? { ...e, campaignId: undefined } : e)),
        ...(state.maps && { maps: state.maps.map((m) => (m.campaignId === action.payload.id ? { ...m, campaignId: undefined } : m)) }),
        campaigns: state.campaigns?.filter((c) => c.id !== action.payload.id),
        activeId: state.activeId === action.payload.id ? undefined : state.activeId,
        ...(state.books && { books: Object.fromEntries(Object.entries(state.books).filter(([id]) => id !== action.payload.id)) }),
      };
    case "CAMPAIGN_BOOK": {
      const { id = "", patch } = action.payload;
      return { ...state, books: { ...state.books, [id]: { ...bookOf(state, id), ...patch } } };
    }
    case "CAMPAIGN_MAP": {
      const maps = state.maps ?? [];
      const isKnown = maps.some((m) => m.id === action.payload.id);
      return { ...state, maps: isKnown ? maps.map((m) => (m.id === action.payload.id ? action.payload : m)) : [action.payload, ...maps] };
    }
    case "CAMPAIGN_MAP_REMOVE":
      return { ...state, maps: state.maps?.filter((m) => m.id !== action.payload.id) };
    case "BOND_SAVE": {
      const bonds = state.bonds ?? [];
      const isKnown = bonds.some((b) => b.id === action.payload.id);
      return { ...state, bonds: isKnown ? bonds.map((b) => (b.id === action.payload.id ? action.payload : b)) : [...bonds, action.payload] };
    }
    case "BOND_REMOVE":
      return { ...state, bonds: state.bonds?.filter((b) => b.id !== action.payload.id) };
    case "CAMPAIGN_NPC_SEEN":
      return typeof state.npcMerge === "object" ? { ...state, npcMerge: { ...state.npcMerge, isSeen: true } } : state;
    case "CAMPAIGNS_USE":
      return { ...state, activeId: action.payload.id };
    case "CAMPAIGN_ADD":
      return { ...state, entries: [action.payload, ...state.entries] };
    case "CAMPAIGN_EDIT":
      return { ...state, entries: state.entries.map((e) => (e.id === action.payload.id ? { ...e, ...action.payload.changes } : e)) };
    case "CAMPAIGN_REMOVE": {
      const { id } = action.payload;
      return {
        ...state,
        entries: state.entries.filter((e) => e.id !== id).map((e) => (e.links.includes(id) ? { ...e, links: e.links.filter((x) => x !== id) } : e)),
        ...(state.bonds && { bonds: state.bonds.filter((b) => b.from !== id && b.to !== id) }),
      };
    }
    case "CAMPAIGN_LINK": {
      const { a, b, linked } = action.payload;
      if (a === b || ![a, b].every((id) => state.entries.some((e) => e.id === id))) return state;
      return {
        ...state,
        entries: state.entries.map((e) => {
          const other = e.id === a ? b : e.id === b ? a : null;
          if (!other) return e;
          const links = e.links.filter((x) => x !== other);
          return { ...e, links: linked ? [...links, other] : links };
        }),
      };
    }
    default:
      return state;
  }
}
