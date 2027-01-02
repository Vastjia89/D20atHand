import { expect, it } from "vitest";
import { parseBackup } from "./backup";

const valid = {
  app: "d20-at-hand", version: 1, createdAt: "", roster: [{ id: "1", name: "Brina" }], customMonsters: [],
  encounterTemplates: [], activeEncounter: null, favorites: ["spells/fireball"], recentItems: [], sessionNotes: "ciao",
};

it("accetta una copia valida", () => {
  expect(parseBackup(JSON.stringify(valid))).toEqual(valid);
});

it("accetta immagini incluse nel file, non indirizzi esterni", () => {
  const withImage = (image: string) => JSON.stringify({ ...valid, images: { "monsters/goblin": image } });
  expect(parseBackup(withImage("data:image/webp;base64,AAAA")).images).toHaveProperty("monsters/goblin");
  expect(() => parseBackup(withImage("https://example.com/a.png"))).toThrow("danneggiata");
});

it("accetta le scalette e rifiuta quelle rovinate", () => {
  const scene = { id: "s", title: "Taverna", kind: "Altro", minutes: 20, notes: "", done: false, spent: 0 };
  const withScene = (s: object) => JSON.stringify({ ...valid, session: { plans: [{ id: "p", name: "Serata", date: "", scenes: [s] }], live: null, timers: [] } });
  expect(parseBackup(withScene(scene)).session?.plans[0].scenes).toEqual([scene]);
  expect(() => parseBackup(withScene({ ...scene, minutes: "venti" }))).toThrow("danneggiata");
  const event = { id: "e", at: 1, text: "Rubano la spada", important: true };
  expect(parseBackup(withScene({ ...scene, events: [event] })).session?.plans[0].scenes[0].events).toEqual([event]);
  expect(() => parseBackup(withScene({ ...scene, events: ["testo"] }))).toThrow("danneggiata");
  const member = { id: "m", name: "Goblin", count: 2, source: { srdId: "goblin" } };
  expect(parseBackup(withScene({ ...scene, cast: [member] })).session?.plans[0].scenes[0].cast).toEqual([member]);
  expect(() => parseBackup(withScene({ ...scene, cast: [{ ...member, source: null }] }))).toThrow("danneggiata");
});

it("conserva il segreto del Master", () => {
  const withSecret = (secret: unknown) =>
    JSON.stringify({ ...valid, session: { plans: [{ id: "p", name: "Serata", date: "", scenes: [], secret }], live: null, timers: [] } });
  expect(parseBackup(withSecret("Il re è un impostore")).session?.plans[0].secret).toBe("Il re è un impostore");
  expect(() => parseBackup(withSecret(3))).toThrow("danneggiata");
});

it("accetta il diario e rifiuta quello rovinato", () => {
  const entry = { id: "e", kind: "PNG", name: "Oreste", text: "Mercante", secret: "È una spia", links: [], plans: [] };
  const withEntry = (e: object) => JSON.stringify({ ...valid, campaign: { entries: [e] } });
  expect(parseBackup(withEntry(entry)).campaign?.entries).toEqual([entry]);
  expect(parseBackup(withEntry({ ...entry, campaignId: "1" })).campaign?.entries[0].campaignId).toBe("1");
  for (const broken of [{ links: [3] }, { campaignId: 1 }]) {
    expect(() => parseBackup(withEntry({ ...entry, ...broken }))).toThrow("danneggiata");
  }
});

it("accetta le schede vecchie e nuove e rifiuta quelle rovinate", () => {
  const withSheet = (sheet?: unknown) => JSON.stringify({ ...valid, roster: [{ id: "p", name: "Brina", sheet }] });
  expect(parseBackup(withSheet()).roster).toHaveLength(1);
  const sheet = { xp: 300, skills: { Furtività: 2 }, slotsSpent: [1], spells: [{ id: "dardo" }], items: [{ id: "i", name: "Corda", quantity: 1 }] };
  expect(parseBackup(withSheet(sheet)).roster[0].sheet).toEqual(sheet);
  for (const broken of [3, { slotsSpent: ["1"] }, { items: "corda" }, { spells: [null] }]) {
    expect(() => parseBackup(withSheet(broken))).toThrow("danneggiata");
  }
});

it("rifiuta file estranei, vecchi o danneggiati", () => {
  expect(() => parseBackup("non json")).toThrow("leggibile");
  expect(() => parseBackup("{}")).toThrow("non è una copia");
  expect(() => parseBackup(JSON.stringify({ ...valid, version: 2 }))).toThrow("versione");
  expect(() => parseBackup(JSON.stringify({ ...valid, roster: [{ name: "senza id" }] }))).toThrow("danneggiata");
});

it("accetta bottino, calendario, mappe e multiclasse, e rifiuta quelli rovinati", () => {
  const withCampaign = (extra: object) => JSON.stringify({ ...valid, campaign: { entries: [], ...extra } });
  const books = { "": { notes: "ciao", loot: { coins: { mo: 3 }, items: [{ id: "i", name: "Gemma", quantity: 1 }] }, calendar: { day: 4, events: [{ id: "e", day: 2, text: "Partenza" }] } } };
  const map = { id: "m", name: "Cripta", isCovered: true, zones: [{ id: "z", name: "Atrio", isOpen: false, x: 0, y: 0, w: 1, h: 0.5 }] };
  expect(parseBackup(withCampaign({ books, maps: [map] })).campaign).toEqual({ entries: [], books, maps: [map] });
  const past = [{ id: "p", n: 20, unit: "anni", text: "La guerra", who: ["a"] }];
  const bond = { id: "b", from: "a", to: "c", isMutual: false, steps: [{ day: 3, label: "spia", tone: "nemico" }] };
  expect(parseBackup(withCampaign({ books: { "": { past } }, bonds: [bond] })).campaign?.bonds).toEqual([bond]);
  for (const broken of [{ books: { "": { loot: { coins: {} } } } }, { books: { "": { calendar: { day: "4", events: [] } } } }, { maps: [{ ...map, zones: [{}] }] }, { bonds: [{ ...bond, steps: [] }] }, { bonds: [{ ...bond, steps: [{ label: "x", tone: "boh" }] }] }, { books: { "": { past: [{ ...past[0], unit: "secoli" }] } } }]) {
    expect(() => parseBackup(withCampaign(broken))).toThrow("danneggiata");
  }
  const withSheet = (sheet: object) => JSON.stringify({ ...valid, roster: [{ id: "p", name: "Brina", sheet }] });
  expect(parseBackup(withSheet({ multiclass: [{ className: "Mago", level: 2 }] })).roster).toHaveLength(1);
  expect(() => parseBackup(withSheet({ multiclass: [{ className: "Mago", level: 0 }] }))).toThrow("danneggiata");
});
