import { Brain, Heart, Shield, ShieldCheck, Sparkles, Sword, Wind, Zap } from "lucide-react";
import { AbilityScoreBar } from "../../../shared/components/AbilityScoreBar";
import { SrdSection } from "../../../shared/components/SrdSection";
import { feetToMeters } from "../../../shared/lib/encounterUtils";
import { useSrd } from "../../../shared/srd/useSrd";
import type { RosterEntity } from "../types";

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

/** I valori di gioco di un PNG o di una creatura, con le azioni della scheda ufficiale. */
export function SheetValues({ entity }: { entity: RosterEntity }) {
  return (
    <>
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
        <div className="specItem">
          <div className="specLabel"><Wind size={16} /> Velocità</div>
          <div className="specValue">{feetToMeters(entity.speed?.walk ?? 30)}</div>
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
    </>
  );
}
