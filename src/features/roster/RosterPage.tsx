import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Heart, Package, Plus, Search, Shield, Smartphone, Sparkles, Trash2, UserPlus, Users, Wind, Zap } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { AddToEncounterButton } from "../../shared/components/AddToEncounterButton";
import { Thumb } from "../../shared/components/Thumb";
import { feetToMeters } from "../../shared/lib/encounterUtils";
import { isCaster, matchClass } from "../../shared/srd/classes";
import { filterByName } from "../../shared/srd/srd";
import { entryOfSheet } from "../campaign/npc";
import { activeCampaign, partyOf } from "../campaign/party";
import { rosterCombatant } from "../encounter/combatants";
import { useEncounter } from "../encounter/hooks/useEncounter";
import { PartyTable } from "./components/PartyTable";
import { useRoster } from "./hooks/useRoster";
import { classLabel, formatBonus } from "./rules";
import { ROSTER_TYPE_LABELS, type RosterEntity } from "./types";

const FILTERS: Array<{ value: "pc" | "others"; label: string }> = [{ value: "others", label: "Mostri" }, { value: "pc", label: "PG" }];

export default function RosterPage() {
  const navigate = useNavigate();
  const { entities, removeEntity } = useRoster();
  const { entities: combatants, addEntity: addCombatant, sortByInitiative } = useEncounter();
  const inFight = new Set(combatants.map((c) => (c.source && "rosterId" in c.source ? c.source.rosterId : "")));
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"pc" | "others">("others");

  const { campaign } = useApp().state;
  const active = activeCampaign(campaign);
  const heroes = partyOf(entities, campaign);
  const shown = useMemo(
    // I PNG stanno nel diario: qui restano solo quelli che non hanno ancora una voce
    () => filterByName(entities.filter((e) => (type === "pc" ? e.type === "pc" && (!active || e.campaignId === active.id) : e.type !== "pc" && !entryOfSheet(campaign.entries, e.id))), query),
    [entities, query, type, active, campaign.entries]
  );

  const nameOf = (id?: string) => campaign.campaigns?.find((c) => c.id === id)?.name;

  const addToFight = (entity: RosterEntity) => {
    addCombatant(rosterCombatant(entity));
    sortByInitiative();
  };

  const remove = (entity: RosterEntity) => {
    if (window.confirm(`Eliminare per sempre ${entity.name}? Si cancellano anche la scheda e l'immagine.`)) removeEntity(entity.id);
  };

  return (
    <section className="rosterPage">
      <header className="rosterHeader">
        <div className="headerTitle">
          <Users size={24} />
          <h2>Personaggi</h2>
        </div>
        <div className="partyActions">
          <Link className="primaryButton" to="/roster/crea"><UserPlus size={18} /> Crea un personaggio giocante</Link>
          <Link className="btn" to="/roster/nuovo"><Plus size={16} /> Scheda rapida</Link>
          <Link className="btn" to="/tavolo"><Smartphone size={16} /> Tavolo condiviso</Link>
          <Link className="btn" to="/diary?tipo=PNG"><BookOpen size={16} /> I PNG sono nel diario</Link>
        </div>
      </header>


      {heroes.length > 0 && <PartyTable people={heroes} />}

      {entities.length > 0 && (
        <div className="rosterTools">
          <div className="diaryKinds">
            {FILTERS.map((f) => (
              <button key={f.value} type="button" aria-pressed={type === f.value} onClick={() => setType(f.value)}>{f.label}</button>
            ))}
          </div>
          <div className="searchBar">
            <Search size={18} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca tra i personaggi..." aria-label="Cerca tra i personaggi" />
          </div>
        </div>
      )}

      <div className="rosterGrid">
        {shown.length === 0 && (
          <div className="emptyState">{query.trim() ? "Nessun personaggio trovato." : heroes.length ? "I personaggi giocanti sono nella tabella qui sopra. Qui ci saranno i mostri creati da te." : entities.length ? "Nessun personaggio in questo elenco." : "Qui ci saranno i personaggi del gruppo. Crea il primo con i pulsanti in alto."}</div>
        )}
        {shown.map((e) => {
          const className = matchClass(e.className);
          return (
            <div key={e.id} className="rosterCard" onClick={() => navigate(`/roster/${e.id}`)}>
              <div className="cardBadge">{ROSTER_TYPE_LABELS[e.type]}</div>
              <div className="cardHeader">
                <Thumb imageKey={`roster/${e.id}`} size={48} />
                <h3><Link to={`/roster/${e.id}`} onClick={(ev) => ev.stopPropagation()}>{e.name}</Link></h3>
                <div className="cardMeta">
                  {e.className && <span className="tag">{e.sheet?.multiclass?.length ? classLabel(e) : `${e.className} ${e.level ? `liv. ${e.level}` : ""}`}</span>}
                  {e.role && <span className="tag">{e.role}</span>}
                  {!active && e.type === "pc" && nameOf(e.campaignId) && <span className="tag">{nameOf(e.campaignId)}</span>}
                  {e.race && <span className="tag">{e.sheet?.subrace ?? e.race}</span>}
                </div>
              </div>

              <div className="cardStats">
                <div className="stat" title="Punti ferita"><Heart size={14} /> {e.hpCurrent ?? e.hpMax}/{e.hpMax}</div>
                <div className="stat" title="Classe Armatura"><Shield size={14} /> {e.ac ?? "—"}</div>
                <div className="stat" title="Iniziativa"><Zap size={14} /> {formatBonus(e.initiativeBonus ?? 0)}</div>
                <div className="stat" title="Velocità"><Wind size={14} /> {feetToMeters(e.speed?.walk ?? 30)}</div>
              </div>

              {e.notes && <p className="cardNotes">{e.notes}</p>}

              <div className="cardActions" onClick={(ev) => ev.stopPropagation()}>
                <AddToEncounterButton className="actionBtn" onAdd={() => addToFight(e)} alreadyIn={e.type === "pc" && inFight.has(e.id)} />
                {isCaster(className ?? "") && (
                  <Link className="actionBtn small" to={`/spells?pg=${e.id}`} aria-label={`Incantesimi per ${e.name}`} title="Gli incantesimi della sua classe"><Sparkles size={14} /></Link>
                )}
                {className && (
                  <Link className="actionBtn small" to={`/items?pg=${e.id}`} aria-label={`Oggetti per ${e.name}`} title="Gli oggetti che può usare"><Package size={14} /></Link>
                )}
                <button className="actionBtn delete" aria-label={`Elimina ${e.name}`} title="Elimina" onClick={() => remove(e)}><Trash2 size={14} /></button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
