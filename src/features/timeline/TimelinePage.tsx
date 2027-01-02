import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LockKeyhole, Pencil, Plus, Trash2, Waypoints } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { peopleOf } from "../bonds/bonds";
import { emptyCalendar, clampDay, fromToday } from "../calendar/calendar";
import { CampaignTabs } from "../campaign/CampaignTabs";
import { useBook } from "../campaign/useBook";
import { useCampaigns } from "../campaign/useCampaigns";
import { rememberPlan } from "../session/nextPlan";
import { MomentForm, type MomentDraft } from "./MomentForm";
import { agoText, momentsOf, type Moment } from "./timeline";

const PARAM = "chi";

/** La storia della campagna in ordine, tutta o di una sola persona. */
export default function TimelinePage() {
  const { state, dispatch } = useApp();
  const { book, save } = useBook();
  const { campaigns, active } = useCampaigns();
  const [params, setParams] = useSearchParams();
  const [showSecrets, setShowSecrets] = useState(false);
  const [editing, setEditing] = useState<Moment | "nuovo" | null>(null);

  const calendar = book.calendar ?? emptyCalendar;
  const today = calendar.day;
  const people = peopleOf(state);
  const person = new Map(people.map((p) => [p.id, p]));
  const focus = person.get(params.get(PARAM) ?? "");
  const all = momentsOf(state, people);
  const mine = focus ? all.filter((m) => m.who.includes(focus.id)) : all;
  const secrets = mine.filter((m) => m.secret).length;
  const shown = mine.filter((m) => m.day !== undefined && (showSecrets || !m.secret));
  // Le sessioni con avvenimenti a cui manca il giorno della storia
  const undated = [...new Map(all.flatMap((m) => (m.source === "sessione" && m.day === undefined ? [[m.planId, m.planName] as const] : [])))]
    .map(([planId, planName]) => ({ planId, planName, count: all.filter((m) => m.source === "sessione" && m.planId === planId && m.day === undefined).length }));

  const groups: { key: string; title: string; note?: string; day: number; moments: Moment[] }[] = [];
  for (const m of shown) {
    const title = m.source === "passato" ? agoText(m.event) : `Giorno ${m.day}`;
    const last = groups.at(-1);
    if (last?.title === title) last.moments.push(m);
    else groups.push({ key: title, title, note: m.source === "passato" ? undefined : fromToday(m.day!, today), day: m.day!, moments: [m] });
  }
  const firstFuture = groups.findIndex((g) => g.day > today);

  const without = (id: string) => ({ past: (book.past ?? []).filter((e) => e.id !== id), calendar: { ...calendar, events: calendar.events.filter((e) => e.id !== id) } });
  const store = (draft: MomentDraft, old?: Moment) => {
    if (old?.source === "sessione") {
      dispatch({ type: "SESSION_EVENT_EDIT", payload: { planId: old.planId, eventId: old.id, changes: { day: draft.day, who: draft.who } } });
    } else {
      const id = old?.id ?? crypto.randomUUID();
      const rest = without(id);
      const common = { id, text: draft.text, who: draft.who, ...(draft.secret && { secret: true }) };
      save(draft.when === "prima"
        ? { ...rest, past: [...rest.past, { ...common, n: draft.n, unit: draft.unit }] }
        : { ...rest, calendar: { ...rest.calendar, events: [...rest.calendar.events, { ...common, day: draft.day }] } });
      if (draft.secret) setShowSecrets(true);
    }
    setEditing(null);
  };

  return (
    <section className="rosterPage timelinePage">
      <CampaignTabs />
      <header className="pageHeader">
        <h2 className="pageTitle">Cronologia</h2>
        <p className="muted">Che cosa è successo, quando e chi c'era. Comprende gli eventi del calendario e gli avvenimenti delle sessioni.</p>
      </header>

      {campaigns.length > 0 && !active ? <div className="emptyState">Ogni campagna conta i suoi giorni: scegline una in alto per vederne la storia.</div> : (
        <>
          <div className="bondTools">
            <label className="diceField">La storia di
              <select value={focus?.id ?? ""} onChange={(e) => setParams(e.target.value ? { [PARAM]: e.target.value } : {})}>
                <option value="">Tutti</option>
                {people.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.kind})</option>)}
              </select>
            </label>
            {focus && <Link className="btn" to={`/bonds?chi=${focus.id}`}><Waypoints size={16} /> I suoi legami</Link>}
            {secrets > 0 && <label className="checkLabel"><input type="checkbox" checked={showSecrets} onChange={(e) => setShowSecrets(e.target.checked)} /> Mostra i segreti ({secrets})</label>}
            <button type="button" className="primaryButton" onClick={() => setEditing("nuovo")}><Plus size={16} /> Nuovo evento</button>
          </div>

          {editing === "nuovo" && <MomentForm people={people} who={focus ? [focus.id] : []} today={today} onSave={(d) => store(d)} onCancel={() => setEditing(null)} />}

          {undated.map((u) => <UndatedRow key={u.planId} name={u.planName} count={u.count} today={today} onAssign={(day) => dispatch({ type: "SESSION_EVENTS_DAY", payload: { planId: u.planId, day } })} />)}

          {shown.length === 0 && <div className="emptyState">{focus ? `Nessun evento con ${focus.name}.` : "Ancora nessun evento. Aggiungi il primo, anche un fatto accaduto prima della campagna."}</div>}
          <ol className="timeline">
            {groups.map((g, i) => (
              <li key={`${g.key}-${i}`} className={g.day > today ? "future" : g.day === today ? "today" : ""}>
                {i === firstFuture && <p className="timelineNow">Oggi è il giorno {today}. Da qui in poi non è ancora successo.</p>}
                <h3>{g.title} {g.note && <small>{g.note}</small>}</h3>
                <ul>
                  {g.moments.map((m) => (
                    <li key={m.id}>
                      {editing && editing !== "nuovo" && editing.id === m.id
                        ? <MomentForm moment={m} people={people} who={[]} today={today} onSave={(d) => store(d, m)} onCancel={() => setEditing(null)} />
                        : (
                          <>
                            <div className="momentText">
                              <p>{m.secret && <LockKeyhole size={14} aria-label="Segreto" />} {m.text}</p>
                              <p className="momentMeta">
                                {m.source === "sessione" && <Link to="/session" onClick={() => rememberPlan(m.planId)}>{m.planName}</Link>}
                                {m.source === "legame" && <span>Legame cambiato</span>}
                                {m.source !== "legame" && m.who.map((id) => <button key={id} type="button" onClick={() => setParams({ [PARAM]: id })}>{person.get(id)?.name}</button>)}
                              </p>
                            </div>
                            <div className="bondActions">
                              {m.source === "legame" ? <Link className="btn" aria-label={`Apri il legame: ${m.text}`} to={`/bonds?chi=${m.who[0]}`}><Waypoints size={16} /></Link>
                                : <button type="button" className="btn" aria-label={`Modifica: ${m.text}`} onClick={() => setEditing(m)}><Pencil size={16} /></button>}
                              {(m.source === "evento" || m.source === "passato") && <button type="button" className="btn" aria-label={`Elimina: ${m.text}`}
                                onClick={() => window.confirm(`Eliminare "${m.text}"? Non si può annullare.`) && save(without(m.id))}><Trash2 size={16} /></button>}
                            </div>
                          </>
                        )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

function UndatedRow({ name, count, today, onAssign }: { name: string; count: number; today: number; onAssign: (day: number) => void }) {
  const [day, setDay] = useState(String(today));
  return (
    <form className="sheetNotice" onSubmit={(e) => { e.preventDefault(); onAssign(clampDay(Number(day))); }}>
      <span><strong>{name}</strong>: {count === 1 ? "1 avvenimento non ha" : `${count} avvenimenti non hanno`} ancora un giorno della storia.</span>
      <label className="undatedDay">Giorno <input type="number" min={1} inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value)} /></label>
      <button type="submit" className="btn">Metti in ordine</button>
    </form>
  );
}
