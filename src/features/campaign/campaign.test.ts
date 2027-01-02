import { expect, it } from "vitest";
import type { SessionPlan } from "../session/session.reducer";
import { campaignReducer, type CampaignEntry, type CampaignState } from "./campaign.reducer";
import { findMentions, searchEntries } from "./search";

const entry = (id: string, patch: Partial<CampaignEntry> = {}): CampaignEntry => ({
  id, kind: "PNG", name: id, text: "", links: [], plans: [], ...patch,
});
const state = (...entries: CampaignEntry[]): CampaignState => ({ entries });

it("un legame vale nei due sensi e si toglie da entrambi", () => {
  const linked = campaignReducer(state(entry("a"), entry("b")), { type: "CAMPAIGN_LINK", payload: { a: "a", b: "b", linked: true } });
  expect(linked.entries.map((e) => e.links)).toEqual([["b"], ["a"]]);
  const twice = campaignReducer(linked, { type: "CAMPAIGN_LINK", payload: { a: "b", b: "a", linked: true } });
  expect(twice.entries.map((e) => e.links)).toEqual([["b"], ["a"]]);
  const off = campaignReducer(linked, { type: "CAMPAIGN_LINK", payload: { a: "b", b: "a", linked: false } });
  expect(off.entries.map((e) => e.links)).toEqual([[], []]);
});

it("eliminare una voce toglie i legami rimasti", () => {
  const next = campaignReducer(state(entry("a", { links: ["b"] }), entry("b", { links: ["a"] })), { type: "CAMPAIGN_REMOVE", payload: { id: "b" } });
  expect(next.entries).toEqual([entry("a")]);
});

it("non collega una voce a se stessa o a una che non esiste", () => {
  const start = state(entry("a"));
  expect(campaignReducer(start, { type: "CAMPAIGN_LINK", payload: { a: "a", b: "a", linked: true } })).toBe(start);
  expect(campaignReducer(start, { type: "CAMPAIGN_LINK", payload: { a: "a", b: "z", linked: true } })).toBe(start);
});

it("trova una persona da ciò che si ricorda di lei", () => {
  const entries = [
    entry("1", { name: "Porto Vecchio", kind: "Luogo", text: "Qui vive Oreste" }),
    entry("2", { name: "Oreste", text: "Mercante di stoffe, è zoppo" }),
  ];
  expect(searchEntries(entries, "mercante zoppo").map((e) => e.id)).toEqual(["2"]);
  expect(searchEntries(entries, "oreste").map((e) => e.id)).toEqual(["2", "1"]);
  expect(searchEntries(entries, "")).toBe(entries);
});

it("ritrova il nome negli avvenimenti, ma non dentro altre parole", () => {
  const events = ["Parlano con Aldo al porto", "Comprano della cialdona", "ALDO!"].map((text, i) => ({ id: `${i}`, at: i, text, important: false }));
  const plan: SessionPlan = { id: "p", name: "Serata", date: "", scenes: [{ id: "s", title: "", kind: "Altro", minutes: 0, notes: "", done: true, spent: 0, events }] };
  expect(findMentions(entry("x", { name: "Aldo" }), [plan]).map((m) => m.id)).toEqual(["2", "0"]);
});

it("tiene separati i registri delle campagne e non perde le mappe", () => {
  const map = { id: "m", name: "Cripta", campaignId: "1", isCovered: true, zones: [] };
  let s = campaignReducer({ entries: [], campaigns: [{ id: "1", name: "A" }] }, { type: "CAMPAIGN_BOOK", payload: { id: "1", patch: { notes: "uno" } } });
  s = campaignReducer(s, { type: "CAMPAIGN_BOOK", payload: { patch: { notes: "generale" } } });
  s = campaignReducer(s, { type: "CAMPAIGN_MAP", payload: map });
  s = campaignReducer(s, { type: "CAMPAIGN_MAP", payload: { ...map, name: "Cripta antica" } });
  expect(s.maps).toHaveLength(1);
  s = campaignReducer(s, { type: "CAMPAIGNS_REMOVE", payload: { id: "1" } });
  expect(s.books).toEqual({ "": { notes: "generale" } });
  expect(s.maps).toMatchObject([{ name: "Cripta antica", campaignId: undefined }]);
});
