import { describe, expect, it } from "vitest";
import type { EncounterEntity } from "../encounter/types";
import type { RosterEntity } from "../roster/types";
import { buildPlayerSheet } from "./playerSheet";

const hero: RosterEntity = {
  id: "a", type: "pc", name: "Brina", level: 3, hpMax: 20, hpCurrent: 15, abilities: { str: 8, dex: 14, con: 12, int: 16, wis: 10, cha: 10 },
  notes: "SEGRETO", secret: "SEGRETO", hook: "SEGRETO", goal: "SEGRETO", quirk: "SEGRETO", abilitiesNote: "SEGRETO", campaignId: "c",
  sheet: { xp: 900, coins: { mo: 5 }, ...({ futuro: "SEGRETO" } as object) },
};

describe("scheda per il giocatore", () => {
  it("non porta con sé le note del DM, né campi che non conosce", () => {
    const out = buildPlayerSheet(hero);
    expect(JSON.stringify(out)).not.toContain("SEGRETO");
    expect(out.character).toMatchObject({ name: "Brina", hpCurrent: 15, sheet: { xp: 900, coins: { mo: 5 } } });
    expect(out.fight).toBeUndefined();
  });

  it("in combattimento usa i valori dell'incontro", () => {
    const fighter = { id: "x", name: "Brina", type: "pc", initiative: 1, hpMax: 20, hpCurrent: 4, tempHp: 3, conditions: ["Prono"], notes: "SEGRETO" } as unknown as EncounterEntity;
    const out = buildPlayerSheet(hero, fighter);
    expect(out.character.hpCurrent).toBe(4);
    expect(out.character.sheet?.tempHp).toBe(3);
    expect(out.fight).toEqual({ conditions: ["Prono"] });
    expect(JSON.stringify(out)).not.toContain("SEGRETO");
  });
});
