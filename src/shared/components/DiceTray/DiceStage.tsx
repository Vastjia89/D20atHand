import { useEffect, useRef } from "react";
import { drawAura, drawDie, getSolid, restingMatrix, rollingMatrix } from "./dice3d";
import type { Vec } from "./dice3d";
import { playHits, playOutcome } from "./diceSound";
import type { RollResult } from "./dice.types";
import logoUrl from "./logo-dado.webp";

const logo = new Image();
logo.src = logoUrl;

type Props = {
  roll: RollResult;
  sides: number;
  color: string;
  /** Un 20 o un 1 naturale che ha un effetto secondo le regole. */
  special: "critical" | "failure" | null;
  muted: boolean;
  onSettled: (id: string) => void;
};

const DURATION = 1.35;
/** Quanto dura l'effetto di un critico o di un fallimento dopo l'arrivo. */
const EFFECT = 2.2;
/** Momenti (0-1) in cui il dado tocca il tavolo. */
const BOUNCES = [0.24, 0.5, 0.68, 0.8, 0.88];
const PEAKS = [1.6, 0.9, 0.42, 0.18, 0.07];

function heightAt(p: number): number {
  const i = BOUNCES.findIndex((b) => p < b);
  if (i < 0) return 0;
  const from = i === 0 ? -BOUNCES[0] : BOUNCES[i - 1]; // il primo arco è già a metà: il dado arriva dall'alto
  const q = (p - from) / (BOUNCES[i] - from);
  return PEAKS[i] * 4 * q * (1 - q);
}

/** Griglia che lascia ai dadi lo spazio più grande possibile. */
function layout(count: number, width: number, height: number) {
  let best = { cols: 1, cell: 0 };
  for (let cols = 1; cols <= count; cols++) {
    const cell = Math.min(width / cols, height / Math.ceil(count / cols));
    if (cell > best.cell) best = { cols, cell };
  }
  const rows = Math.ceil(count / best.cols);
  const radius = Math.min(best.cell * 0.42, 66);
  const step = Math.min(width / best.cols, radius * 2.7);
  const at = (i: number) => {
    const row = Math.floor(i / best.cols);
    const inRow = row === rows - 1 ? count - row * best.cols : best.cols;
    return {
      x: width / 2 + ((i % best.cols) - (inRow - 1) / 2) * step,
      y: height / 2 + (row - (rows - 1) / 2) * Math.min(best.cell, radius * 2.4),
    };
  };
  return { radius, at };
}

const toRgb = (hex: string): Vec => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

export default function DiceStage({ roll, sides, color, special, muted, onSettled }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(muted);
  const stopSound = useRef(() => {});

  useEffect(() => {
    mutedRef.current = muted;
    if (muted) stopSound.current();
  }, [muted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const solid = getSolid(sides);
    if (!canvas || !ctx || !solid) {
      onSettled(roll.id);
      return;
    }

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rgb = toRgb(color);
    const dice = roll.rolls.map((value, i) => {
      const angle = (Math.random() - 0.5) * 0.9;
      const direction: Vec = [Math.cos(angle), Math.sin(angle), 0];
      return {
        delay: Math.min(i * 0.05, 0.45) + Math.random() * 0.04,
        direction,
        axis: [-direction[1], direction[0], (Math.random() - 0.5) * 0.7] as Vec,
        turns: 9 + Math.random() * 6,
        rest: restingMatrix(solid, sides, value, (Math.random() - 0.5) * 0.5),
      };
    });
    // Con vantaggio o svantaggio il dado scartato si spegne.
    const kept = roll.chosen === undefined ? -1 : roll.rolls.indexOf(roll.chosen);
    const main = Math.max(kept, 0);
    const end = calm ? 0 : Math.max(...dice.map((d) => d.delay)) + DURATION;

    // Dopo un fallimento il dado trema per un attimo.
    const tremble = (t: number) => (special === "failure" && !calm && t > 0 && t < 0.5 ? Math.sin(t * 70) * 5 * (1 - t * 2) : 0);

    const draw = (time: number) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const { radius, at } = layout(dice.length, width, height);
      // Sui dadi piccoli il logo coprirebbe i numeri.
      const printed = radius >= 32 && logo.complete && logo.naturalWidth > 0 ? logo : null;
      if (special && time >= end) {
        const { x, y } = at(main);
        drawAura(ctx, special, x, y, radius, calm ? 1 : time - end);
      }
      dice.forEach((die, i) => {
        const p = calm ? 1 : Math.min(1, (time - die.delay) / DURATION);
        if (p <= 0) return;
        const left = (1 - p) ** 2.2;
        const target = at(i);
        const distance = (width * 0.5 + target.x) * left;
        drawDie(ctx, solid, rgb, {
          x: target.x - die.direction[0] * distance + (i === main ? tremble(time - end) : 0),
          y: target.y + die.direction[1] * distance,
          radius,
          matrix: rollingMatrix(die.rest, die.axis, die.turns * left),
          height: heightAt(p),
          dim: time >= end && kept >= 0 && i !== kept,
        }, printed);
      });
    };

    if (!mutedRef.current) {
      const loudness = 1 / Math.sqrt(Math.min(dice.length, 8));
      stopSound.current = playHits(
        calm
          ? [{ at: 0, strength: 0.6 }]
          : dice.slice(0, 8).flatMap((die) =>
              BOUNCES.map((b, i) => ({ at: die.delay + b * DURATION, strength: loudness * [1, 0.65, 0.4, 0.22, 0.12][i] })))
      );
    }

    let time = 0;
    let frame = 0;
    let settled = false;
    const start = performance.now();
    const tick = (now: number) => {
      time = Math.max(0, (now - start) / 1000);
      draw(time);
      if (time >= end && !settled) {
        settled = true;
        if (special && !mutedRef.current) stopSound.current = playOutcome(special);
        onSettled(roll.id);
      }
      if (time < end + (special && !calm ? EFFECT : 0)) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const resize = () => draw(time);
    window.addEventListener("resize", resize);
    logo.addEventListener("load", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      logo.removeEventListener("load", resize);
      stopSound.current();
    };
  }, [roll, sides, color, special, onSettled]);

  return <canvas ref={canvasRef} className="diceStage__canvas" aria-hidden="true" />;
}
