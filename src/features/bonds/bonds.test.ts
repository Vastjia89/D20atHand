import { expect, it } from "vitest";
import { campaignReducer, initialCampaignState, type Bond, type CampaignEntry, type CampaignState } from "../campaign/campaign.reducer";
import { NODE, focusLayout, fullLayout, linesOf, peopleOf, stepAt, type Point } from "./bonds";

const entry = (id: string, x: Partial<CampaignEntry> = {}): CampaignEntry => ({ id, kind: "PNG", name: id, text: "", links: [], plans: [], ...x });
const bond = (id: string, from: string, to: string, x: Partial<Bond> = {}): Bond => ({ id, from, to, isMutual: false, steps: [{ label: id, tone: "altro" }], ...x });
const people = (campaign: CampaignState) => peopleOf({ campaign, roster: { entities: [] } as never });

it("il legame cambia dal giorno indicato", () => {
  const b = bond("x", "a", "b", { steps: [{ day: 12, label: "nemico", tone: "nemico" }, { label: "amico", tone: "alleato" }] });
  expect([1, 11, 12, 40].map((d) => stepAt(b, d).label)).toEqual(["amico", "amico", "nemico", "nemico"]);
  expect(stepAt(bond("y", "a", "b", { steps: [{ day: 9, label: "futuro", tone: "altro" }] }), 1).label).toBe("futuro");
});

it("tiene nascosti i segreti e mostra i collegamenti del diario senza nome", () => {
  const state: CampaignState = { entries: [entry("a", { links: ["b", "m"] }), entry("b", { links: ["a"] }), entry("c"), entry("m", { kind: "Missione", links: ["a"] })],
    bonds: [bond("s", "a", "b", { secret: true }), bond("t", "b", "c"), bond("perso", "a", "nessuno")] };
  expect(linesOf(state, people(state), false).map((l) => l.key)).toEqual(["t", "a|b"]);
  expect(linesOf(state, people(state), true).map((l) => l.key)).toEqual(["s", "t"]);
});

it("salva, corregge e toglie i legami, anche con chi viene eliminato", () => {
  let state: CampaignState = { ...initialCampaignState, entries: [entry("a"), entry("b")] };
  state = campaignReducer(state, { type: "BOND_SAVE", payload: bond("1", "a", "b") });
  state = campaignReducer(state, { type: "BOND_SAVE", payload: bond("1", "a", "b", { isMutual: true }) });
  state = campaignReducer(state, { type: "BOND_SAVE", payload: bond("2", "b", "pg") });
  expect(state.bonds?.map((b) => b.isMutual)).toEqual([true, false]);
  expect(campaignReducer(state, { type: "BOND_REMOVE", payload: { id: "1" } }).bonds).toHaveLength(1);
  expect(campaignReducer(state, { type: "CAMPAIGN_REMOVE", payload: { id: "a" } }).bonds?.map((b) => b.id)).toEqual(["2"]);
});

const isTidy = (points: Point[], w: number, h: number) =>
  points.every((p, i) => p.x >= NODE.w / 2 - 1 && p.x <= w - NODE.w / 2 + 1 && p.y >= NODE.h / 2 - 1 && p.y <= h - NODE.h / 2 + 1 &&
    points.slice(i + 1).every((q) => Math.abs(p.x - q.x) >= NODE.w - 2 || Math.abs(p.y - q.y) >= NODE.h - 2));

it.each([310, 700, 1200])("i nodi non si coprono mai, larghezza %i", (w) => {
  for (let n = 1; n <= 40; n++) {
    const ids = Array.from({ length: n }, (_, i) => `${i}`);
    const pairs = ids.slice(1).map((id, i): [string, string] => [id, `${Math.floor(i / 3)}`]);
    const focus = focusLayout(n, w);
    const full = fullLayout(ids, pairs, w);
    expect(isTidy(focus.points, w, focus.height), `intorno ${n}`).toBe(true);
    expect(isTidy(full.points, w, full.height), `tutti ${n}`).toBe(true);
  }
});
