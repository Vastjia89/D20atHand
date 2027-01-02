import { Link } from "react-router-dom";
import { BookOpen, ListChecks, Play, Plus, Sword, UserPlus } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { ofActive, partyOf } from "../campaign/party";
import { nextPlan, rememberPlan } from "../session/nextPlan";
import { formatMinutes } from "../session/time";
import { OpenScreenButton } from "../players/OpenScreenButton";

const localDay = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const formatDay = (day: string, today: string) =>
  day === today ? "oggi" : new Date(`${day}T12:00`).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });

/** Quello che il Master ha lasciato a metà o deve ancora giocare. */
export function ResumePanel() {
  const { state } = useApp();
  const { plans, live } = state.session;
  const { entities: fighters, round, activeIndex } = state.encounter;
  const livePlan = plans.find((p) => p.id === live?.planId);
  const liveScene = livePlan?.scenes.find((s) => s.id === live?.sceneId);
  const today = localDay(new Date());
  const next = liveScene ? undefined : nextPlan(ofActive(plans, state.campaign), today);
  const toDo = next?.scenes.filter((s) => !s.done) ?? [];
  const minutes = toDo.reduce((sum, s) => sum + s.minutes, 0);
  const hasHeroes = partyOf(state.roster.entities, state.campaign).length > 0;

  return (
    <section className="homeResume" aria-label="Da dove riprendere">
      {fighters.length > 0 && (
        <div className="homeCard">
          <div>
            <small>Combattimento in corso</small>
            <h2>Round {round}{fighters[activeIndex] && `, tocca a ${fighters[activeIndex].name}`}</h2>
            <p>{fighters.length === 1 ? "1 combattente" : `${fighters.length} combattenti`} in campo</p>
          </div>
          <Link to="/encounter" className="btn primary"><Sword size={18} /> Torna al combattimento</Link>
        </div>
      )}
      {livePlan && liveScene && (
        <div className="homeCard">
          <div>
            <small>{live?.runningSince === null ? "Sessione in pausa" : "Sessione in corso"}</small>
            <h2>{livePlan.name || "Senza nome"}</h2>
            <p>Scena: {liveScene.title || "senza titolo"}</p>
          </div>
          <Link to="/session" className="btn primary" onClick={() => rememberPlan(livePlan.id)}><Play size={18} /> Torna alla sessione</Link>
        </div>
      )}
      {next && (
        <div className="homeCard">
          <div>
            <small>{next.scenes.some((s) => s.done || s.spent > 0) ? "Sessione da finire" : "Prossima sessione"}{next.date && `, ${formatDay(next.date, today)}`}</small>
            <h2>{next.name || "Senza nome"}</h2>
            <p>{toDo.length === 1 ? "1 scena da giocare" : `${toDo.length} scene da giocare`}{minutes > 0 && `, circa ${formatMinutes(minutes)}`}{toDo[0].title && `. Si parte da: ${toDo[0].title}`}</p>
          </div>
          <Link to="/session" className="btn primary" onClick={() => rememberPlan(next.id)}><ListChecks size={18} /> Apri la scaletta</Link>
        </div>
      )}
      {!liveScene && !next && (
        <div className="homeCard">
          <div>
            <small>Prossima sessione</small>
            <h2>Niente in programma</h2>
            <p>Prepara le scene della serata, con i tempi, i PNG e i mostri.</p>
          </div>
          <Link to="/session" className="btn primary"><Plus size={18} /> Prepara la sessione</Link>
        </div>
      )}
      <div className="homeActions">
        {fighters.length === 0 && <Link to="/encounter" className="btn iconify"><Sword size={16} /> Prepara un incontro</Link>}
        {hasHeroes && <Link to="/roster/crea" className="btn iconify"><UserPlus size={16} /> Crea un personaggio</Link>}
        <Link to="/campaign" className="btn iconify"><BookOpen size={16} /> Apri la campagna</Link>
        <OpenScreenButton mode="logo" />
      </div>
    </section>
  );
}
