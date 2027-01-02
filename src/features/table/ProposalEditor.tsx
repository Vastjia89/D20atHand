import { useEffect, useState } from "react";
import { Send, TrendingUp, X } from "lucide-react";
import { useSrd } from "../../shared/srd/useSrd";
import { RosterForm } from "../roster/components/RosterForm";
import { MAX_LEVEL, entriesOf, levelOf } from "../roster/rules";
import { GearTab } from "../roster/sheet/GearTab";
import { LevelUpPanel } from "../roster/sheet/LevelUpPanel";
import { SpellsTab } from "../roster/sheet/SpellsTab";
import type { RosterEntity } from "../roster/types";
import { ChangeList } from "./ChangeList";
import { changesBetween } from "./proposal";
import { useSheetNames } from "./useSheetNames";

const TABS = { livello: "Livello", incantesimi: "Incantesimi", zaino: "Zaino", dati: "Dati" };
type Tab = keyof typeof TABS;
const KEY = "d20-at-hand:bozza";
type Draft = { base: RosterEntity; next: RosterEntity };

/** La bozza resta se il telefono ricarica la pagina. */
function readDraft(character: RosterEntity): Draft {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Draft | null;
    if (saved?.base.id === character.id) return saved;
  } catch {
    // Bozza illeggibile: si riparte dalla scheda
  }
  return { base: character, next: character };
}

/** Il giocatore prepara le modifiche su una copia. La scheda vera cambia solo se il DM approva. */
export function ProposalEditor({ character, isLive, onSend, onClose }: {
  character: RosterEntity; isLive: boolean; onSend: (base: RosterEntity, next: RosterEntity, note: string) => void; onClose: () => void;
}) {
  const names = useSheetNames();
  const { data: classes } = useSrd("classes");
  const [{ base, next }, setDraft] = useState(() => readDraft(character));
  const [tab, setTab] = useState<Tab>("livello");
  const [isLeveling, setIsLeveling] = useState(false);
  const [note, setNote] = useState("");
  const [version, setVersion] = useState(0);
  const changes = changesBetween(base, next, names);
  const entries = entriesOf(next, classes);
  const level = levelOf(next);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ base, next }));
    } catch {
      // Senza memoria del browser la bozza vale finché la pagina resta aperta
    }
  }, [base, next]);

  const change = (edited: RosterEntity) => setDraft({ base, next: edited });
  const close = () => { sessionStorage.removeItem(KEY); onClose(); };
  const shared = { entity: next, cls: entries[0]?.cls, entries, onChange: change };

  return (
    <section className="characterSheet playerSheet">
      <header className="playerBar">
        <h1>Proponi una modifica</h1>
        <button type="button" className="btn" onClick={() => (changes.length === 0 || window.confirm("Buttare via questa bozza?")) && close()}><X size={16} /> Annulla</button>
      </header>
      <p className="muted">Lavori su una copia di {base.name}. La scheda cambia solo se il DM approva.</p>

      <div className="sheetTabs">
        <div className="diaryKinds" role="group" aria-label="Che cosa vuoi cambiare">
          {(Object.keys(TABS) as Tab[]).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</button>)}
        </div>
      </div>

      {tab === "livello" && (isLeveling
        ? <LevelUpPanel key={level} {...shared} onClose={() => setIsLeveling(false)} />
        : (
          <section className="sheetBox">
            <h2>{next.name} è al {level}° livello</h2>
            {level < MAX_LEVEL
              ? <button type="button" className="primaryButton" onClick={() => setIsLeveling(true)}><TrendingUp size={18} /> Sali al {level + 1}°</button>
              : <p className="muted">È già al livello massimo.</p>}
          </section>
        ))}
      {tab === "incantesimi" && <SpellsTab {...shared} isPreparing onRoll={() => undefined} onResult={() => undefined} />}
      {tab === "zaino" && <GearTab {...shared} />}
      {tab === "dati" && (
        <RosterForm key={version} entity={next} onSubmit={(edited) => { change(edited); setVersion(version + 1); window.scrollTo({ top: document.body.scrollHeight }); }} onSaved={() => undefined} onCancel={() => setTab("livello")} />
      )}

      <section className="sheetBox proposalSend">
        <h2>Da inviare al DM <small>{changes.length}</small></h2>
        {changes.length === 0 ? <p className="muted">Ancora nessuna modifica.</p> : <ChangeList changes={changes} />}
        <label>Nota per il DM<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Facoltativa" /></label>
        <button type="button" className="primaryButton" disabled={changes.length === 0 || !isLive} onClick={() => { onSend(base, next, note.trim()); close(); }}><Send size={18} /> Invia al DM</button>
        {!isLive && <small>Puoi inviarla quando sei di nuovo collegato.</small>}
      </section>
    </section>
  );
}
