/** Giorni trascorsi nella storia. L'SRD non ha un calendario ufficiale: si contano i giorni. */
/** `who` sono le persone coinvolte; `secret` è solo per il Master. */
export type CalendarEvent = { id: string; day: number; text: string; who?: string[]; secret?: boolean };
/** Un fatto precedente al giorno 1 della campagna, per esempio "20 anni prima". */
export const AGO_UNITS = { giorni: 1, mesi: 30, anni: 365 };
export type AgoUnit = keyof typeof AGO_UNITS;
export type PastEvent = { id: string; n: number; unit: AgoUnit; text: string; who?: string[]; secret?: boolean };
export type Calendar = { day: number; events: CalendarEvent[] };
export const emptyCalendar: Calendar = { day: 1, events: [] };
export const MAX_DAY = 99999;
export const clampDay = (n: number) => Math.min(MAX_DAY, Math.max(1, Math.trunc(n) || 1));

/** Tabella "Passo di viaggio" dello SRD 5.1: chilometri all'ora e in un giorno di 8 ore. */
export const PACES = {
  veloce: { label: "Veloce", hour: 6, day: 45, effect: "Penalità di −5 ai punteggi di Saggezza (Percezione) passiva" },
  normale: { label: "Normale", hour: 4.5, day: 36, effect: "" },
  lento: { label: "Lento", hour: 3, day: 27, effect: "Consente di usare Furtività" },
};
export type Pace = keyof typeof PACES;
export const TRAVEL_HOURS = 8;

export type Trip = { km: number; pace: Pace; hours: number; isDifficult: boolean };

/** Chilometri in un giorno di viaggio. Oltre le 8 ore vale la colonna "Ora"; il terreno difficile dimezza. */
export function dailyKm({ pace, hours, isDifficult }: Trip): number {
  const { hour, day } = PACES[pace];
  const km = hours >= TRAVEL_HOURS ? day + (hours - TRAVEL_HOURS) * hour : hours * hour;
  return isDifficult ? km / 2 : km;
}

export const tripDays = (trip: Trip) => (trip.km > 0 ? Math.ceil(trip.km / dailyKm(trip) - 1e-9) : 0);

/** CD dei tiri salvezza su Costituzione della marcia forzata, uno alla fine di ogni ora oltre l'ottava. */
export const forcedMarch = (hours: number) => Array.from({ length: Math.max(0, hours - TRAVEL_HOURS) }, (_, i) => 11 + i);

/** "oggi", "domani", "tra 3 giorni", "2 giorni fa". */
export function fromToday(day: number, today: number): string {
  const n = day - today;
  if (n === 0) return "oggi";
  if (n === 1) return "domani";
  if (n === -1) return "ieri";
  return n > 0 ? `tra ${n} giorni` : `${-n} giorni fa`;
}

export const dueText = (due: number, today: number) =>
  due < today ? `scaduta ${fromToday(due, today)}` : `scade ${fromToday(due, today)}`;
