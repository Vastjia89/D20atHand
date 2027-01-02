import { expect, it } from "vitest";
import type { RosterEntity } from "../roster/types";
import { campaignReducer, type CampaignState } from "./campaign.reducer";
import { initialSessionState, sessionReducer } from "../session/session.reducer";
import { canMeet, ofActive, partyOf } from "./party";

const hero = (id: string, campaignId?: string, type: RosterEntity["type"] = "pc"): RosterEntity => ({
  id, type, name: id, hpMax: 1, campaignId, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
});

it("divide i personaggi giocanti per campagna senza toccare il diario", () => {
  const entries: CampaignState["entries"] = [{ id: "v", kind: "PNG", name: "Oreste", text: "", links: [], plans: [] }];
  const people = [hero("a", "1"), hero("b", "2"), hero("c"), hero("n", undefined, "npc")];
  const ids = (s: CampaignState) => partyOf(people, s).map((p) => p.id);
  let state: CampaignState = { entries };
  expect(ids(state)).toEqual(["a", "b", "c"]);
  state = campaignReducer(state, { type: "CAMPAIGNS_SAVE", payload: { id: "1", name: "Nuovi Inizi" } });
  state = campaignReducer(state, { type: "CAMPAIGNS_USE", payload: { id: "1" } });
  expect(ids(state)).toEqual(["a"]);
  // Le modifiche al diario non perdono le campagne
  state = campaignReducer(state, { type: "CAMPAIGN_REMOVE", payload: { id: "v" } });
  expect(state).toEqual({ entries: [], campaigns: [{ id: "1", name: "Nuovi Inizi" }], activeId: "1" });
  state = campaignReducer(state, { type: "CAMPAIGNS_REMOVE", payload: { id: "1" } });
  expect(ids(state)).toEqual(["a", "b", "c"]);
});

it("diario e scalette seguono la campagna in uso", () => {
  const voice = (id: string, campaignId?: string) => ({ id, kind: "PNG" as const, name: id, text: "", links: [], plans: [], campaignId });
  const campaigns = [{ id: "1", name: "Uno" }, { id: "2", name: "Due" }];
  const state: CampaignState = { entries: [voice("a", "1"), voice("b", "2"), voice("c")], campaigns };
  const ids = (s: CampaignState) => ofActive(s.entries, s).map((e) => e.id);
  expect(ids(state)).toEqual(["a", "b", "c"]);
  expect(ids({ ...state, activeId: "2" })).toEqual(["b"]);
  expect(canMeet({ campaignId: "1" }, { campaignId: "2" })).toBe(false);
  expect(canMeet({ campaignId: "1" }, {})).toBe(true);
  // Il combattimento usa i personaggi della sessione in corso, anche se si guarda un'altra campagna
  expect(partyOf([hero("x", "1"), hero("y", "2")], { ...state, activeId: "2" }, "1").map((p) => p.id)).toEqual(["x"]);
});

it("eliminare una campagna non elimina voci e scalette", () => {
  const remove = { type: "CAMPAIGNS_REMOVE" as const, payload: { id: "1" } };
  const state: CampaignState = {
    entries: [{ id: "a", kind: "PNG", name: "A", text: "", links: [], plans: [], campaignId: "1" }], campaigns: [{ id: "1", name: "Uno" }], activeId: "1",
  };
  expect(campaignReducer(state, remove).entries[0]).toMatchObject({ id: "a", campaignId: undefined });
  const plans = [{ id: "p", name: "P", date: "", scenes: [], campaignId: "1" }, { id: "q", name: "Q", date: "", scenes: [], campaignId: "2" }];
  expect(sessionReducer({ ...initialSessionState, plans }, remove).plans.map((p) => p.campaignId)).toEqual([undefined, "2"]);
});
