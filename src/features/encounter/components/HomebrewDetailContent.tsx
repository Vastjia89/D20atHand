import { useEffect, useState } from "react";
import { Heart, Shield, Sparkles, Sword } from "lucide-react";
import { AbilityScoreBar } from "../../../shared/components/AbilityScoreBar";
import { Thumb } from "../../../shared/components/Thumb";
import { DEFAULT_MONSTER_ICON, monsterIcon } from "../../../shared/icons/srdIcons";
import { ImagePicker } from "../../images/ImagePicker";
import { formatCr } from "../../../shared/lib/encounterUtils";
import { persistenceService } from "../../../shared/persistence/persistence.service";
import type { HomebrewMonster } from "../types";

export function HomebrewDetailContent({ id }: { id: string }) {
  const [monster, setMonster] = useState<HomebrewMonster | null>(null);
  const [message, setMessage] = useState("Caricamento...");

  useEffect(() => {
    let cancelled = false;
    persistenceService
      .getCustomMonsters()
      .then((list) => {
        if (cancelled) return;
        setMonster(list.find((m) => m.id === id) ?? null);
        setMessage("Questo mostro è stato eliminato.");
      })
      .catch(() => !cancelled && setMessage("Impossibile leggere i dati salvati."));
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!monster) return <div className="emptyState">{message}</div>;

  return (
    <div className="detailContentWrapper">
      <header className="detailHeader">
        <div className="headerIcon"><Thumb icon={monsterIcon(monster.type) ?? DEFAULT_MONSTER_ICON} size={40} /></div>
        <div className="headerTitle">
          <h2>{monster.name}</h2>
          <p>{monster.type} — creato da te</p>
        </div>
      </header>

      <ImagePicker key={id} imageKey={`homebrew/${id}`} name={monster.name} />

      <div className="detailSpecsGrid">
        <div className="specItem">
          <div className="specLabel"><Shield size={16} /> Classe Armatura</div>
          <div className="specValue">{monster.ac}</div>
        </div>
        <div className="specItem">
          <div className="specLabel"><Heart size={16} /> Punti Ferita</div>
          <div className="specValue">{monster.hpMax}</div>
        </div>
        <div className="specItem">
          <div className="specLabel"><Sparkles size={16} /> Grado di Sfida</div>
          <div className="specValue">{formatCr(monster.cr)} ({monster.xp} PE)</div>
        </div>
      </div>

      <AbilityScoreBar abilities={monster.abilities} />

      {monster.actions.length > 0 && (
        <article className="detailDescription">
          <div className="articleHeader"><Sword size={20} /><h3>Azioni</h3></div>
          <div className="articleContent">
            {monster.actions.map((a, i) => (
              <div key={i} className="abilityBlock">
                <strong className="abilityName">{a.name}</strong>
                <p>{a.desc}</p>
              </div>
            ))}
          </div>
        </article>
      )}
    </div>
  );
}
