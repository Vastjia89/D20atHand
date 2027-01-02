import type { DataConnection, Peer } from "peerjs";
import { newId } from "../../shared/lib/newId";
import type { RosterEntity } from "../roster/types";
import { cleanCharacter } from "./cleanCharacter";
import type { PlayerSheet } from "./playerSheet";
import type { Answer, Proposal } from "./proposal";

/**
 * Collegamento diretto tra il browser del DM e i telefoni, senza account e senza database.
 * PeerJS serve solo a far trovare i dispositivi: le schede passano dall'uno all'altro, cifrate.
 * Chi vede che cosa lo decide questo file, sul dispositivo del DM.
 */
export type GameTable = { id: string; name: string; code: string; campaign: string };
export type Seat = { id: string; table_id: string; player_name: string; character_id: string | null; proposal?: Proposal };
export type PlayerState = {
  seat: Omit<Seat, "proposal">; tableName: string; sheet: PlayerSheet | null;
  /** Ha una proposta che aspetta il DM. */
  isPending?: boolean;
  /** L'ultima decisione del DM, finché il giocatore non la segna come letta. */
  answer?: Answer;
};

type Hello = { type: "hello"; key: string; name: string; isNew: boolean };
type FromPlayer = Hello | { type: "leave" } | { type: "propose"; base: RosterEntity | null; next: RosterEntity; note: string } | { type: "withdraw" } | { type: "seen" };
type FromDm = { type: "state"; state: PlayerState } | { type: "out" } | { type: "full" } | { type: "ping" };

const PREFIX = "d20-at-hand-";
const MAX_SEATS = 12;
const PING_MS = 8000;
const LOST_MS = 25000;
/** Senza 0, 1, I e O, che si confondono. */
const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

// getRandomValues funziona anche dove crypto.randomUUID non c'è (pagine senza https)
const random = (length: number) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (n) => LETTERS[n % 32]).join("");
const cleanCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");

function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
const store = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

const MESSAGES: Record<string, string> = {
  TAVOLO_NON_TROVATO: "Nessun tavolo aperto con questo codice. Controllalo, e chiedi al DM se ha l'app aperta.",
  TAVOLO_PIENO: "Il tavolo è pieno. Il DM può liberare un posto.",
  GIA_APERTO: "Il tavolo risulta già aperto in un'altra scheda del browser. Riprovo da solo.",
  NON_COLLEGATI: "I due dispositivi non riescono a collegarsi. Provate sullo stesso Wi-Fi.",
};

export function explain(error: unknown): string {
  const text = error instanceof Error ? error.message : "";
  return MESSAGES[text] ?? "Collegamento non riuscito. Controlla la connessione e riprova.";
}

async function newPeer(id?: string): Promise<Peer> {
  const { Peer } = await import("peerjs");
  return id ? new Peer(id, { debug: 0 }) : new Peer({ debug: 0 });
}

const send = (connection: DataConnection | undefined, message: FromDm | FromPlayer) => {
  if (connection?.open) connection.send(JSON.stringify(message));
};

