import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, BookOpen, History, LockKeyhole, Pencil, Plus, Shuffle, Trash2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import type { Bond, EntryKind } from "../campaign/campaign.reducer";
import { CampaignTabs } from "../campaign/CampaignTabs";
import { activeCampaign } from "../campaign/party";
import { BondForm } from "./BondForm";
import { BondGraph } from "./BondGraph";
import { PERSON_KINDS, PLAIN_COLOR, TONES, linesOf, peopleOf, sortSteps, stepAt, stepLabel, todayOf, type Line, type Person } from "./bonds";
import { PersonFace } from "./PersonFace";

const PARAM = "chi";
type Editing = { from: Person; to?: string; bond?: Bond; isChange?: boolean };

/** Chi è chi per chi: una mappa a nodi di personaggi, fazioni e luoghi. */
export default function BondsPage() {
  const { state, dispatch } = useApp();
  const { campaign } = state;
  const [params, setParams] = useSearchParams();
  const [showSecrets, setShowSecrets] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<EntryKind>("PNG");

  const people = peopleOf(state);
  const person = new Map(people.map((p) => [p.id, p]));
  const focus = person.get(params.get(PARAM) ?? "");
  const lines = linesOf(campaign, people, showSecrets);
  const isNear = (from: string, to: string) => !focus || from === focus.id || to === focus.id;
  const listed = lines.filter((l) => isNear(l.from, l.to));
  const secrets = (campaign.bonds ?? []).filter((b) => b.secret && person.has(b.from) && person.has(b.to) && isNear(b.from, b.to)).length;
  const alone = people.filter((p) => !lines.some((l) => l.from === p.id || l.to === p.id));
  const dayOf = (p: Person) => todayOf(campaign, p);

  const pick = (id?: string) => { setEditing(null); setParams(id ? { [PARAM]: id } : {}); };
  const addPerson = () => {
    const id = crypto.randomUUID();
    dispatch({ type: "CAMPAIGN_ADD", payload: { id, kind, name: name.trim(), text: "", links: [], plans: [], campaignId: activeCampaign(campaign)?.id } });
    setName("");
    pick(id);
  };

  return (
    <section className="rosterPage bondsPage">
      <CampaignTabs />
      <header className="pageHeader">
        <h2 className="pageTitle">Legami</h2>
        <p className="muted">Chi conosce chi, e che cosa prova per l'altro. Tocca una persona per vedere solo i suoi legami.</p>
      </header>

      <div className="bondTools">
        <label className="diceField">Guarda
          <select value={focus?.id ?? ""} onChange={(e) => pick(e.target.value)}>
            <option value="">Tutta la mappa</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.kind})</option>)}
          </select>
        </label>
        {secrets > 0 && <label className="checkLabel"><input type="checkbox" checked={showSecrets} onChange={(e) => setShowSecrets(e.target.checked)} /> Mostra i segreti ({secrets})</label>}
      </div>

      {focus && (
        <div className="bondFocus">
          <button type="button" className="btn" onClick={() => pick()}><ArrowLeft size={16} /> Tutta la mappa</button>
          <Link className="btn" to={focus.to}><BookOpen size={16} /> {focus.kind === "PG" ? "Apri la scheda" : "Apri nel diario"}</Link>
          <Link className="btn" to={`/timeline?chi=${focus.id}`}><History size={16} /> La sua storia</Link>
          <button type="button" className="primaryButton" disabled={people.length < 2} onClick={() => setEditing({ from: focus })}><Plus size={16} /> Nuovo legame</button>
        </div>
      )}

      {editing && (
        <BondForm key={`${editing.bond?.id}${editing.to}${editing.isChange}`} {...editing} people={people} today={dayOf(editing.from)} onCancel={() => setEditing(null)}
          onSave={(bond) => {
            dispatch({ type: "BOND_SAVE", payload: bond });
            if (bond.secret) setShowSecrets(true);
            setEditing(null);
          }} />
      )}

      {(focus || lines.length > 0) && (
        <>
          <BondGraph people={people} lines={lines} focus={focus} dayOf={dayOf} onPick={pick} />
          <ul className="bondLegend" aria-label="Colori dei legami">
            {Object.values(TONES).map((t) => <li key={t.label}><span style={{ background: t.color }} />{t.label}</li>)}
            <li><span style={{ background: PLAIN_COLOR }} />Senza nome</li>
          </ul>
        </>
      )}

      {listed.length > 0 && (
        <section className="sheetBox">
          <h3>{focus ? `I legami di ${focus.name}` : "Tutti i legami"}</h3>
          <ul className="bondList">
            {listed.map((line) => (
              <BondRow key={line.key} line={line} from={person.get(line.from)!} to={person.get(line.to)!} day={dayOf(person.get(line.from)!)} onPick={pick} onEdit={(e) => { setEditing(e); scrollTo({ top: 0, behavior: "smooth" }); }}
                onRemove={(bond) => window.confirm("Eliminare questo legame, compresi i suoi cambiamenti? Non si può annullare.") && dispatch({ type: "BOND_REMOVE", payload: { id: bond.id } })} />
            ))}
          </ul>
        </section>
      )}
      {focus && listed.length === 0 && <p className="muted">{people.length < 2 ? "Aggiungi un'altra persona qui sotto, poi collegale." : `${focus.name} non ha ancora legami. Aggiungi il primo con "Nuovo legame".`}</p>}

      {!focus && alone.length > 0 && (
        <section className="sheetBox">
          <h3>Ancora senza legami</h3>
          <div className="homeChips">{alone.map((p) => <button key={p.id} type="button" className="btn bondAlone" onClick={() => pick(p.id)}><PersonFace person={p} />{p.name} <small>{p.kind}</small></button>)}</div>
        </section>
      )}
      {people.length === 0 && <div className="emptyState">Qui compaiono i personaggi giocanti della campagna e i PNG, le fazioni e i luoghi del diario. Aggiungi il primo qui sotto.</div>}

      <form className="sheetBox" onSubmit={(e) => { e.preventDefault(); if (name.trim()) addPerson(); }}>
        <h3>Aggiungi alla mappa</h3>
        <div className="formRow">
          <label>Nome<input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Es: Vecchio Aldo" /></label>
          <label>Tipo<select value={kind} onChange={(e) => setKind(e.target.value as EntryKind)}>{PERSON_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
          <button type="submit" className="btn" disabled={!name.trim()}><Plus size={16} /> Aggiungi</button>
        </div>
        <p className="muted">La voce viene creata anche nel diario.</p>
      </form>
    </section>
  );
}

