import { normalizeText } from "../../shared/srd/srd";
import type { SessionPlan } from "../session/session.reducer";
import type { CampaignEntry } from "./campaign.reducer";

/** Cerca in nome, appunti e segreto. Prima chi ha la parola nel nome. */
export function searchEntries(entries: CampaignEntry[], query: string): CampaignEntry[] {
  const words = normalizeText(query).split(" ").filter(Boolean);
  if (words.length === 0) return entries;
  const inName = (e: CampaignEntry) => words.every((w) => normalizeText(e.name).includes(w));
  return entries
    .filter((e) => {
      const text = normalizeText(`${e.name} ${e.kind} ${e.role ?? ""} ${e.text} ${e.secret ?? ""}`);
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => Number(inName(b)) - Number(inName(a)));
}

export type Mention = { id: string; planId: string; planName: string; date: string; text: string };

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Dice se un testo nomina qualcuno, senza contare i nomi dentro altre parole. */
export function mentioner(rawName: string): (text: string) => boolean {
  const name = normalizeText(rawName);
  if (name.length < 3) return () => false;
  const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${escape(name)}($|[^\\p{L}\\p{N}])`, "u");
  return (text) => pattern.test(normalizeText(text));
}

/** Avvenimenti delle sessioni in cui compare il nome della voce, dal più recente. */
export function findMentions(entry: CampaignEntry, plans: SessionPlan[]): Mention[] {
  const isNamed = mentioner(entry.name);
  return plans
    .flatMap((plan) => plan.scenes.flatMap((scene) => (scene.events ?? [])
      .filter((event) => isNamed(event.text))
      .map((event) => ({ at: event.at, id: event.id, planId: plan.id, planName: plan.name || "Senza nome", date: plan.date, text: event.text }))))
    .sort((a, b) => b.at - a.at)
    .map(({ id, planId, planName, date, text }) => ({ id, planId, planName, date, text }));
}
