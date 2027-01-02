import { expect, it } from "vitest";
import { peopleOf } from "../bonds/bonds";
import type { CampaignState } from "../campaign/campaign.reducer";
import { initialSessionState, sessionReducer, type SessionState } from "../session/session.reducer";
import { agoText, momentsOf } from "./timeline";

const scene = { id: "s", title: "", kind: "Altro", minutes: 0, notes: "", done: true, spent: 0 };
const session: SessionState = { ...initialSessionState, plans: [{ id: "p", name: "Prima", date: "", scenes: [{ ...scene, events: [
  { id: "e2", at: 20, text: "Aldo scappa", important: false, day: 3 }, { id: "e1", at: 10, text: "Rissa", important: false, day: 3, who: ["a"] }, { id: "e3", at: 5, text: "Caldo torrido", important: false }] }] }] };
const campaign: CampaignState = {
  entries: [{ id: "a", kind: "PNG", name: "Aldo", text: "", links: [], plans: [] }, { id: "b", kind: "PNG", name: "Bea", text: "", links: [], plans: [] }],
  bonds: [{ id: "x", from: "a", to: "b", isMutual: false, secret: true, steps: [{ label: "amico di", tone: "alleato" }, { day: 5, label: "tradisce", tone: "nemico" }] }],
  books: { "": { calendar: { day: 4, events: [{ id: "c", day: 1, text: "Partenza" }] }, past: [{ id: "g", n: 2, unit: "mesi", text: "Peste" }, { id: "h", n: 20, unit: "anni", text: "Guerra" }] } },
};
const moments = (s: SessionState) => momentsOf({ campaign, session: s }, peopleOf({ campaign, roster: { entities: [] } as never }));

it("mette in ordine fatti passati, calendario, sessioni e legami cambiati", () => {
  const list = moments(session);
  expect(list.map((m) => m.id)).toEqual(["h", "g", "c", "e1", "e2", "x-5", "e3"]);
  expect(list.find((m) => m.id === "x-5")).toMatchObject({ text: "Aldo → Bea: tradisce", secret: true, who: ["a", "b"] });
  expect([agoText({ n: 1, unit: "anni" }), agoText({ n: 2, unit: "mesi" })]).toEqual(["1 anno prima della campagna", "2 mesi prima della campagna"]);
});

it("riconosce chi è nominato, se il Master non ha scelto le persone", () => {
  expect(moments(session).filter((m) => m.who.includes("a")).map((m) => m.id)).toEqual(["e1", "e2", "x-5"]);
});

it("dà il giorno solo agli avvenimenti che non lo hanno", () => {
  const next = sessionReducer(session, { type: "SESSION_EVENTS_DAY", payload: { planId: "p", day: 9 } });
  expect(next.plans[0].scenes[0].events?.map((e) => e.day)).toEqual([3, 3, 9]);
  const edited = sessionReducer(next, { type: "SESSION_EVENT_EDIT", payload: { planId: "p", eventId: "e3", changes: { day: 2, who: ["b"] } } });
  expect(edited.plans[0].scenes[0].events?.[2]).toMatchObject({ day: 2, who: ["b"], text: "Caldo torrido" });
});