interface BondRowProps {
  line: Line;
  from: Person;
  to: Person;
  day: number;
  onPick: (id: string) => void;
  onEdit: (editing: Editing) => void;
  onRemove: (bond: Bond) => void;
}

function BondRow({ line: { bond }, from, to, day, onPick, onEdit, onRemove }: BondRowProps) {
  const step = bond && stepAt(bond, day);
  const others = bond ? sortSteps(bond.steps).filter((s) => s !== step) : [];
  const isFuture = (step?.day ?? 0) > day;
  return (
    <li style={{ borderLeftColor: step ? TONES[step.tone].color : PLAIN_COLOR }}>
      <div>
        <p>
          <button type="button" className="bondName" onClick={() => onPick(from.id)}>{from.name}</button>
          <span aria-label={bond?.isMutual ?? true ? "e" : "verso"}> {bond?.isMutual ?? true ? "↔" : "→"} </span>
          <button type="button" className="bondName" onClick={() => onPick(to.id)}>{to.name}</button>
        </p>
        <p>{bond?.secret && <LockKeyhole size={14} aria-label="Segreto" />} {step ? <><strong style={{ color: TONES[step.tone].color }}>{stepLabel(step)}</strong> <small>{TONES[step.tone].label}{step.day && `, dal giorno ${step.day}`}{isFuture && " (non ancora)"}</small></> : <span className="muted">Collegati nel diario</span>}</p>
        {others.map((s) => <p key={s.day ?? 0}><small>{(s.day ?? 0) > day ? "Poi" : "Prima"}: {stepLabel(s)}{s.day ? `, dal giorno ${s.day}` : ""}</small></p>)}
      </div>
      <div className="bondActions">
        {bond ? (
          <>
            <button type="button" className="btn" onClick={() => onEdit({ from, bond, isChange: true })}><Shuffle size={16} /> È cambiato</button>
            <button type="button" className="btn" aria-label={`Correggi il legame tra ${from.name} e ${to.name}`} onClick={() => onEdit({ from, bond })}><Pencil size={16} /></button>
            <button type="button" className="btn" aria-label={`Elimina il legame tra ${from.name} e ${to.name}`} onClick={() => onRemove(bond)}><Trash2 size={16} /></button>
          </>
        ) : <button type="button" className="btn" onClick={() => onEdit({ from, to: to.id })}><Pencil size={16} /> Dai un nome</button>}
      </div>
    </li>
  );
}
