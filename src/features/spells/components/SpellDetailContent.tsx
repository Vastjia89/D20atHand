import { ScrollText, Sparkles } from "lucide-react";
import { SrdDetail, Spec } from "../../../shared/components/SrdDetail";
import { SrdSection } from "../../../shared/components/SrdSection";
import type { Spell } from "../../../shared/srd/types";

function levelLine(spell: Spell): string {
  const base = spell.level === 0
    ? `Trucchetto di ${spell.school.toLowerCase()}`
    : `${spell.school} di ${spell.level}° livello`;
  return spell.ritual ? `${base} (rituale)` : base;
}

export function SpellDetailContent({ index }: { index: string }) {
  return (
    <SrdDetail<Spell>
      file="spells"
      id={index}
      favoriteKey={`spells/${index}`}
      recent={{ type: "spell" }}
      icon={<Sparkles size={32} />}
      subtitle={levelLine}
    >
      {(spell) => (
        <>
          <div className="detailSpecsGrid">
            <Spec label="Tempo di lancio" value={spell.castingTime} />
            <Spec label="Gittata" value={spell.range} />
            <Spec label="Durata" value={spell.duration} />
            <Spec label="Componenti" value={spell.components.replace(/<\/?[bi]>/g, "")} wide />
            <Spec label="Classi" value={spell.classes.join(", ")} wide />
          </div>
          <SrdSection title="Descrizione" Icon={ScrollText} blocks={spell.desc} />
        </>
      )}
    </SrdDetail>
  );
}
