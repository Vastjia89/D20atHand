/** Dadi 3D disegnati su canvas 2D: i solidi sono convessi, quindi basta scartare le facce girate dall'altra parte. */
export type Vec = readonly [number, number, number];
/** Matrice di rotazione: tre righe. */
export type Mat = readonly [Vec, Vec, Vec];
type Label = { text: string; at: Vec; up: Vec; size: number };
type Face = { points: Vec[]; normal: Vec; labels: Label[] };
export type Solid = {
  faces: Face[];
  /** Per ogni risultato: la direzione che deve stare in alto e il verso di lettura. */
  results: Map<number, { top: Vec; up: Vec }>;
};

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a: Vec, b: Vec) => add(a, scale(b, -1));
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec) => scale(a, 1 / Math.hypot(...a));
const mean = (list: Vec[]) => scale(list.reduce(add), 1 / list.length);
/** Parte di "a" perpendicolare a "n", di lunghezza 1. */
const flat = (a: Vec, n: Vec) => unit(sub(a, scale(n, dot(a, n))));
export const apply = (m: Mat, v: Vec): Vec => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

function multiply(a: Mat, b: Mat): Mat {
  const column = (i: 0 | 1 | 2): Vec => [b[0][i], b[1][i], b[2][i]];
  const row = (r: Vec): Vec => [dot(r, column(0)), dot(r, column(1)), dot(r, column(2))];
  return [row(a[0]), row(a[1]), row(a[2])];
}

export function rotation(axis: Vec, angle: number): Mat {
  const [x, y, z] = unit(axis);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}

const PHI = (1 + Math.sqrt(5)) / 2;
const SIGNS = [-1, 1];

function vertices(sides: number): Vec[] {
  switch (sides) {
    case 4:
      return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    case 6:
      return SIGNS.flatMap((x) => SIGNS.flatMap((y) => SIGNS.map((z): Vec => [x, y, z])));
    case 8:
      return SIGNS.flatMap((s): Vec[] => [[s, 0, 0], [0, s, 0], [0, 0, s]]);
    case 10: {
      // Con questa altezza i quattro vertici di ogni faccia stanno sullo stesso piano.
      const c = Math.cos(Math.PI / 5);
      const h = (1 - c) / (1 + c);
      const ring = Array.from({ length: 10 }, (_, i): Vec => [
        Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5), i % 2 ? h : -h,
      ]);
      return [...ring, [0, 0, 1], [0, 0, -1]];
    }
    case 12:
      return [
        ...vertices(6),
        ...SIGNS.flatMap((a) => SIGNS.flatMap((b): Vec[] => [
          [0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [b * PHI, 0, a / PHI],
        ])),
      ];
    case 20:
      return SIGNS.flatMap((a) => SIGNS.flatMap((b): Vec[] => [[0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]]));
    default:
      return [];
  }
}

function hull(points: Vec[]): Vec[][] {
  const faces: Vec[][] = [];
  const seen: Vec[] = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      for (let k = j + 1; k < points.length; k++) {
        const raw = cross(sub(points[j], points[i]), sub(points[k], points[i]));
        if (Math.hypot(...raw) < 1e-6) continue;
        let n = unit(raw);
        if (dot(n, points[i]) < 0) n = scale(n, -1);
        const d = dot(n, points[i]);
        if (points.some((p) => dot(n, p) > d + 1e-6) || seen.some((s) => dot(s, n) > 1 - 1e-6)) continue;
        seen.push(n);
        const face = points.filter((p) => dot(n, p) > d - 1e-6);
        const center = mean(face);
        const x = flat(sub(face[0], center), n);
        const y = cross(n, x);
        const angle = (p: Vec) => Math.atan2(dot(sub(p, center), y), dot(sub(p, center), x));
        faces.push(face.sort((a, b) => angle(a) - angle(b)));
      }
    }
  }
  return faces;
}

const LABEL_SIZE: Record<number, number> = { 6: 0.62, 8: 0.5, 10: 0.36, 12: 0.4, 20: 0.27 };

