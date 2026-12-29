import { expect, test } from "vitest";
import { loadSrd, type SrdFile } from "../srd/srd";
import { CHARACTER_ICON, DEFAULT_MONSTER_ICON, iconUrl, monsterIcon, srdIcon } from "./srdIcons";

const FILES: SrdFile[] = ["monsters", "equipment", "magic-items", "weapon-properties"];

test.each(FILES)("%s: ogni voce ha un'icona esistente", async (file) => {
  for (const entry of await loadSrd(file)) {
    expect(iconUrl(srdIcon(file, entry) ?? ""), entry.name).toBeTruthy();
  }
});

test("icone di riserva e tipi scritti dall'utente", () => {
  expect(iconUrl(CHARACTER_ICON)).toBeTruthy();
  expect(iconUrl(DEFAULT_MONSTER_ICON)).toBeTruthy();
  expect(monsterIcon("drago antico")).toBe("dragon-head");
  expect(monsterIcon("qualcosa")).toBeUndefined();
});
