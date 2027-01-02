import { expect, it } from "vitest";
import type { ActiveEncounter, EncounterEntity } from "../encounter/types";
import { buildPlayerView } from "./playerView";
import { initialScreenState } from "./screen.reducer";

const entity = (patch: Partial<EncounterEntity>): EncounterEntity => ({
  id: "x", name: "x", type: "monster", initiative: 1, hpCurrent: 137, hpMax: 256, conditions: [], ...patch,
});
const fight: ActiveEncounter = {
  round: 2, activeIndex: 1, isCombatActive: true, log: [{ n: 1, round: 1, text: "SEGRETO-registro" }],
  entities: [
    entity({ id: "eroe", name: "Brina", type: "pc", hpCurrent: 9, hpMax: 12, notes: "SEGRETO-nota" }),
    entity({ id: "vamp", name: "Strahd", number: 1, notes: "SEGRETO-nota", conditions: ["Prono"], ac: 16, legendaryUsed: 1 }),
    entity({ id: "spia", name: "Assassino in agguato", hidden: true }),
  ],
};
const screen = { ...initialScreenState, isOn: true, mode: "fight" as const };

it("non svela nomi, punti ferita, note o creature nascoste", () => {
  const view = buildPlayerView(screen, fight, () => undefined);
  const sent = JSON.stringify(view);
  for (const secret of ["Strahd", "137", "256", "SEGRETO", "agguato", "spia", "legendary"]) expect(sent).not.toContain(secret);
  expect(view).toMatchObject({
    mode: "fight", round: 2,
    rows: [{ name: "Brina", hp: { current: 9, max: 12 } }, { name: "Creatura 1", isActive: true, conditions: ["Prono"] }],
  });
});

it("se agisce una creatura nascosta, nessuno risulta di turno", () => {
  const view = buildPlayerView(screen, { ...fight, activeIndex: 2 }, () => undefined);
  expect(view.mode === "fight" && view.rows.some((r) => r.isActive)).toBe(false);
});

it("mostra i nomi dei mostri solo se il Master lo decide", () => {
  const view = buildPlayerView({ ...screen, showMonsterNames: true }, fight, () => undefined);
  expect(JSON.stringify(view)).toContain("Strahd");
});

it("senza nulla da mostrare resta il logo", () => {
  expect(buildPlayerView(initialScreenState, fight, () => undefined)).toEqual({ mode: "logo" });
  expect(buildPlayerView({ ...screen, mode: "text", text: " " }, fight, () => undefined)).toEqual({ mode: "logo" });
  expect(buildPlayerView({ ...screen, mode: "image" }, fight, () => undefined)).toEqual({ mode: "logo" });
});
