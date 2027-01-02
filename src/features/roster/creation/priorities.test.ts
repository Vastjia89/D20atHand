import { expect, it } from "vitest";
import { SRD_CLASSES } from "../../../shared/srd/srd";
import { PRIORITIES, RANKS, rankOf } from "./priorities";

it("ogni classe ha la sua gerarchia, senza doppioni", () => {
  expect(Object.keys(PRIORITIES).sort()).toEqual([...SRD_CLASSES].sort());
  for (const [name, p] of Object.entries(PRIORITIES)) {
    const all = RANKS.flatMap((r) => p[r]);
    expect(new Set(all).size, name).toBe(all.length);
    for (const r of RANKS) expect(p[r].length, `${name} ${r}`).toBeGreaterThan(0);
  }
  expect([rankOf("Mago", "int"), rankOf("Mago", "wis"), rankOf("", "int")]).toEqual(["Primaria", undefined, undefined]);
});
