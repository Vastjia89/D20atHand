import { describe, expect, it } from "vitest";
import type { RosterEntity } from "../roster/types";
import { cleanCharacter } from "./cleanCharacter";
import { applyProposal, changesBetween, newCharacter } from "./proposal";

const names = { spells: null, equipment: null };
const hero: RosterEntity = {
  id: "a", type: "pc", name: "Brina", level: 3, className: "Mago", race: "Elfo", hpMax: 20, hpCurrent: 15, ac: 12, speed: { walk: 30 }, initiativeBonus: 2,
  abilities: { str: 8, dex: 14, con: 12, int: 16, wis: 10, cha: 10 }, notes: "SEGRETO", campaignId: "c",
  sheet: { xp: 900, coins: { mo: 10 }, spells: [{ id: "luce" }, { id: "scudo", prepared: true }], items: [{ id: "1", name: "Corda", quantity: 1 }, { id: "2", name: "Torcia", quantity: 5 }] },
};
const base = cleanCharacter(hero)!;
const propose = (next: RosterEntity) => ({ id: "p", base, next, note: "" });

describe("proposte del giocatore", () => {
  it("senza differenze non cambia niente", () => {
    expect(applyProposal(hero, propose(base))).toEqual(hero);
  });

  it("applica solo ciò che ha cambiato il giocatore, e tiene le correzioni fatte intanto dal DM", () => {
    const next: RosterEntity = { ...base, background: "Accolito", hpMax: 25, hpCurrent: 20, sheet: {
      ...base.sheet, coins: { mo: 4 }, spells: [{ id: "scudo" }, { id: "volare" }], items: [{ id: "2", name: "Torcia", quantity: 3 }, { id: "9", name: "Spada", quantity: 1 }],
    } };
    const now: RosterEntity = { ...hero, alignment: "Neutrale", hpCurrent: 10, sheet: { ...hero.sheet, xp: 1200, coins: { mo: 60 }, items: [...hero.sheet!.items!, { id: "3", name: "Anello", quantity: 1 }] } };
    const out = applyProposal(now, propose(next));
    expect(out).toMatchObject({ background: "Accolito", alignment: "Neutrale", hpMax: 25, hpCurrent: 15, notes: "SEGRETO", campaignId: "c" });
    expect(out.sheet!.xp).toBe(1200);
    expect(out.sheet!.coins!.mo).toBe(54);
    expect(out.sheet!.spells).toEqual([{ id: "scudo" }, { id: "volare" }]);
    expect(out.sheet!.items!.map((i) => [i.name, i.quantity])).toEqual([["Torcia", 3], ["Anello", 1], ["Spada", 1]]);
  });

  it("mostra ogni campo che può cambiare", () => {
    const s = base.sheet!;
    const edits: Array<Partial<RosterEntity>> = [
      { name: "X" }, { level: 4 }, { className: "Bardo" }, { race: "Nano" }, { background: "X" }, { alignment: "X" }, { hpMax: 30 }, { hpCurrent: 1 }, { ac: 19 }, { initiativeBonus: 9 },
      { speed: { walk: 60 } }, { speed: { walk: 30, fly: 60 } }, ...(["str", "dex", "con", "int", "wis", "cha"] as const).map((k) => ({ abilities: { ...base.abilities, [k]: 20 } })),
      ...([{ player: "X" }, { subrace: "X" }, { subclass: "X" }, { multiclass: [{ className: "Ladro", level: 1 }] }, { saves: ["str"] }, { skills: { Arcano: 2 } }, { fightingStyle: "X" }, { languages: "X" },
        { proficiencies: "X" }, { xp: 1 }, { inspiration: true }, { exhaustion: 1 }, { tempHp: 5 }, { hitDiceSpent: 1 }, { otherDiceSpent: { 8: 1 } }, { slotsSpent: [1] }, { pactSpent: 1 }, { spent: { Ira: 1 } },
        { resources: [{ id: "r", name: "X", max: 1, spent: 0, rest: "breve" }] }, { spells: [] }, { spells: [{ id: "luce", always: true }, { id: "scudo", prepared: true }] }, { items: [] },
        { items: [{ ...s.items![0], equipped: true }, s.items![1]] }, { coins: { mo: 11 } }] as Array<RosterEntity["sheet"]>).map((patch) => ({ sheet: { ...s, ...patch } })),
    ];
    for (const edit of edits) expect(changesBetween(base, { ...base, ...edit }, names), JSON.stringify(edit)).not.toEqual([]);
    expect(changesBetween(base, base, names)).toEqual([]);
  });

  it("legge una scheda ostile senza rompersi", () => {
    expect(cleanCharacter(null)).toBeNull();
    expect(cleanCharacter({ name: 3 })).toBeNull();
    const out = cleanCharacter({
      name: " Mallory ", type: "npc", level: 999, hpMax: "tanti", abilities: { str: 900 }, notes: "no", secret: "no", campaignId: "no",
      sheet: { skills: { Arcano: 7, Furtività: 2, finta: 1 }, items: [null, { id: "1", name: "X", quantity: -4, srd: { file: "../x", id: "y" } }], spells: "no", coins: { mo: -5, xx: 9 }, saves: ["str", "boh"], altro: 1 },
    })!;
    expect(out).toMatchObject({ name: "Mallory", type: "pc", level: 20, hpMax: 1, abilities: { str: 30, dex: 10 }, sheet: { skills: { Furtività: 2 }, items: [{ id: "1", name: "X", quantity: 1 }], coins: { mo: 0 }, saves: ["str"] } });
    expect(Object.keys(out)).not.toEqual(expect.arrayContaining(["notes"]));
    expect(JSON.stringify(out)).not.toMatch(/secret|campaignId|altro|finta|\.\./);
  });

  it("un personaggio nuovo entra con un identificativo del DM", () => {
    const out = newCharacter(cleanCharacter({ ...hero, notes: "La mia storia" }, { withNotes: true })!, "Marco", "c");
    expect(out.id).not.toBe("a");
    expect(out).toMatchObject({ notes: "La mia storia", campaignId: "c", sheet: { player: "Marco" } });
  });
});
