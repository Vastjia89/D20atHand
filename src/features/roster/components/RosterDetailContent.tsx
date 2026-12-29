import { useApp } from "../../../app/providers/useApp";
import { ImagePicker } from "../../images/ImagePicker";
import { AbilityScoreBar } from "../../../shared/components/AbilityScoreBar";
import { AddToEncounterButton } from "../../../shared/components/AddToEncounterButton";
import { ROSTER_TYPE_LABELS } from "../types";
import { rosterCombatant } from "../../encounter/combatants";
import { SrdSection } from "../../../shared/components/SrdSection";
import { useSrd } from "../../../shared/srd/useSrd";
import { Users, Heart, Shield, Zap, Brain, Sword, MessageSquare, ShieldCheck, Sparkles } from "lucide-react";

/** Tratti e azioni della scheda ufficiale da cui il PNG è partito. */
function BaseSheet({ id }: { id: string }) {
  const { data } = useSrd("monsters");
  const base = data?.find((m) => m.id === id);
  if (!base) return null;
  return (
    <>
      <p className="mutedText">Tratti e azioni dalla scheda ufficiale: {base.name}</p>
      <SrdSection title="Tratti" Icon={Sparkles} blocks={base.traits} />
      <SrdSection title="Azioni" Icon={Sword} blocks={base.actions} />
      <SrdSection title="Reazioni" Icon={ShieldCheck} blocks={base.reactions} />
      <SrdSection title="Azioni leggendarie" Icon={Sparkles} blocks={base.legendary} />
    </>
  );
}

interface RosterDetailContentProps {
  id: string;
}

export function RosterDetailContent({ id }: RosterDetailContentProps) {
  const { state, dispatch } = useApp();
  const entity = state.roster.entities.find(e => e.id === id);

  if (!entity) return <div className="emptyState">Eroe non trovato tra i personaggi.</div>;

  const alreadyIn =
    entity.type === "pc" &&
    state.encounter.entities.some((e) => e.source && "rosterId" in e.source && e.source.rosterId === id);

  const addToEncounter = () => {
    dispatch({ type: "ENCOUNTER_ADD", payload: rosterCombatant(entity) });
    dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" });
  };

  return (
    <div className="detailContentWrapper rosterDetail">
      <header className="detailHeader">
        <div className="headerIcon">
          <Users size={32} />
        </div>
        <div className="headerTitle">
          <h2>{entity.name}</h2>
          <p>{ROSTER_TYPE_LABELS[entity.type]} • {entity.role || entity.className || (entity.type === "pc" ? "Eroe" : "Scheda del Master")}</p>
        </div>
        <AddToEncounterButton onAdd={addToEncounter} alreadyIn={alreadyIn} />
      </header>

      <ImagePicker key={entity.id} imageKey={`roster/${entity.id}`} name={entity.name} />

      <div className="detailSpecsGrid">
        <div className="specItem">
          <div className="specLabel"><Heart size={16} /> Punti Ferita</div>
          <div className="specValue">{entity.hpCurrent ?? entity.hpMax} / {entity.hpMax}</div>
        </div>
        <div className="specItem">
          <div className="specLabel"><Shield size={16} /> Classe Armatura</div>
          <div className="specValue">{entity.ac}</div>
        </div>
        <div className="specItem">
          <div className="specLabel"><Zap size={16} /> Iniziativa</div>
          <div className="specValue">{(entity.initiativeBonus ?? 0) >= 0 ? "+" : ""}{entity.initiativeBonus ?? 0}</div>
        </div>
      </div>

      <AbilityScoreBar abilities={entity.abilities} />

      {entity.baseSrdId && <BaseSheet id={entity.baseSrdId} />}

      {(entity.attackBonus || entity.damageNote) && (
        <article className="detailDescription">
          <div className="articleHeader">
            <Sword size={20} />
            <h3>Capacità Offensive</h3>
          </div>
          <div className="articleContent">
            {entity.attackBonus && <p><strong>Bonus Attacco:</strong> +{entity.attackBonus}</p>}
            {entity.damageNote && <p><strong>Danno Tipico:</strong> {entity.damageNote}</p>}
          </div>
        </article>
      )}

      {entity.abilitiesNote && (
        <article className="detailDescription">
          <div className="articleHeader">
            <Brain size={20} />
            <h3>Tratti e Abilità</h3>
          </div>
          <div className="articleContent">
            <p>{entity.abilitiesNote}</p>
          </div>
        </article>
      )}

      {entity.notes && (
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
