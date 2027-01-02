import { expect, it } from "vitest";
import { nextPlan } from "./nextPlan";
import type { SessionPlan } from "./session.reducer";

const plan = (id: string, date: string, done = false): SessionPlan => ({
  id, name: id, date, scenes: [{ id: "s", title: "", kind: "Altro", minutes: 0, notes: "", done, spent: 0 }],
});

it("propone la prossima serata in calendario, poi la più nuova non finita", () => {
  const today = "2026-03-10";
  expect(nextPlan([plan("poi", "2026-03-20"), plan("oggi", today), plan("ieri", "2026-03-09")], today)?.id).toBe("oggi");
  expect(nextPlan([plan("finita", "2026-03-12", true), plan("senza data", ""), plan("vecchia", "2026-01-01")], today)?.id).toBe("senza data");
  expect(nextPlan([plan("finita", today, true)], today)).toBeUndefined();
});
