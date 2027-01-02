import { useState } from "react";
import { Check, X } from "lucide-react";
import { formatXp } from "../../shared/lib/encounterUtils";
import { XP_FOR_LEVEL, levelOf, xpOf } from "../roster/rules";
import type { RosterEntity } from "../roster/types";
import { ChangeList } from "./ChangeList";
import { applyProposal, changesBetween, type Answer, type Proposal } from "./proposal";
import { useSheetNames } from "./useSheetNames";

const EMPTY: RosterEntity = { id: "", type: "pc", name: "", level: 0, hpMax: 0, hpCurrent: 0, abilities: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 } };

/** La richiesta di un giocatore, come la vede il DM: com'è adesso, come diventa, e la decisione. */
export function ProposalCard({ player, proposal, hero, onAnswer }: { player: string; proposal: Proposal; hero?: RosterEntity; onAnswer: (answer: Answer) => void }) {
  const names = useSheetNames();
  const [note, setNote] = useState("");
  const isNew = !proposal.base;
  const after = hero && !isNew ? applyProposal(hero, proposal) : proposal.next;
  const changes = changesBetween(isNew ? EMPTY : hero ?? EMPTY, after, names).filter((c) => !isNew || (c.after !== "0" && c.after !== "no"));
  const level = levelOf(after);
  const isEarly = !isNew && !!hero && level > levelOf(hero) && (hero.sheet?.xp ?? 0) < XP_FOR_LEVEL[level - 1];
  const answer = (isAccepted: boolean) => onAnswer({ isAccepted, note: note.trim() });

  return (
    <article className="proposalCard" aria-label={`Proposta di ${player}`}>
      <h4>{isNew ? `${player} ha creato ${after.name}` : `${player} propone ${changes.length === 1 ? "una modifica" : `${changes.length} modifiche`}`}</h4>
      {proposal.note && <p className="proposalNote">“{proposal.note}”</p>}
      {isEarly && <p className="warnText">Ha {formatXp(xpOf(hero))} PE: per il {level}° livello ne servono {formatXp(XP_FOR_LEVEL[level - 1])}. Se non usate l'esperienza puoi approvare lo stesso.</p>}
      {changes.length > 0 ? <ChangeList changes={changes} isNew={isNew} /> : <p className="muted">La scheda è già così: non resta niente da cambiare.</p>}
      {isNew && proposal.next.notes && <details><summary>Storia e personalità</summary><p className="preLine">{proposal.next.notes}</p></details>}
      <label>Nota per {player} <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Facoltativa" /></label>
      <div className="formActions">
        <button type="button" className="primaryButton" onClick={() => answer(true)}><Check size={18} /> Approva</button>
        <button type="button" className="btn" onClick={() => answer(false)}><X size={16} /> Rifiuta</button>
      </div>
    </article>
  );
}
