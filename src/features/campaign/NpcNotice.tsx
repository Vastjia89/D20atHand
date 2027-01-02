import { useState } from "react";
import { Check, Download, Undo2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { downloadBackup } from "../../shared/persistence/downloadBackup";
import { persistenceService } from "../../shared/persistence/persistence.service";
import { doubtsOf, looseNpcs } from "./npc";
import { useNpcs } from "./useNpcs";

/** Racconta l'unione dei PNG e chiede al Master quello che l'app non può sapere. */
export function NpcNotice() {
  const { state, dispatch } = useApp();
  const { resolve } = useNpcs();
  const [error, setError] = useState("");
  const { entries, npcMerge } = state.campaign;
  const roster = state.roster.entities;
  const run = (work: Promise<unknown>) => work.catch((e) => { console.error(e); setError("Non è riuscito, e non è cambiato niente. Riprova."); });

  const alert = error && <p className="builderError" role="alert">{error}</p>;

  if (npcMerge === "off") {
    const loose = looseNpcs(roster, entries).length;
    return (
      <div className="campaignNotice">
        <p>I PNG sono ancora divisi tra diario e Personaggi{loose > 0 && `: ${loose} ${loose === 1 ? "ha" : "hanno"} solo la scheda`}.</p>
        <button type="button" className="btn" onClick={() => run(persistenceService.allowNpcMerge().then(() => window.location.reload()))}>Riuniscili</button>
        {alert}
      </div>
    );
  }

  const undo = () => {
    if (!window.confirm("Tornare ai dati di prima dell'unione dei PNG? Si perde tutto quello che hai scritto dopo, in tutta l'app.")) return;
    run(persistenceService.undoNpcMerge().then(() => window.location.reload()));
  };
  const save = async () => {
    const copy = await persistenceService.getNpcCopy();
    if (copy) downloadBackup(copy, "prima-dei-png-");
  };

  return (
    <>
      {npcMerge && !npcMerge.isSeen && (
        <div className="campaignNotice" role="status">
          <p>
            <strong>Ogni PNG adesso ha una voce sola.</strong>{" "}
            {[npcMerge.linked > 0 && `Riuniti con la loro scheda: ${npcMerge.linked}.`, npcMerge.created > 0 && `Aggiunti al diario perché avevano solo la scheda: ${npcMerge.created}.`].filter(Boolean).join(" ")}{" "}
            Le vecchie note delle schede sono nel Segreto.
          </p>
          <button type="button" className="btn primary" onClick={() => dispatch({ type: "CAMPAIGN_NPC_SEEN" })}><Check size={16} /> Va bene</button>
          <button type="button" className="btn" onClick={() => run(save())}><Download size={16} /> Copia di prima</button>
          <button type="button" className="btn" onClick={undo}><Undo2 size={16} /> Torna a prima</button>
          {alert}
        </div>
      )}
      {doubtsOf(roster, entries).map((doubt) => {
        const { sheet, entry } = doubt;
        return (
          <div key={sheet.id} className="campaignNotice">
            <p>
              <strong>{sheet.name}: è la stessa persona?</strong>{" "}
              C'è una scheda ({[sheet.role, `${sheet.hpMax} PF`].filter(Boolean).join(", ")}) e una voce del diario{entry.text.trim() ? `: "${entry.text.trim().slice(0, 80)}${entry.text.trim().length > 80 ? "..." : ""}"` : ", ancora senza testo"}.
            </p>
            <button type="button" className="btn primary" onClick={() => run(resolve(doubt, true))}>Sì, riuniscili</button>
            <button type="button" className="btn" onClick={() => run(resolve(doubt, false))}>No, sono due persone</button>
          </div>
        );
      })}
    </>
  );
}
