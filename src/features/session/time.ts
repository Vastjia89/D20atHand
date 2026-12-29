/** "4:05" oppure "1:04:05". */
export function formatClock(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const [h, m, s] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  const two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** Conto alla rovescia: arrotonda in su, così "0:00" compare solo alla fine. */
export const formatLeft = (ms: number) => formatClock(Math.ceil(ms / 1000) * 1000);

/** "45 min", "2 h", "2 h 15 min". */
export function formatMinutes(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
}

export const formatHour = (time: number) =>
  new Date(time).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
