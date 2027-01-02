import { qrCode } from "./qr";

/** Sempre scuro su bianco, con il margine bianco: così le fotocamere lo leggono. */
export function QrCode({ text, label }: { text: string; label: string }) {
  const grid = qrCode(text);
  if (!grid) return null;
  const path = grid.flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? `M${x + 4} ${y + 4}h1v1h-1z` : []))).join("");
  return <svg className="qrCode" viewBox="0 0 45 45" role="img" aria-label={label} shapeRendering="crispEdges"><path d="M0 0h45v45H0z" fill="#fff" /><path d={path} fill="#000" /></svg>;
}
