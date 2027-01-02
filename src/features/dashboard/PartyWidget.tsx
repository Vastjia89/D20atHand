import { Link } from "react-router-dom";
import { UserPlus, Users } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { Thumb } from "../../shared/components/Thumb";
import { partyOf } from "../campaign/party";
import { canLevelUp, classLabel, levelOf, passivePerception } from "../roster/rules";

/** Il gruppo in breve. Riposi e punti esperienza restano nella pagina Personaggi. */
export function PartyWidget() {
  const { state } = useApp();
  const heroes = partyOf(state.roster.entities, state.campaign);
  return (
    <section className="dashboardWidget">
      <header className="widgetHeader">
        <Users size={20} />
        <h3>Il gruppo</h3>
        {heroes.length > 0 && <Link to="/roster">Riposi e PE</Link>}
      </header>
      <div className="widgetBody">
        {heroes.length === 0 ? (
          <>
            <p className="muted">Qui vedrai punti ferita, Classe Armatura e Percezione passiva dei personaggi giocanti.</p>
            <Link to="/roster/crea" className="btn iconify"><UserPlus size={16} /> Crea un personaggio giocante</Link>
          </>
        ) : (
          <ul className="homeList">
            {heroes.map((e) => {
              const hp = e.hpCurrent ?? e.hpMax;
              return (
                <li key={e.id}>
                  <Link to={`/roster/${e.id}`}>
                    <Thumb imageKey={`roster/${e.id}`} size={40} />
                    <span className="homeList__main">
                      <strong>{e.name}</strong>
                      <small>{[classLabel(e), `${levelOf(e)}° livello`].filter(Boolean).join(", ")}{canLevelUp(e) && <b> · può salire di livello</b>}</small>
                    </span>
                    <span className={`homeStats ${hp === 0 ? "down" : hp <= e.hpMax / 2 ? "hurt" : ""}`}>
                      <span><strong>{hp}</strong>/{e.hpMax} <abbr title="Punti ferita">PF</abbr></span>
                      <small><abbr title="Classe Armatura">CA</abbr> {e.ac ?? "—"} · <abbr title="Percezione passiva">Perc.</abbr> {passivePerception(e)}</small>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
