import { expect, test } from "vitest";
import { loadSrd } from "../srd/srd";
import { illustrationKeys, illustrationThumbUrl } from "./illustrations";

test("ogni illustrazione ha la miniatura e corrisponde a una voce del compendio", async () => {
  const [monsters, magicItems, equipment] = await Promise.all([
    loadSrd("monsters"), loadSrd("magic-items"), loadSrd("equipment"),
  ]);
  const known = new Set([
    ...monsters.map((e) => `monsters/${e.id}`),
    ...magicItems.map((e) => `items/magic-items/${e.id}`),
    ...equipment.map((e) => `items/equipment/${e.id}`),
  ]);
  expect(illustrationKeys.length).toBeGreaterThan(0);
  for (const key of illustrationKeys) {
    expect(known, key).toContain(key);
    expect(illustrationThumbUrl(key), key).toBeTruthy();
  }
});
