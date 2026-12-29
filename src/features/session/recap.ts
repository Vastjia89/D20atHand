import { MINUTE, type SessionPlan } from "./session.reducer";
import { formatHour, formatMinutes } from "./time";

/**
 * Resoconto in testo semplice, da copiare o condividere.
 * Contiene solo ciò che è successo: mai gli appunti di preparazione né il segreto del Master.
 */
export function buildRecap(plan: SessionPlan, onlyImportant: boolean): string {
  const scenes = plan.scenes.flatMap((scene, i) => {
    const events = (scene.events ?? []).filter((e) => e.text.trim() && (e.important || !onlyImportant));
    const played = scene.done || scene.spent > 0;
    if (events.length === 0 && (onlyImportant || !played)) return [];
    const minutes = Math.round(scene.spent / MINUTE);
    const title = `${scene.title || `Scena ${i + 1}`}${minutes > 0 ? ` (${formatMinutes(minutes)})` : ""}`;
    return [[title, ...events.map((e) => `- ${formatHour(e.at)} ${e.important ? "★ " : ""}${e.text.trim()}`)].join("\n")];
  });
  if (scenes.length === 0) return "";
  const date = plan.date.split("-").reverse().join("/");
  return [[plan.name || "Sessione", date].filter(Boolean).join(", "), ...scenes].join("\n\n");
}
