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

it("rifiuta file estranei, vecchi o danneggiati", () => {
  expect(() => parseBackup("non json")).toThrow("leggibile");
  expect(() => parseBackup("{}")).toThrow("non è una copia");
  expect(() => parseBackup(JSON.stringify({ ...valid, version: 2 }))).toThrow("versione");
  expect(() => parseBackup(JSON.stringify({ ...valid, roster: [{ name: "senza id" }] }))).toThrow("danneggiata");
});
