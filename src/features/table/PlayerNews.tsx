import type { RosterEntity } from "../roster/types";
import { ChangeList } from "./ChangeList";
import { changesBetween, type Answer } from "./proposal";
import { useSheetNames } from "./useSheetNames";

/** La risposta del DM e ciò che è cambiato nella scheda dall'ultima volta. */
export function PlayerNews({ answer, seen, character, onRead }: { answer?: Answer; seen?: RosterEntity; character?: RosterEntity; onRead: () => void }) {
  const names = useSheetNames();
  // Punti ferita, slot e cariche cambiano di continuo: si leggono già nella scheda
  const changes = seen && character ? changesBetween(seen, character, names, { isQuiet: true }) : [];
  if (!answer && changes.length === 0) return null;
  return (
    <section className={`sheetBox playerNews ${answer && !answer.isAccepted ? "refused" : ""}`} role="status">
      <h2>{answer ? (answer.isAccepted ? "Il DM ha approvato" : "Il DM ha rifiutato la proposta") : "Il DM ha cambiato la scheda"}</h2>
      {answer?.note && <p>“{answer.note}”</p>}
      {changes.length > 0 && <ChangeList changes={changes} />}
      <button type="button" className="btn" onClick={onRead}>Ho visto</button>
    </section>
  );
}
