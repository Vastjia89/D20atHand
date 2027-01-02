import { Link, useLocation } from "react-router-dom";
import { useApp } from "../../../app/providers/useApp";
import { entryOfSheet, imageKeyOf } from "../../campaign/npc";
import { ImagePicker } from "../../images/ImagePicker";
import { AddToEncounterButton } from "../../../shared/components/AddToEncounterButton";
import { ROSTER_TYPE_LABELS } from "../types";
import { rosterCombatant } from "../../encounter/combatants";
import { BookOpen, LockKeyhole, MessageSquare, ScrollText, Users } from "lucide-react";
import { SheetValues } from "./SheetValues";

interface RosterDetailContentProps {
  id: string;
}

/** Lettura veloce durante il gioco. Di un PNG mostra anche storia e segreto, pure se non ha i valori. */
export function RosterDetailContent({ id }: RosterDetailContentProps) {
  const isOwnPage = useLocation().pathname === `/roster/${id}`;
  const { state, dispatch } = useApp();
  const entity = state.roster.entities.find(e => e.id === id);
  const entry = entity?.type === "pc" ? undefined : entryOfSheet(state.campaign.entries, id);

  if (!entity && !entry) return <div className="emptyState">Questo personaggio non c'è più.</div>;

  const name = entry?.name || entity?.name || "Senza nome";
  const alreadyIn =
    !!entity && entity.type !== "mob" &&
    state.encounter.entities.some((e) => e.source && "rosterId" in e.source && e.source.rosterId === id);

  const addToEncounter = () => {
    if (!entity) return;
    dispatch({ type: "ENCOUNTER_ADD", payload: rosterCombatant(entity) });
    dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" });
  };
  const close = () => dispatch({ type: "UI_CLOSE_DRAWER" });

  return (
    <div className="detailContentWrapper rosterDetail">
      <header className="detailHeader">
        <div className="headerIcon">
          <Users size={32} />
        </div>
        <div className="headerTitle">
          <h2>{name}</h2>
          <p>{entry ? [entry.kind, entry.role].filter(Boolean).join(" • ") : `${ROSTER_TYPE_LABELS[entity!.type]} • ${entity!.role || entity!.className || (entity!.type === "pc" ? "Eroe" : "Scheda del Master")}`}</p>
        </div>
        {entity && <AddToEncounterButton onAdd={addToEncounter} alreadyIn={alreadyIn} />}
      </header>

      <ImagePicker key={id} imageKey={entry ? imageKeyOf(entry) : `roster/${id}`} name={name} />

      {entry ? (
        <Link className="btn openSheet" to={`/diary?voce=${entry.id}`} onClick={close}><BookOpen size={16} /> Apri la sua pagina</Link>
      ) : !isOwnPage && (
        <Link className="btn openSheet" to={`/roster/${id}`} onClick={close}>
          <ScrollText size={16} /> Apri la scheda completa
        </Link>
      )}

      {entry?.text.trim() && (
        <article className="detailDescription">
          <div className="articleHeader"><MessageSquare size={20} /><h3>Cosa ricordare</h3></div>
          <div className="articleContent"><p className="npcText">{entry.text}</p></div>
        </article>
      )}
      {entry?.secret?.trim() && (
        <details className="sessionSecret npcSecret">
          <summary><LockKeyhole size={18} aria-hidden="true" /><span><strong>Segreto</strong><small>Solo per il Dungeon Master · tocca per leggerlo</small></span></summary>
          <p className="npcText">{entry.secret}</p>
        </details>
      )}

      {entity && <SheetValues entity={entity} />}

      {entity?.notes && (
        <article className="detailDescription">
          <div className="articleHeader">
            <MessageSquare size={20} />
            <h3>Note del Master</h3>
          </div>
          <div className="articleContent">
            <p>{entity.notes}</p>
          </div>
        </article>
      )}
    </div>
  );
}
