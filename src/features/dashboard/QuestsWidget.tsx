import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { dueText } from "../calendar/calendar";
import { useBook } from "../campaign/useBook";
import { ofActive } from "../campaign/party";

/** Missioni aperte. Il segreto non compare mai: i giocatori possono vedere lo schermo. */
export function QuestsWidget() {
  const { campaign } = useApp().state;
  const today = useBook().book.calendar?.day ?? 1;
  const quests = ofActive(campaign.entries, campaign).filter((e) => e.kind === "Missione" && (e.quest ?? "In corso") === "In corso");
  return (
    <section className="dashboardWidget">
      <header className="widgetHeader">
        <BookOpen size={20} />
        <h3>Missioni in corso</h3>
        <Link to="/diary">Apri il diario</Link>
      </header>
      <div className="widgetBody">
        {quests.length === 0 ? <p className="muted">Nessuna missione in corso. Quando ne scrivi una nel diario, la ritrovi qui.</p> : (
          <ul className="homeList">
            {quests.map((q) => (
              <li key={q.id}>
                <Link to={`/diary?voce=${q.id}`}>
                  <span className="homeList__main"><strong>{q.name || "Senza nome"}</strong>{q.dueDay && <small className={q.dueDay < today ? "warnText" : ""}>{dueText(q.dueDay, today)}</small>}{q.text.trim() && <small className="clip">{q.text}</small>}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
