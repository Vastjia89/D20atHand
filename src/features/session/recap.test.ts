import { expect, it } from "vitest";
import { buildRecap } from "./recap";
import { MINUTE, type SessionPlan } from "./session.reducer";

const at = new Date(2026, 11, 29, 21, 5).getTime();
const scene = { kind: "Altro", minutes: 20, notes: "APPUNTI", done: false, spent: 0 };
const plan: SessionPlan = {
  id: "p", name: "Nuovi Inizi", date: "2026-12-29", secret: "SEGRETO",
  scenes: [
    { ...scene, id: "a", title: "L'arrivo", done: true, spent: 25 * MINUTE, events: [
      { id: "1", at, text: "Entrano in città", important: false },
      { id: "2", at, text: "Rubano la spada", important: true },
    ] },
    { ...scene, id: "b", title: "La fuga", done: true },
    { ...scene, id: "c", title: "Non giocata" },
  ],
};

it("racconta le scene giocate, senza appunti né segreto", () => {
  expect(buildRecap(plan, false)).toBe(
    "Nuovi Inizi, 29/12/2026\n\nL'arrivo (25 min)\n- 21:05 Entrano in città\n- 21:05 ★ Rubano la spada\n\nLa fuga");
});

it("può tenere solo gli avvenimenti importanti", () => {
  expect(buildRecap(plan, true)).toBe("Nuovi Inizi, 29/12/2026\n\nL'arrivo (25 min)\n- 21:05 ★ Rubano la spada");
  expect(buildRecap({ ...plan, scenes: plan.scenes.slice(1) }, true)).toBe("");
});