function build(sides: number): Solid | null {
  const raw = vertices(sides);
  if (!raw.length) return null;
  const radius = Math.max(...raw.map((v) => Math.hypot(...v)));
  const points = raw.map((v) => scale(v, 1 / radius));
  const faces = hull(points).map((face): Face => ({ points: face, normal: unit(mean(face)), labels: [] }));
  const results: Solid["results"] = new Map();

  if (sides === 4) {
    // Il d4 si legge sul vertice in alto: ogni faccia porta tre numeri, uno per vertice.
    for (const face of faces) {
      const center = mean(face.points);
      for (const p of face.points) {
        const up = unit(sub(p, center));
        face.labels.push({ text: String(points.indexOf(p) + 1), at: add(center, scale(sub(p, center), 0.42)), up, size: 0.36 });
      }
    }
    points.forEach((p, i) => {
      const top = unit(p);
      const front = faces.find((f) => f.points.includes(p));
      if (front) results.set(i + 1, { top, up: scale(flat(front.normal, top), -1) });
    });
    return { faces, results };
  }

  // Facce opposte: la somma è sempre il numero di facce più uno, come nei dadi veri.
  const free = new Set(faces);
  let low = 1;
  for (const face of faces) {
    if (!free.has(face)) continue;
    const opposite = faces.find((f) => dot(f.normal, face.normal) < -1 + 1e-6);
    if (!opposite) continue;
    const pair = low % 2 ? [face, opposite] : [opposite, face];
    [low, sides + 1 - low].forEach((value, i) => {
      const f = pair[i];
      free.delete(f);
      const center = mean(f.points);
      const tip = sides === 6
        ? mean([f.points[0], f.points[1]])
        : f.points.reduce((a, b) => (Math.hypot(...sub(b, center)) > Math.hypot(...sub(a, center)) + 1e-6 ? b : a));
      const up = flat(sub(tip, center), f.normal);
      const text = sides > 8 && (value === 6 || value === 9) ? `${value}.` : String(value);
      f.labels.push({ text, at: center, up, size: LABEL_SIZE[sides] });
      results.set(value, { top: f.normal, up });
    });
    low++;
  }
  return { faces, results };
}

const cache = new Map<number, Solid | null>();
export function getSolid(sides: number): Solid | null {
  let solid = cache.get(sides);
  if (solid === undefined) {
    solid = build(sides);
    cache.set(sides, solid);
  }
  return solid;
}

/** Orientamento finale: il risultato guarda verso l'alto, visto da un tavolo leggermente inclinato. */
export function restingMatrix(solid: Solid, sides: number, value: number, spin: number): Mat {
  const result = solid.results.get(value);
  if (!result) return rotation([0, 0, 1], spin);
  const { top, up } = result;
  const facing: Mat = [cross(up, top), up, top];
  return multiply(rotation([1, 0, 0], sides === 4 ? -0.6 : -0.3), multiply(rotation([0, 0, 1], spin), facing));
}

/** Il dado rotola attorno ad "axis" e arriva a "rest" quando "remaining" vale 0. */
export const rollingMatrix = (rest: Mat, axis: Vec, remaining: number) => multiply(rotation(axis, -remaining), rest);

/** Metà lato del logo stampato su ogni faccia (il dado ha raggio 1). */
const LOGO_SIZE: Record<number, number> = { 4: 0.36, 6: 0.56, 8: 0.46, 10: 0.4, 12: 0.46, 20: 0.34 };

const LIGHT = unit([-0.45, 0.6, 0.75]);
const CAMERA = 5;

/** Alone dietro al dado: raggi dorati per un critico, bagliore rosso scuro per un fallimento. "t" sono i secondi dall'arrivo. */
export function drawAura(ctx: CanvasRenderingContext2D, tone: "critical" | "failure", x: number, y: number, radius: number, t: number) {
  const grow = Math.min(1, t / 0.25);
  const pulse = 1 + 0.06 * Math.sin(t * 7);
  const size = radius * 2.1 * grow * pulse;
  if (size <= 0) return;
  const [inner, outer] = tone === "critical" ? ["rgba(255,214,90,.95)", "rgba(255,150,20,0)"] : ["rgba(220,20,10,.9)", "rgba(60,0,0,0)"];
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, size + radius * 0.41);
  glow.addColorStop(0, inner);
  glow.addColorStop(1, outer);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size + radius * 0.41, 0, Math.PI * 2);
  ctx.fill();
  if (tone === "critical") {
    ctx.rotate(t * 0.35);
    ctx.fillStyle = "rgba(255,236,170,.55)";
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      const length = size * (i % 2 ? 1.05 : 1.4);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.09, 0);
      ctx.lineTo(0, -length);
      ctx.lineTo(radius * 0.09, 0);
      ctx.fill();
    }
  }
  ctx.restore();
}

