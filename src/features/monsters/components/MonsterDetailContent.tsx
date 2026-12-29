import { Crown, Heart, ScrollText, ShieldCheck, Sparkles, Sword } from "lucide-react";
import { useApp } from "../../../app/providers/useApp";
import { AbilityScoreBar } from "../../../shared/components/AbilityScoreBar";
import { AddToEncounterButton } from "../../../shared/components/AddToEncounterButton";
import { SrdDetail } from "../../../shared/components/SrdDetail";
import { SrdSection } from "../../../shared/components/SrdSection";
import { abilityModifier, formatCr, formatXp, rollD20 } from "../../../shared/lib/encounterUtils";
import type { Monster } from "../../../shared/srd/types";

function MonsterTraits({ monster }: { monster: Monster }) {
  const rows: Array<[string, string | undefined]> = [
    ["Velocità", monster.speed],
    ["Tiri Salvezza", monster.saves],
    ["Abilità", monster.skills],
    ["Vulnerabilità ai Danni", monster.vulnerabilities],
    ["Resistenze ai Danni", monster.resistances],
    ["Immunità ai Danni", monster.immunities],
    ["Immunità alle Condizioni", monster.conditionImmunities],
    ["Sensi", monster.senses],
    ["Linguaggi", monster.languages],
  ];
  return (
    <div className="specItem infoList">
      {rows.filter(([, value]) => value).map(([label, value]) => (
        <div key={label}><strong>{label}:</strong> {value}</div>
      ))}
    </div>
  );
}

export function MonsterDetailContent({ index }: { index: string }) {
  const { state, dispatch } = useApp();

  const addToEncounter = (monster: Monster) => {
    // Regola: le creature identiche condividono l'iniziativa.
    const twin = state.encounter.entities.find(
      (e) => e.source && "srdId" in e.source && e.source.srdId === monster.id
    );
    dispatch({
      type: "ENCOUNTER_ADD",
      payload: {
        id: crypto.randomUUID(),
        name: monster.name,
        type: "monster",
        initiative: twin?.initiative ?? rollD20() + abilityModifier(monster.abilities.dex),
        hpMax: monster.hp,
        hpCurrent: monster.hp,
        ac: monster.ac,
        conditions: [],
        source: { srdId: monster.id },
      },
    });
    dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" });
  };

  return (
    <SrdDetail<Monster>
      file="monsters"
      id={index}
      favoriteKey={`monsters/${index}`}
      recent={{ type: "monster" }}
      withImage
      subtitle={(monster) => monster.type}
      actions={(monster) => <AddToEncounterButton onAdd={() => addToEncounter(monster)} />}
    >
      {(monster) => (
        <>
          <div className="detailSpecsGrid">
            <div className="specItem">
              <div className="specLabel"><ShieldCheck size={16} /> Classe Armatura</div>
              <div className="specValue">
                {monster.ac} {monster.acNote && <span className="mutedText">({monster.acNote})</span>}
              </div>
            </div>
            <div className="specItem">
              <div className="specLabel"><Heart size={16} /> Punti Ferita</div>
              <div className="specValue">{monster.hp} <span className="mutedText">({monster.hitDice})</span></div>
            </div>
            <div className="specItem">
              <div className="specLabel"><Sparkles size={16} /> Grado di Sfida</div>
              <div className="specValue">{formatCr(monster.cr)} ({formatXp(monster.xp)} PE)</div>
            </div>
          </div>

          <AbilityScoreBar abilities={monster.abilities} />
          <MonsterTraits monster={monster} />

          <SrdSection title="Tratti" Icon={Sparkles} blocks={monster.traits} />
          <SrdSection title="Azioni" Icon={Sword} blocks={monster.actions} />
          <SrdSection title="Reazioni" Icon={ShieldCheck} blocks={monster.reactions} />
          <SrdSection title="Azioni leggendarie" Icon={Crown} blocks={monster.legendary} />
          <SrdSection title="Descrizione" Icon={ScrollText} blocks={monster.desc} />
        </>
      )}
    </SrdDetail>
  );
}
