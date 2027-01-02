import { expect, it } from "vitest";
import { maskOf, rectBetween, type MapZone } from "./maps";

const zone = (isOpen: boolean, x: number): MapZone => ({ id: `${x}`, name: "", isOpen, x, y: 0, w: 0.25, h: 0.5 });

it("la mappa coperta mostra solo le zone scoperte", () => {
  const zones = [zone(true, 0), zone(false, 0.5)];
  expect(maskOf({ isCovered: true, zones }, 100, 100)).toEqual({ open: [[0, 0, 25, 50]], hidden: [[50, 0, 25, 50]] });
  expect(maskOf({ isCovered: true, zones: [] }, 100, 100)).toEqual({ open: [], hidden: [] });
  expect(maskOf({ isCovered: false, zones }, 100, 100).open).toEqual([[0, 0, 100, 100]]);
});

it("arrotonda a favore del segreto", () => {
  const [x, , w] = maskOf({ isCovered: false, zones: [zone(false, 0.333)] }, 10, 10).hidden[0];
  expect([x, x + w]).toEqual([3, 6]);
  const [ox, , ow] = maskOf({ isCovered: true, zones: [zone(true, 0.333)] }, 10, 10).open[0];
  expect([ox, ox + ow]).toEqual([4, 5]);
});

it("disegna in ogni verso, senza uscire dalla mappa", () => {
  expect(rectBetween({ x: 0.5, y: 0.5 }, { x: -1, y: 0.25 })).toEqual({ x: 0, y: 0.25, w: 0.5, h: 0.25 });
  expect(rectBetween({ x: 0.5, y: 0.5 }, { x: 0.501, y: 0.9 })).toBeNull();
});