export type Pose = { x: number; y: number; radius: number; matrix: Mat; height: number; dim: boolean };

export function drawDie(ctx: CanvasRenderingContext2D, solid: Solid, color: Vec, pose: Pose, logo: CanvasImageSource | null) {
  const { x, y, radius, matrix, height, dim } = pose;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.35;

  // Ombra: più il dado è in alto, più è larga e chiara.
  const sy = y + radius * 0.55;
  const spread = radius * (1.05 + height * 0.35);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, spread);
  shadow.addColorStop(0, `rgba(0,0,0,${0.75 / (1 + height * 1.6)})`);
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.translate(x + radius * (0.12 + height * 0.3), sy);
  ctx.scale(1, 0.55);
  ctx.fillStyle = shadow;
  ctx.fillRect(-spread, -spread, spread * 2, spread * 2);
  ctx.restore();

  const cy = y - height * radius * 1.1;
  const r = radius * (1 + height * 0.12);
  const project = (v: Vec): [number, number] => {
    const [px, py, pz] = apply(matrix, v);
    const k = (r * CAMERA) / (CAMERA - pz);
    return [x + px * k, cy - py * k];
  };

  /** Sposta il disegno sul piano della faccia: 100 unità = raggio del dado. */
  const onFace = (at: Vec, up: Vec, normal: Vec, paint: () => void) => {
    const o = project(at);
    const right = project(add(at, scale(cross(up, normal), 0.1)));
    const down = project(add(at, scale(up, -0.1)));
    ctx.save();
    ctx.transform((right[0] - o[0]) * 10, (right[1] - o[1]) * 10, (down[0] - o[0]) * 10, (down[1] - o[1]) * 10, o[0], o[1]);
    ctx.scale(0.01, 0.01);
    paint();
    ctx.restore();
  };

  ctx.lineJoin = "round";
  for (const face of solid.faces) {
    const normal = apply(matrix, face.normal);
    const center = apply(matrix, mean(face.points));
    if (dot(normal, sub([0, 0, CAMERA], center)) <= 0) continue;

    const light = 0.42 + 0.75 * Math.max(0, dot(normal, LIGHT));
    const shine = 70 * Math.max(0, dot(normal, LIGHT)) ** 6;
    const channel = (c: number, k: number) => Math.min(255, Math.round(c * light * k + shine));
    const corners = face.points.map(project);
    const ys = corners.map((c) => c[1]);
    const fill = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
    fill.addColorStop(0, `rgb(${color.map((c) => channel(c, 1.12)).join(",")})`);
    fill.addColorStop(1, `rgb(${color.map((c) => channel(c, 0.86)).join(",")})`);
    ctx.beginPath();
    corners.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (logo && normal[2] > 0.1) {
      const half = LOGO_SIZE[solid.faces.length] * 100;
      ctx.save();
      ctx.clip();
      ctx.globalAlpha *= Math.min(1, light);
      onFace(mean(face.points), face.labels[0].up, face.normal, () => ctx.drawImage(logo, -half, -half, half * 2, half * 2));
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(255,226,150,.55)";
    ctx.lineWidth = Math.max(0.8, r * 0.025);
    ctx.stroke();

    // Il numero è stampato sulla faccia: segue la sua inclinazione.
    if (normal[2] < 0.2) continue;
    for (const label of face.labels) {
      onFace(label.at, label.up, face.normal, () => {
        ctx.font = `700 ${label.size * 100}px Georgia, "Times New Roman", serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = label.size * 16;
        ctx.strokeStyle = "rgba(20,4,0,.8)";
        ctx.strokeText(label.text, 0, label.size * 5);
        ctx.fillStyle = "#fff8e1";
        ctx.fillText(label.text, 0, label.size * 5);
      });
    }
  }
  ctx.restore();
}
