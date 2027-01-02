import { expect, it } from "vitest";
import { dailyKm, dueText, forcedMarch, fromToday, tripDays, type Trip } from "./calendar";

const trip = (patch: Partial<Trip> = {}): Trip => ({ km: 100, pace: "normale", hours: 8, isDifficult: false, ...patch });

it("segue la tabella ufficiale del passo di viaggio", () => {
  expect(["veloce", "normale", "lento"].map((pace) => dailyKm(trip({ pace: pace as Trip["pace"] })))).toEqual([45, 36, 27]);
  expect(dailyKm(trip({ isDifficult: true }))).toBe(18);
  expect(dailyKm(trip({ hours: 10 }))).toBe(45);
  expect(dailyKm(trip({ hours: 4 }))).toBe(18);
  expect([36, 37, 72, 0].map((km) => tripDays(trip({ km })))).toEqual([1, 2, 2, 0]);
  // CD 10 + 1 per ogni ora oltre l'ottava
  expect(forcedMarch(8)).toEqual([]);
  expect(forcedMarch(11)).toEqual([11, 12, 13]);
});

it("dice quanto manca", () => {
  expect([5, 6, 8, 4, 2].map((d) => fromToday(d, 5))).toEqual(["oggi", "domani", "tra 3 giorni", "ieri", "3 giorni fa"]);
  expect([dueText(5, 5), dueText(3, 5)]).toEqual(["scade oggi", "scaduta 2 giorni fa"]);
});
