import { describe, expect, it } from "vitest";
import { qrCode } from "./qr";

describe("QR del tavolo", () => {
  it("è un quadrato 37 × 37 con i tre riferimenti agli angoli", () => {
    const grid = qrCode("https://example.com/?tavolo=ABCD2345")!;
    expect(grid).toHaveLength(37);
    expect(grid.every((row) => row.length === 37 && row.every((cell) => typeof cell === "boolean"))).toBe(true);
    for (const [y, x] of [[3, 3], [3, 33], [33, 3]]) expect(grid[y][x]).toBe(true);
  });

  it("rifiuta un testo troppo lungo", () => {
    expect(qrCode("a".repeat(106))).not.toBeNull();
    expect(qrCode("a".repeat(107))).toBeNull();
  });
});
