import { describe, expect, it } from "vitest";
import type { RosterEntity } from "../roster/types";
import type { SessionPlan } from "../session/session.reducer";
import type { CampaignEntry, CampaignState } from "./campaign.reducer";
import { doubtsOf, mergeNpcs } from "./npc";

const abilities = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
const sheet = (id: string, name: string, more: Partial<RosterEntity> = {}): RosterEntity => ({ id, type: "npc", name, hpMax: 9, ac: 10, abilities, ...more });
const entry = (id: string, name: string, more: Partial<CampaignEntry> = {}): CampaignEntry => ({ id, kind: "PNG", name, text: "", links: [], plans: [], ...more });
const merge = (roster: RosterEntity[], entries: CampaignEntry[], more: { images?: Record<string, string>; plans?: SessionPlan[]; campaign?: Partial<CampaignState> } = {}) =>
  mergeNpcs({ roster, campaign: { entries, ...more.campaign }, images: more.images ?? {}, plans: more.plans ?? [] }, 1);

describe("unione dei PNG", () => {
  it("non tocca nulla se non ci sono PNG da riunire", () => {
    expect(merge([sheet("a", "Brina", { type: "pc" }), sheet("m", "Lupo", { type: "mob" })], [entry("e", "Aldo")])).toBeNull();
  });

  it("riunisce una voce e la sua scheda senza perdere note, nome e ruolo", () => {
    const out = merge([sheet("s", "Re Aldric III", { role: "re", notes: "È un impostore" })], [entry("e", "Aldric", { rosterId: "s", secret: "Ha paura", text: "Alto" })])!;
    expect(out.campaign.entries).toHaveLength(1);
    expect(out.campaign.entries[0]).toMatchObject({ id: "e", name: "Aldric", role: "re", text: "Alto", secret: "Ha paura\n\nNome sulla scheda: Re Aldric III\n\nÈ un impostore" });
    expect(out.roster[0]).toMatchObject({ id: "s", name: "Aldric", role: "re", notes: undefined, hpMax: 9 });
  });

  it("crea la voce di chi aveva solo la scheda, nella campagna delle sue scene", () => {
    const plans = [{ id: "p", name: "", date: "", campaignId: "c1", scenes: [{ cast: [{ id: "x", name: "Oreste", count: 1, source: { rosterId: "s" } }] }] }] as unknown as SessionPlan[];
    const out = merge([sheet("s", "Oreste", { notes: "Spia" })], [], { plans })!;
    expect(out.campaign.entries[0]).toMatchObject({ id: "s", rosterId: "s", name: "Oreste", secret: "Spia", campaignId: "c1" });
    expect(out.campaign.npcMerge).toEqual({ at: 1, linked: 0, created: 1 });
  });

  it("la seconda volta non c'è più niente da fare", () => {
    const out = merge([sheet("s", "Oreste", { notes: "Spia", role: "oste" }), sheet("t", "Vera")], [entry("e", "Vecchia Vera", { rosterId: "t" })])!;
    expect(merge(out.roster, out.campaign.entries)).toBeNull();
  });

  it("con lo stesso nome ma senza collegamento chiede, e non decide", () => {
    const roster = [sheet("s", "Oreste")];
    const entries = [entry("e", "oreste")];
    expect(merge(roster, entries)).toBeNull();
    expect(doubtsOf(roster, entries)).toEqual([{ sheet: roster[0], entry: entries[0] }]);
  });

  it("due voci sulla stessa scheda ricevono ognuna i propri valori", () => {
    const out = merge([sheet("s", "Oreste")], [entry("a", "Oreste", { rosterId: "s" }), entry("b", "Il Corvo", { rosterId: "s" })], { images: { "roster/s": "foto" } })!;
    expect(out.roster.map((r) => [r.id, r.name])).toEqual([["s", "Oreste"], ["b", "Il Corvo"]]);
    expect(out.images).toEqual({ "roster/b": "foto" });
    expect(merge(out.roster, out.campaign.entries, { images: { "roster/s": "foto", ...out.images } })).toBeNull();
  });

  it("porta sulla scheda l'immagine del diario solo se manca", () => {
    const of = (images: Record<string, string>) => merge([sheet("s", "A", { role: "x" })], [entry("e", "A", { rosterId: "s" })], { images })!.images;
    expect(of({ "campaign/e": "foto" })).toEqual({ "roster/s": "foto" });
    expect(of({ "campaign/e": "foto", "roster/s": "altra" })).toEqual({});
  });

  it("rispetta chi è tornato indietro", () => {
    expect(merge([sheet("s", "Oreste")], [], { campaign: { npcMerge: "off" } })).toBeNull();
  });
});