function parse<T>(data: unknown): T | null {
  try {
    return typeof data === "string" && data.length < 400_000 ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

/* ---------- DM ---------- */

/** `key` è il segreto che riconosce il telefono: resta tra DM e giocatore. */
type KeptSeat = Seat & { key: string; answer?: Answer };
type KeptTable = GameTable & { seats: KeptSeat[] };

const TABLES_KEY = "d20-at-hand:tables";
const tables = () => load<KeptTable[]>(TABLES_KEY, []);

class Host {
  private peer: Peer | null = null;
  private table: KeptTable;
  private isClosed = false;
  private links = new Map<string, DataConnection>();
  private sheets = new Map<string, PlayerSheet>();
  private timers: ReturnType<typeof setInterval>[] = [];
  onChange = () => {};
  error = "";

  constructor(table: KeptTable) {
    this.table = table;
    void this.start();
    this.timers.push(setInterval(() => this.links.forEach((link) => send(link, { type: "ping" })), PING_MS));
  }

  get id() { return this.table.id; }
  get seats(): Seat[] { return this.table.seats.map(({ id, table_id, player_name, character_id, proposal }) => ({ id, table_id, player_name, character_id, proposal })); }

  private async start() {
    const peer = await newPeer(PREFIX + this.table.code);
    if (this.isClosed) return peer.destroy();
    this.peer = peer;
    peer.on("open", () => this.report(""));
    peer.on("connection", (link) => this.welcome(link));
    // Il servizio che fa trovare i dispositivi è caduto: chi è già collegato resta collegato
    peer.on("disconnected", () => { setTimeout(() => { if (!this.isClosed && !peer.destroyed) peer.reconnect(); }, 3000); });
    peer.on("error", (e) => {
      console.warn(e);
      this.report(MESSAGES[e.type === "unavailable-id" ? "GIA_APERTO" : ""] ?? explain(e));
    });
    // Dopo un ricaricamento il vecchio collegamento può occupare il codice per qualche secondo
    peer.on("close", () => { if (!this.isClosed) setTimeout(() => { if (!this.isClosed) void this.start(); }, 4000); });
  }

  private report(error: string) {
    this.error = error;
    this.onChange();
  }

  private welcome(link: DataConnection) {
    let key = "";
    link.on("data", (data) => {
      const message = parse<FromPlayer>(data);
      if (message?.type === "hello") {
        if (typeof message.key !== "string" || message.key.length < 16 || typeof message.name !== "string") return;
        const name = message.name.trim().slice(0, 40);
        let seat = this.table.seats.find((s) => s.key === message.key);
        if (!seat && !message.isNew) return send(link, { type: "out" });
        if (!seat && (!name || this.table.seats.length >= MAX_SEATS)) return send(link, { type: "full" });
        if (!seat) {
          seat = { id: random(12), table_id: this.table.id, player_name: name, character_id: null, key: message.key };
          this.table.seats.push(seat);
        } else if (message.isNew && name) {
          seat.player_name = name;
        }
        key = message.key;
        this.links.set(key, link);
        this.save();
        this.tell(seat);
      }
      const own = this.table.seats.find((s) => s.key === key);
      if (message?.type === "propose" && own) this.receive(own, message);
      if (message?.type === "withdraw" && own) this.change(own, { proposal: undefined });
      if (message?.type === "seen" && own) this.change(own, { answer: undefined });
      if (message?.type === "leave" && key) {
        this.table.seats = this.table.seats.filter((s) => s.key !== key);
        this.links.delete(key);
        this.save();
      }
    });
    link.on("close", () => { if (this.links.get(key) === link) this.links.delete(key); });
    link.on("error", (e) => console.warn(e));
  }

  /** Una proposta aspetta qui: non tocca la scheda finché il DM non decide. */
  private receive(seat: KeptSeat, { base, next, note }: Extract<FromPlayer, { type: "propose" }>) {
    const isNew = !seat.character_id;
    const cleanBase = isNew ? null : cleanCharacter(base);
    const cleanNext = cleanCharacter(next, { withNotes: isNew });
    if (!cleanNext || (!isNew && !cleanBase)) return;
    this.change(seat, { proposal: { id: newId(), base: cleanBase, next: cleanNext, note: typeof note === "string" ? note.slice(0, 300) : "" }, answer: undefined });
  }

  private change(seat: KeptSeat, patch: Partial<KeptSeat>) {
    Object.assign(seat, patch);
    this.save();
    this.tell(seat);
  }

  answer(seatId: string, answer: Answer, characterId?: string) {
    const seat = this.table.seats.find((s) => s.id === seatId);
    if (seat) this.change(seat, { proposal: undefined, answer, ...(characterId && { character_id: characterId }) });
  }

  /** L'unico punto da cui esce una scheda: solo quella assegnata a quel posto. */
  private tell({ key, proposal, answer, ...seat }: KeptSeat) {
    const sheet = seat.character_id ? this.sheets.get(seat.character_id) : null;
    // Appena riaperta l'app la scheda non è ancora pronta: parte tra un attimo con publish
    if (sheet === undefined) return;
    send(this.links.get(key), { type: "state", state: { seat, tableName: this.table.name, sheet, isPending: !!proposal, answer } });
  }

  private save() {
    store(TABLES_KEY, [...tables().filter((t) => t.id !== this.table.id), this.table]);
    this.onChange();
  }

  assign(seatId: string, characterId: string | null) {
    const seat = this.table.seats.find((s) => s.id === seatId);
    // Una proposta vale per il personaggio di prima
    if (seat) this.change(seat, { character_id: characterId, proposal: undefined, answer: undefined });
  }

  removeSeat(seatId: string) {
    const seat = this.table.seats.find((s) => s.id === seatId);
    if (!seat) return;
    send(this.links.get(seat.key), { type: "out" });
    this.links.delete(seat.key);
    this.table.seats = this.table.seats.filter((s) => s !== seat);
    this.save();
  }

  publish(characterId: string, sheet: PlayerSheet) {
    this.sheets.set(characterId, sheet);
    this.table.seats.filter((s) => s.character_id === characterId).forEach((s) => this.tell(s));
  }

  remove() {
    this.links.forEach((link) => send(link, { type: "out" }));
    store(TABLES_KEY, tables().filter((t) => t.id !== this.table.id));
    // Il tempo di far partire l'ultimo messaggio
    setTimeout(() => this.close(), 500);
  }

  close() {
    this.isClosed = true;
    this.timers.forEach(clearInterval);
    this.peer?.destroy();
  }
}

let host: Host | null = null;

export const dmService = {
  /** Apre il tavolo di una campagna, o ritrova quello già usato con lo stesso codice. */
  open(campaign: string, name: string): GameTable {
    const kept = tables().find((t) => t.campaign === campaign) ?? { id: random(12), code: random(8), campaign, name, seats: [] };
    const table = { ...kept, name };
    if (host?.id !== table.id) {
      host?.close();
      host = new Host(table);
    }
    return { id: table.id, name, code: table.code, campaign };
  },
  seats: () => host?.seats ?? [],
  error: () => host?.error ?? "",
  assign: (seatId: string, characterId: string | null) => host?.assign(seatId, characterId),
  removeSeat: (seatId: string) => host?.removeSeat(seatId),
  answer: (seatId: string, answer: Answer, characterId?: string) => host?.answer(seatId, answer, characterId),
  publish: (characterId: string, sheet: PlayerSheet) => host?.publish(characterId, sheet),
  watch(onChange: () => void) {
    if (host) host.onChange = onChange;
    return () => { if (host?.onChange === onChange) host.onChange = () => {}; };
  },
  pause() {
    host?.close();
    host = null;
  },
  remove() {
    host?.remove();
    host = null;
  },
};

/* ---------- Giocatore ---------- */

const ME_KEY = "d20-at-hand:player";
/** `state` è l'ultima scheda ricevuta: si legge anche se il DM ha chiuso l'app. */
type Me = { key: string; code: string; name: string; state: PlayerState | null; /** La scheda come l'ha vista l'ultima volta. */ seen?: RosterEntity };

class Guest {
  private peer: Peer | null = null;
  private link: DataConnection | undefined;
  private lastHeard = 0;
  private me = load<Me | null>(ME_KEY, null);
  private joining: { resolve: () => void; reject: (e: Error) => void } | null = null;
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | undefined;
  isLive = false;
  isOut = false;

  get state() { return this.me?.state ?? null; }
  get seen() { return this.me?.seen; }

  watch(listener: () => void) {
    this.listeners.add(listener);
    this.timer ??= setInterval(() => this.check(), 4000);
    if (this.me && !this.isLive) void this.connect(false);
    return () => { this.listeners.delete(listener); };
  }

  private changed() { this.listeners.forEach((listener) => listener()); }

  private check() {
    if (this.isLive && Date.now() - this.lastHeard > LOST_MS) this.lose();
    if (this.me?.state && !this.isLive && !this.joining) void this.connect(false);
  }

  private lose() {
    this.isLive = false;
    this.link?.close();
    this.changed();
  }

  private async connect(isNew: boolean) {
    const me = this.me;
    if (!me) return;
    // Un tentativo alla volta: il precedente si chiude
    this.peer?.destroy();
    const peer = await newPeer();
    if (this.me !== me) return peer.destroy();
    this.peer?.destroy();
    this.peer = peer;
    peer.on("error", (e) => {
      if (this.peer !== peer) return;
      console.warn(e.type);
      this.joining?.reject(new Error(e.type === "peer-unavailable" ? "TAVOLO_NON_TROVATO" : e.type));
    });
    peer.on("open", () => {
      const link = peer.connect(PREFIX + me.code, { reliable: true });
      this.link = link;
      link.on("open", () => send(link, { type: "hello", key: me.key, name: me.name, isNew }));
      link.on("data", (data) => { if (this.link === link) this.receive(parse<FromDm>(data)); });
      link.on("close", () => { if (this.link === link && this.isLive) this.lose(); });
    });
  }

  private receive(message: FromDm | null) {
    if (!message || !this.me) return;
    this.lastHeard = Date.now();
    if (message.type === "state") {
      this.me.state = message.state;
      const character = message.state.sheet?.character;
      if (character && this.me.seen?.id !== character.id) this.me.seen = character;
      store(ME_KEY, this.me);
      this.isLive = true;
      this.joining?.resolve();
      this.changed();
    }
    if (message.type === "full") this.joining?.reject(new Error("TAVOLO_PIENO"));
    if (message.type === "out") {
      this.isOut = true;
      this.forget();
    }
  }

  async join(code: string, name: string) {
    this.isOut = false;
    // La chiave resta la stessa: chi rientra ritrova il suo posto
    this.me = { key: load<string>(`${ME_KEY}-key`, "") || random(32), code: cleanCode(code), name, state: null };
    store(`${ME_KEY}-key`, this.me.key);
    try {
      await new Promise<void>((resolve, reject) => {
        this.joining = { resolve, reject };
        setTimeout(() => reject(new Error("NON_COLLEGATI")), 20000);
        this.connect(true).catch(reject);
      });
    } catch (e) {
      this.me = null;
      this.peer?.destroy();
      throw e;
    } finally {
      this.joining = null;
    }
  }

  propose(base: RosterEntity | null, next: RosterEntity, note: string) {
    send(this.link, { type: "propose", base, next, note });
  }

  withdraw() {
    send(this.link, { type: "withdraw" });
  }

  /** Ha letto la risposta del DM e le novità della scheda. */
  markSeen() {
    if (!this.me) return;
    this.me.seen = this.me.state?.sheet?.character;
    store(ME_KEY, this.me);
    if (this.me.state?.answer) send(this.link, { type: "seen" });
    this.changed();
  }

  leave() {
    send(this.link, { type: "leave" });
    this.forget();
  }

  private forget() {
    const peer = this.peer;
    this.me = null;
    this.isLive = false;
    localStorage.removeItem(ME_KEY);
    setTimeout(() => peer?.destroy(), 500);
    this.changed();
  }
}

let guest: Guest | null = null;
export const playerService = () => (guest ??= new Guest());
