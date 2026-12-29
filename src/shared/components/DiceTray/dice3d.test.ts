import { expect, it } from "vitest";
import { apply, getSolid, restingMatrix } from "./dice3d";

it.each([4, 6, 8, 10, 12, 20])("il d%i ha tutte le facce e si ferma sul numero tirato", (sides) => {
  const solid = getSolid(sides);
  if (!solid) throw new Error("solido mancante");
  expect(solid.faces).toHaveLength(sides);
  expect([...solid.results.keys()].sort((a, b) => a - b)).toEqual(Array.from({ length: sides }, (_, i) => i + 1));

  for (let value = 1; value <= sides; value++) {
    const matrix = restingMatrix(solid, sides, value, 0.2);
    // Chi guarda verso l'osservatore più di tutti gli altri è proprio il risultato.
    const facing = [...solid.results].map(([v, r]) => ({ v, z: apply(matrix, r.top)[2] }));
    expect(facing.reduce((a, b) => (b.z > a.z ? b : a)).v).toBe(value);
    if (sides !== 4) {
      const face = solid.faces.find((f) => f.normal === solid.results.get(value)?.top);
      expect(face?.labels.map((l) => parseInt(l.text, 10))).toEqual([value]);
    }
  }
});

it("le facce opposte sommano sempre al numero di facce più uno", () => {
  for (const sides of [6, 8, 10, 12, 20]) {
    const results = [...(getSolid(sides)?.results ?? [])];
    for (const [value, { top }] of results) {
      const opposite = results.find(([, r]) => r.top.every((c, i) => Math.abs(c + top[i]) < 1e-6));
      expect(opposite?.[0]).toBe(sides + 1 - value);
    }
  }
});

it("un dado sconosciuto non ha un modello", () => {
  expect(getSolid(7)).toBeNull();
});
