/**
 * QR versione 5, correzione L: 37 × 37 quadretti, fino a 106 caratteri. Basta per il link del tavolo.
 * Restituisce le righe di quadretti (true = scuro), o null se il testo è troppo lungo.
 */
const SIZE = 37;
const DATA = 108;
const CHECK = 26;
/** Correzione L e maschera 0, già con i bit di controllo. */
const FORMAT = "111011111000100";

function multiply(a: number, b: number): number {
  let out = 0;
  for (let i = 7; i >= 0; i--) {
    out = (out << 1) ^ ((out >> 7) * 0x11d);
    if ((b >> i) & 1) out ^= a;
  }
  return out;
}

/** Codici di Reed-Solomon: permettono di leggere il QR anche se è un po' rovinato. */
function checkWords(data: number[]): number[] {
  let generator = [1];
  for (let i = 0, root = 1; i < CHECK; i++, root = multiply(root, 2)) {
    const next = [...generator, 0];
    generator.forEach((g, j) => { next[j + 1] ^= multiply(g, root); });
    generator = next;
  }
  const rest = [...data, ...Array<number>(CHECK).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i];
    generator.forEach((g, j) => { rest[i + j] ^= multiply(g, lead); });
  }
  return rest.slice(data.length);
}

export function qrCode(text: string): boolean[][] | null {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > DATA - 2) return null;

  // Tipo "byte", lunghezza, testo e riempimento
  const bits = ["0100", ...[bytes.length, ...bytes].map((b) => b.toString(2).padStart(8, "0")), "0000"].join("");
  const words = (bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2));
  for (let i = 0; words.length < DATA; i++) words.push(i % 2 ? 0x11 : 0xec);
  const stream = [...words, ...checkWords(words)].map((b) => b.toString(2).padStart(8, "0")).join("");

  const grid: (boolean | null)[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const square = (top: number, left: number, size: number, isDark: (ring: number) => boolean) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const row = grid[top + y];
      if (row && left + x >= 0 && left + x < SIZE) row[left + x] = isDark(Math.max(Math.abs(y - (size - 1) / 2), Math.abs(x - (size - 1) / 2)));
    }
  };
  for (const [top, left] of [[-1, -1], [-1, SIZE - 8], [SIZE - 8, -1]]) square(top, left, 9, (ring) => ring !== 2 && ring !== 4);
  square(SIZE - 9, SIZE - 9, 5, (ring) => ring !== 1);
  for (let i = 8; i < SIZE - 8; i++) grid[6][i] = grid[i][6] = i % 2 === 0;
  [...FORMAT].forEach((bit, i) => {
    const isDark = bit === "1";
    if (i < 8) grid[8][i < 6 ? i : i + 1] = isDark; else grid[i === 8 ? 7 : 14 - i][8] = isDark;
    if (i < 7) grid[SIZE - 1 - i][8] = isDark; else grid[8][SIZE - 15 + i] = isDark;
  });
  grid[SIZE - 8][8] = true;

  // I dati salgono e scendono a zig zag, due colonne alla volta da destra
  let at = 0;
  for (let right = SIZE - 1, isUp = true; right > 0; right -= 2, isUp = !isUp) {
    if (right === 6) right = 5;
    for (let i = 0; i < SIZE; i++) for (const x of [right, right - 1]) {
      const y = isUp ? SIZE - 1 - i : i;
      if (grid[y][x] === null) grid[y][x] = (stream[at++] === "1") !== ((x + y) % 2 === 0);
    }
  }
  return grid as boolean[][];
}
