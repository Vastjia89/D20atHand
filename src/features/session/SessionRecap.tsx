import { useState } from "react";
import { Copy, ScrollText } from "lucide-react";
import { buildRecap } from "./recap";
import type { SessionPlan } from "./session.reducer";

/** Resoconto della partita, composto dagli avvenimenti annotati. */
export function SessionRecap({ plan }: { plan: SessionPlan }) {
  const [onlyImportant, setOnlyImportant] = useState(false);
  const [message, setMessage] = useState("");
  const text = buildRecap(plan, onlyImportant);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Resoconto copiato.");
    } catch {
      setMessage("Copia non riuscita: seleziona il testo a mano.");
    }
  };

  return (
    <section className="sessionPanel sessionRecap">
      <h3><ScrollText size={18} aria-hidden="true" /> Resoconto</h3>
      <p className="muted">Raccoglie gli avvenimenti annotati. Gli appunti delle scene e il segreto non compaiono mai.</p>
      <label className="recapToggle">
        <input type="checkbox" checked={onlyImportant} onChange={(e) => { setOnlyImportant(e.target.checked); setMessage(""); }} />
        Solo gli avvenimenti importanti
      </label>
      {text ? <pre>{text}</pre> : <p>{onlyImportant ? "Nessun avvenimento importante." : "Ancora niente da raccontare."}</p>}
      {text && (
        <div className="sessionActions">
          <button className="btn" onClick={copy}><Copy size={16} /> Copia il resoconto</button>
          <span role="status">{message}</span>
        </div>
      )}
    </section>
  );
}
