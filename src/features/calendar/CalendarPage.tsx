import { useState } from "react";
import { Link } from "react-router-dom";
import { Footprints, History, Undo2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { CampaignTabs } from "../campaign/CampaignTabs";
import { ofActive } from "../campaign/party";
import { useBook } from "../campaign/useBook";
import { PACES, clampDay, dailyKm, dueText, emptyCalendar, forcedMarch, tripDays, type Calendar, type Pace } from "./calendar";

const formatKm = (km: number) => `${String(Math.round(km * 10) / 10).replace(".", ",")} km`;
const daysText = (n: number) => (n === 1 ? "1 giorno" : `${n} giorni`);

export default function CalendarPage() {
  const { campaign } = useApp().state;
  const { book, save } = useBook();
  const calendar = book.calendar ?? emptyCalendar;
  const { day: today, events } = calendar;
  const [undo, setUndo] = useState<{ text: string; before: Calendar } | null>(null);
  const [km, setKm] = useState("");
  const [pace, setPace] = useState<Pace>("normale");
  const [hours, setHours] = useState(8);
  const [isDifficult, setIsDifficult] = useState(false);

  const change = (next: Calendar, label?: string) => {
    setUndo(label ? { text: label, before: calendar } : null);
    save({ calendar: next });
  };
  const pass = (n: number) => change({ ...calendar, day: clampDay(today + n) }, n === 1 ? "È passato 1 giorno" : `Sono passati ${n} giorni`);
  const note = (at: number, what: string) => ({ id: crypto.randomUUID(), day: at, text: what });

  const trip = { km: Math.max(0, Number(km.replace(",", ".")) || 0), pace, hours, isDifficult };
  const length = tripDays(trip);
  const saves = forcedMarch(hours);
  const deadlines = ofActive(campaign.entries, campaign)
    .filter((e) => e.kind === "Missione" && e.dueDay && (e.quest ?? "In corso") === "In corso")
    .sort((a, b) => a.dueDay! - b.dueDay!);

  return (
    <section className="rosterPage calendarPage">
      <CampaignTabs />
      <header className="pageHeader">
        <h2 className="pageTitle">Calendario</h2>
        <p className="muted">I giorni passati nella storia, i viaggi e le scadenze.</p>
      </header>

      {undo && <p className="sheetNotice" role="status"><span>{undo.text}</span><button type="button" className="btn" onClick={() => { save({ calendar: undo.before }); setUndo(null); }}><Undo2 size={16} /> Annulla</button></p>}

      <div className="sheetColumns">
        <section className="sheetBox">
          <h3>Oggi nella storia</h3>
          <p className="bigHp"><strong>Giorno {today}</strong></p>
          <div className="formActions">
            <button type="button" className="primaryButton" onClick={() => pass(1)}>Passa 1 giorno</button>
            <button type="button" className="btn" onClick={() => pass(7)}>Passano 7 giorni</button>
          </div>
          <label className="diceField">Correggi il giorno
            <input type="number" min={1} value={today} onChange={(e) => change({ ...calendar, day: clampDay(Number(e.target.value)) })} />
          </label>
          <Link className="btn" to="/timeline"><History size={16} /> Gli eventi sono nella Cronologia</Link>
        </section>

        <section className="sheetBox">
          <h3>Scadenze delle missioni</h3>
          {deadlines.length === 0 ? <p className="muted">Apri una missione nel diario e scrivi il giorno in cui scade: comparirà qui.</p> : (
            <ul className="homeList">
              {deadlines.map((q) => (
                <li key={q.id}><Link to={`/diary?voce=${q.id}`}><span className="homeList__main"><strong>{q.name || "Senza nome"}</strong><small className={q.dueDay! < today ? "warnText" : ""}>Giorno {q.dueDay}, {dueText(q.dueDay!, today)}</small></span></Link></li>
              ))}
            </ul>
          )}
        </section>

        <section className="sheetBox wide">
          <h3>Viaggio</h3>
          <div className="formRow">
            <label>Distanza (km)<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} placeholder="Es: 90" maxLength={7} /></label>
            <label>Passo
              <select value={pace} onChange={(e) => setPace(e.target.value as Pace)}>
                {(Object.keys(PACES) as Pace[]).map((p) => <option key={p} value={p}>{PACES[p].label} ({formatKm(PACES[p].day)} al giorno)</option>)}
              </select>
            </label>
            <label>Ore al giorno<input type="number" min={1} max={24} value={hours} onChange={(e) => setHours(Math.min(24, Math.max(1, Math.trunc(Number(e.target.value)) || 1)))} /></label>
          </div>
          <label className="checkLabel"><input type="checkbox" checked={isDifficult} onChange={(e) => setIsDifficult(e.target.checked)} /> Terreno difficile: metà della distanza</label>
          {PACES[pace].effect && <p className="formHint">{PACES[pace].effect}.</p>}
          {saves.length > 0 && <p className="warnText">Marcia forzata: ogni giorno, alla fine di ogni ora oltre l'ottava, tiro salvezza su Costituzione con CD {saves.join(", ")}. Chi fallisce subisce un livello di indebolimento.</p>}
          {length > 0 && <p>Durata: <strong>{daysText(length)}</strong>, a {formatKm(dailyKm(trip))} al giorno. Arrivo: giorno {clampDay(today + length)}.</p>}
          <button type="button" className="primaryButton" disabled={!length} onClick={() => {
            const arrival = clampDay(today + length);
            change({ day: arrival, events: [...events, note(arrival, `Fine del viaggio: ${formatKm(trip.km)} a passo ${pace}, ${daysText(length)}`)] }, `Viaggio di ${daysText(length)}`);
            setKm("");
          }}><Footprints size={18} /> Viaggiate</button>
          <p className="muted">Valori dell'SRD per chi va a piedi. Con cavalcature volanti o navi scrivi i giorni a mano.</p>
        </section>

      </div>
    </section>
  );
}
