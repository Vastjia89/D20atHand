import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { PLAIN_COLOR, TONES, focusLayout, fullLayout, stepAt, stepLabel, type Line, type Person } from "./bonds";
import { PersonFace } from "./PersonFace";

interface BondGraphProps {
  people: Person[];
  lines: Line[];
  focus?: Person;
  dayOf: (person: Person) => number;
  onPick: (id: string) => void;
}

/** Distanza tra due linee che uniscono le stesse persone. */
const SPREAD = 56;

function useLayout(key: string) {
  return useMemo(() => {
    const [isFocus, w, nodes, pairs] = JSON.parse(key) as [boolean, number, string[], [string, string][]];
    if (!w) return { points: [], height: 440 };
    return isFocus ? focusLayout(nodes.length - 1, w) : fullLayout(nodes, pairs, w);
  }, [key]);
}

/** I legami disegnati. Lo stesso contenuto è scritto nell'elenco sotto, quindi le linee sono solo decorative. */
export function BondGraph({ people, lines, focus, dayOf, onPick }: BondGraphProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    setWidth(node.clientWidth);
    return () => observer.disconnect();
  }, []);

  const around = focus && new Set(lines.flatMap((l) => (l.from === focus.id ? [l.to] : l.to === focus.id ? [l.from] : [])));
  const linked = new Set(lines.flatMap((l) => [l.from, l.to]));
  const shown = focus ? [focus, ...people.filter((p) => around!.has(p.id))] : people.filter((p) => linked.has(p.id));
  const ids = shown.map((p) => p.id);
  const visible = lines.filter((l) => ids.includes(l.from) && ids.includes(l.to));

  // Il disegno si rifà solo se cambiano le persone, le linee o la larghezza
  const layoutKey = JSON.stringify([!!focus, width, ids, visible.map((l) => [l.from, l.to])]);
  const { points, height } = useLayout(layoutKey);

  const at = (id: string) => points[ids.indexOf(id)];
  const person = new Map(shown.map((p) => [p.id, p]));
  const isNear = (l: Line) => l.from === focus?.id || l.to === focus?.id;
  const pairKey = (l: Line) => [l.from, l.to].sort().join("|");

  return (
    <div className="bondGraph" ref={box} style={{ height }}>
      {points.length === shown.length && (
        <>
          <svg width={width} height={height} aria-hidden="true">
            {/* Prima le linee tra gli altri, così non coprono le etichette */}
            {[...visible].sort((x, y) => Number(isNear(x)) - Number(isNear(y))).map((line) => {
              const same = visible.filter((l) => pairKey(l) === pairKey(line));
              const [firstId, lastId] = [line.from, line.to].sort();
              const [a, b] = [at(firstId), at(lastId)];
              const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
              const shift = (same.indexOf(line) - (same.length - 1) / 2) * SPREAD;
              const middle = { x: (a.x + b.x) / 2 - ((b.y - a.y) / length) * shift, y: (a.y + b.y) / 2 + ((b.x - a.x) / length) * shift };
              // Il punto di controllo che fa passare la curva da `middle`
              const control = { x: 2 * middle.x - (a.x + b.x) / 2, y: 2 * middle.y - (a.y + b.y) / 2 };
              const step = line.bond && stepAt(line.bond, dayOf(person.get(line.from)!));
              const color = step ? TONES[step.tone].color : PLAIN_COLOR;
              const isSide = focus && !isNear(line);
              const end = at(line.to);
              const angle = (Math.atan2(end.y - at(line.from).y, end.x - at(line.from).x) * 180) / Math.PI;
              const hasLabel = focus && !isSide && step && width >= 640;
              const label = step ? stepLabel(step) : "";
              const text = label.length > 22 ? `${label.slice(0, 21)}…` : label;
              const half = text.length * 3.7 + 10;
              // Su linee quasi verticali le etichette vicine si coprirebbero: una sopra, l'altra sotto
              const labelY = middle.y + (Math.abs(b.y - a.y) > Math.abs(b.x - a.x) / 2 ? (shift / SPREAD) * 30 : 0);
              // Con l'etichetta la freccia si sposta verso chi riceve il legame
              const t = !hasLabel ? 0.5 : line.from === firstId ? 0.7 : 0.3;
              const onCurve = (p: number, c: number, q: number) => (1 - t) ** 2 * p + 2 * t * (1 - t) * c + t ** 2 * q;
              return (
                <g key={line.key} opacity={isSide ? 0.35 : 1}>
                  <path d={`M${a.x} ${a.y} Q${control.x} ${control.y} ${b.x} ${b.y}`} fill="none" stroke={color} strokeWidth={isSide ? 1.5 : 2.5} strokeDasharray={line.bond?.secret ? "3 6" : undefined} />
                  {hasLabel && <><rect x={middle.x - half} y={labelY - 13} width={half * 2} height={26} rx={13} fill="#17110d" stroke={color} /><text x={middle.x} y={labelY + 5} textAnchor="middle" fill={color}>{text}</text></>}
                  {step && !line.bond!.isMutual && <path d="M-6 -6 L6 0 L-6 6 Z" fill={color} transform={`translate(${onCurve(a.x, control.x, b.x)} ${onCurve(a.y, control.y, b.y)}) rotate(${angle})`} />}
                </g>
              );
            })}
          </svg>
          {shown.map((p) => (
            <button key={p.id} type="button" className={`bondNode ${p.id === focus?.id ? "center" : ""} ${p.kind === "PG" ? "hero" : ""}`}
              style={{ left: at(p.id).x, top: at(p.id).y }} title={p.name} aria-label={`${p.name}, ${p.kind}`} aria-pressed={p.id === focus?.id} onClick={() => onPick(p.id)}>
              <PersonFace person={p} />
              <strong>{p.name}</strong>
            </button>
          ))}
        </>
      )}
    </div>
  );
}
