import type { AppState } from "../../app/state/app.types";
import { linesOf, stepLabel, type Person } from "../bonds/bonds";
import { AGO_UNITS, type CalendarEvent, type PastEvent } from "../calendar/calendar";
import { bookOf } from "../campaign/campaign.reducer";
import { activeCampaign, ofActive } from "../campaign/party";
import { mentioner } from "../campaign/search";

export type Moment = {
  id: string;
  /** Giorno della storia; negativo prima della campagna; assente se non è ancora stato scelto. */
  day?: number;
  text: string;
  who: string[];
  secret?: boolean;
  /** Ordine dentro lo stesso giorno. */
  at?: number;
} & (
  | { source: "evento"; event: CalendarEvent }
  | { source: "passato"; event: PastEvent }
  | { source: "sessione"; planId: string; planName: string }
  | { source: "legame"; bondId: string }
);

const UNIT_ONE = { giorni: "giorno", mesi: "mese", anni: "anno" };
export const agoText = ({ n, unit }: Pick<PastEvent, "n" | "unit">) => `${n} ${n === 1 ? UNIT_ONE[unit] : unit} prima della campagna`;

/** Tutto quello che è successo o succederà, in ordine: calendario, sessioni, fatti passati e legami cambiati. */
export function momentsOf({ campaign, session }: Pick<AppState, "campaign" | "session">, people: Person[]): Moment[] {
  const book = bookOf(campaign, activeCampaign(campaign)?.id);
  const known = new Set(people.map((p) => p.id));
  const named = people.map((p) => ({ id: p.id, isNamed: mentioner(p.name) }));
  // Le persone scelte dal Master; se non ha scelto, quelle nominate nel testo
  const whoOf = (event: { who?: string[]; text: string }) =>
    event.who ? event.who.filter((id) => known.has(id)) : named.filter((p) => p.isNamed(event.text)).map((p) => p.id);
  const nameOf = (id: string) => people.find((p) => p.id === id)!.name;

  const moments: Moment[] = [
    ...(book.past ?? []).map((event): Moment => ({ source: "passato", event, id: event.id, day: -event.n * AGO_UNITS[event.unit], text: event.text, who: whoOf(event), secret: event.secret })),
    ...(book.calendar?.events ?? []).map((event): Moment => ({ source: "evento", event, id: event.id, day: event.day, text: event.text, who: whoOf(event), secret: event.secret })),
    ...ofActive(session.plans, campaign).flatMap((plan) => plan.scenes.flatMap((scene) => (scene.events ?? []).filter((e) => e.text.trim()).map((e): Moment => ({
      source: "sessione", planId: plan.id, planName: plan.name || "Senza nome", id: e.id, day: e.day, text: e.text, who: whoOf(e), at: e.at,
    })))),
    ...linesOf(campaign, people, true).flatMap(({ bond }) => (bond?.steps ?? []).filter((s) => s.day).map((s): Moment => ({
      source: "legame", bondId: bond!.id, id: `${bond!.id}-${s.day}`, day: s.day, who: [bond!.from, bond!.to], secret: bond!.secret,
      text: `${nameOf(bond!.from)} ${bond!.isMutual ? "↔" : "→"} ${nameOf(bond!.to)}: ${stepLabel(s)}`,
    }))),
  ];
  return moments.sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity) || (a.at ?? 0) - (b.at ?? 0));
}
