import type { SessionPlan } from "./session.reducer";

/** Ultima scaletta aperta: la pagina Sessione riparte da qui. */
const LAST_PLAN_KEY = "d20-at-hand:last-plan";
export const lastPlan = () => localStorage.getItem(LAST_PLAN_KEY);
export const rememberPlan = (id: string) => localStorage.setItem(LAST_PLAN_KEY, id);

/** La scaletta da giocare: la prima in calendario da oggi in poi, altrimenti la più nuova non finita. `today` è "AAAA-MM-GG". */
export function nextPlan(plans: SessionPlan[], today: string): SessionPlan | undefined {
  const open = plans.filter((p) => p.scenes.some((s) => !s.done));
  const [upcoming] = open.filter((p) => p.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  return upcoming ?? open[0];
}
