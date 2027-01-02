import { useState, useMemo } from "react";
import { useApp } from "../../app/providers/useApp";
import { MonsterFilters } from "../../shared/components/MonsterFilters";
import { activeMonsterFilters, matchesMonster, type MonsterFilterValues } from "../../shared/srd/monsterFilters";
import { filterByName } from "../../shared/srd/srd";
import { useSrd } from "../../shared/srd/useSrd";
import type { Monster } from "../../shared/srd/types";
import { 
  calculateDifficulty, 
  formatCr,
  formatXp,
  abilityModifier,
  rollD20,
  type EncounterDifficulty
} from "../../shared/lib/encounterUtils";

import { 
  Search, Shield, Heart, Plus, Save, 
  Users, Trash2, Sword, Skull, FolderOpen
} from "lucide-react";
import HomebrewEditor from "./HomebrewEditor";
import { useEncounterLibrary } from "./hooks/useEncounterLibrary";
import { partyOf } from "../campaign/party";
import { rosterCombatant } from "./combatants";
import type { EncounterEntity, HomebrewMonster, MonsterSelection } from "./types";

const DIFFICULTY_LABELS: Record<EncounterDifficulty, string> = {
  Trivial: "Sotto Facile",
  Easy: "Facile",
  Medium: "Medio",
  Hard: "Difficile",
  Deadly: "Mortale",
};

/** Quanti risultati mostrare nella colonna di ricerca. */
const MAX_RESULTS = 30;

function fromHomebrew(m: HomebrewMonster): MonsterSelection {
  return {
    id: crypto.randomUUID(),
    name: m.name,
    homebrewId: m.id,
    cr: m.cr,
    xp: m.xp,
    ac: m.ac,
    hpMax: m.hpMax,
    initiativeBonus: abilityModifier(m.abilities.dex),
  };
}

export default function EncounterBuilder({ onStarted }: { onStarted: () => void }) {
  const { state, dispatch } = useApp();
  const { entities: rosterEntities } = state.roster;

  // State
  const [partyLevels, setPartyLevels] = useState<number[]>([1, 1, 1, 1]);
  const [monsters, setMonsters] = useState<MonsterSelection[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<MonsterFilterValues>({});
  const { data: compendium, error: compendiumError } = useSrd("monsters");
  const [showHomebrew, setShowHomebrew] = useState(false);
  const [templateName, setTemplateName] = useState<string | null>(null); // null = modulo chiuso
  const library = useEncounterLibrary();
  const heroes = partyOf(rosterEntities, state.campaign);


  // Quando cambiano i personaggi salvati, i livelli del gruppo ripartono da loro
  const [syncedRoster, setSyncedRoster] = useState<typeof rosterEntities | null>(null);
  if (syncedRoster !== rosterEntities) {
    setSyncedRoster(rosterEntities);
    if (heroes.length > 0) setPartyLevels(heroes.map((p) => p.level || 1));
  }

  // L'elenco compare appena si scrive un nome o si sceglie un filtro
  const found = useMemo(() => {
    if (!compendium || (!searchQuery.trim() && activeMonsterFilters(filters).length === 0)) return null;
    return filterByName(compendium.filter((m) => matchesMonster(m, filters)), searchQuery);
  }, [compendium, searchQuery, filters]);

  const addMonster = (monster: Monster) => {
    setMonsters(prev => [...prev, {
      id: crypto.randomUUID(),
      name: monster.name,
      srdId: monster.id,
      cr: monster.cr,
      xp: monster.xp,
      ac: monster.ac,
      hpMax: monster.hp,
      initiativeBonus: abilityModifier(monster.abilities.dex),
    }]);
  };

  const removeMonster = (id: string) => {
    setMonsters(prev => prev.filter(m => m.id !== id));
  };

  // Difficulty calculation
  const stats = useMemo(() => {
    return calculateDifficulty(
      partyLevels,
      monsters.map(m => m.xp)
    );
  }, [partyLevels, monsters]);

  const difficultyColor = {
    Trivial: "#94a3b8",
    Easy: "#4ade80",
    Medium: "#fbbf24",
    Hard: "#fb923c",
    Deadly: "#f87171",
  }[stats.difficulty];

  const handleStartEncounter = () => {
    const replacesCombat = state.encounter.entities.length > 0;
    if (replacesCombat && !window.confirm("C'è già un incontro in corso. Vuoi sostituirlo?")) return;

    // Regola: le creature identiche condividono un solo tiro di iniziativa.
    const groupRolls = new Map<string, number>();
    const rollForGroup = (m: MonsterSelection) => {
      const key = m.srdId ?? m.homebrewId ?? m.name;
      if (!groupRolls.has(key)) groupRolls.set(key, rollD20() + m.initiativeBonus);
      return groupRolls.get(key)!;
    };

    const combatants: EncounterEntity[] = [
      ...heroes.map(rosterCombatant),
      ...monsters.map((m): EncounterEntity => ({
        id: crypto.randomUUID(),
        name: m.name,
        type: "monster",
        initiative: rollForGroup(m),
        hpMax: m.hpMax,
        hpCurrent: m.hpMax,
        ac: m.ac,
        conditions: [],
        source: m.srdId
          ? { srdId: m.srdId }
          : m.homebrewId ? { homebrewId: m.homebrewId } : undefined
      })),
    ];
    dispatch({ type: "ENCOUNTER_START", payload: combatants });
    onStarted();
  };

  const handleSaveTemplate = async (name: string) => {
    if (!name.trim()) return;
    const saved = await library.saveTemplate({
      id: crypto.randomUUID(),
      name: name.trim(),
      entities: monsters,
      difficulty: stats.difficulty,
      totalXp: stats.totalXp,
    });
    if (saved) setTemplateName(null);
  };

  return (
    <div className="builderContainer">
      {showHomebrew && (
        <HomebrewEditor 
          onClose={() => setShowHomebrew(false)} 
          onSave={async (m) => {
            const saved = await library.saveHomebrew(m);
            if (saved) setMonsters(prev => [...prev, fromHomebrew(m)]);
            return saved;
          }} 
        />
      )}
      <div className="builderHeader">

        <div className="titleGroup">
          <Sword size={24} className="gold" />
          <h2>Costruttore di Incontri</h2>
        </div>
        <div className="builderActions">
          <button
            className="btn primary iconify"
            onClick={handleStartEncounter}
            disabled={heroes.length + monsters.length === 0}
          >
            <Plus size={18} /> Inizia Incontro
          </button>
          <button
            className="btn secondary iconify"
            onClick={() => setTemplateName("")}
            disabled={monsters.length === 0}
            title={monsters.length === 0 ? "Aggiungi almeno un mostro" : undefined}
          >
            <Save size={18} /> Salva modello
          </button>
        </div>
      </div>

      {templateName !== null && (
        <form
          className="templateForm"
          onSubmit={e => {
            e.preventDefault();
            handleSaveTemplate(templateName);
          }}
        >
          <label htmlFor="templateName">Nome del modello</label>
          <input
            id="templateName"
            autoFocus
            value={templateName}
            onChange={e => setTemplateName(e.target.value)}
            placeholder="Es: Imboscata nel bosco"
          />
          <button type="submit" className="btn" disabled={!templateName.trim()}>Salva</button>
          <button type="button" className="btn secondary" onClick={() => setTemplateName(null)}>Annulla</button>
        </form>
      )}
      {library.error && <p className="builderError" role="alert">{library.error}</p>}

      <div className="builderGrid">
        {/* Left: Party Settings */}
        <section className="builderSection">
          <header className="sectionHeader">
            <Users size={18} />
            <h3>Il tuo gruppo</h3>
          </header>
          <div className="partyConfig">
             {partyLevels.map((lvl, idx) => (
                <div key={idx} className="partyMemberRow">
                  <span>{heroes[idx]?.name ?? `Eroe ${idx + 1}`}, livello</span>
                  <input 
                    type="number"
                    min={1}
                    max={20}
                    aria-label={`Livello dell'eroe ${idx + 1}`}
                    value={lvl}
                    onChange={e => {
                      const next = [...partyLevels];
                      next[idx] = Math.max(1, Math.min(20, Math.trunc(Number(e.target.value))));
                      setPartyLevels(next);
                    }}
                  />
                  <button
                    className="removeBtn"
                    aria-label={`Togli l'eroe ${idx + 1}`}
                    onClick={() => setPartyLevels(partyLevels.filter((_, i) => i !== idx))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
             ))}
             <button className="addBtn" onClick={() => setPartyLevels([...partyLevels, 1])}>
               + Aggiungi Membro
             </button>
          </div>

          <div className="difficultyGauge" style={{ borderLeftColor: difficultyColor }}>
            <div className="gaugeInfo">
              <span className="label">Difficoltà Stimata:</span>
              <strong style={{ color: difficultyColor }}>{DIFFICULTY_LABELS[stats.difficulty]}</strong>
            </div>
            <div className="xpBreakdown">
              <span>PE totali: {formatXp(stats.totalXp)}</span>
              <span>PE adeguati: {formatXp(stats.adjustedXp)}</span>
            </div>
          </div>
        </section>

        {/* Center: Added Monsters */}
        <section className="builderSection">
          <header className="sectionHeader">
             <Skull size={18} />
             <h3>Mostri Selezionati ({monsters.length})</h3>
          </header>
          <div className="monsterPile">
            {monsters.length === 0 ? (
              <div className="emptyState">Aggiungi mostri dal Compendio.</div>
            ) : (
              monsters.map(m => (
                <div key={m.id} className="monsterRow">
                  <div className="mInfo">
                    <strong>{m.name}</strong>
                    <span className="mMeta">GS {formatCr(m.cr)} • {formatXp(m.xp)} PE</span>
                  </div>
                  <div className="mStats">
                    <span title="Classe Armatura"><Shield size={12} /> {m.ac}</span>
                    <span title="Punti Ferita"><Heart size={12} /> {m.hpMax}</span>
                  </div>
                  <button className="removeBtn" aria-label={`Rimuovi ${m.name}`} onClick={() => removeMonster(m.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          {library.templates.length > 0 && (
            <div className="savedList">
              <h4><FolderOpen size={16} /> Modelli salvati</h4>
              {library.templates.map(tpl => (
                <div key={tpl.id} className="savedRow">
                  <button
                    className="savedLoad"
                    title="Sostituisce i mostri selezionati"
                    onClick={() => setMonsters(tpl.entities.map(m => ({ ...m, id: crypto.randomUUID() })))}
                  >
                    <strong>{tpl.name}</strong>
                    <span className="mMeta">{tpl.entities.length} mostri • {formatXp(tpl.totalXp)} PE</span>
                  </button>
                  <button
                    className="removeBtn"
                    aria-label={`Elimina il modello ${tpl.name}`}
                    onClick={() => {
                      if (window.confirm(`Eliminare il modello "${tpl.name}"?`)) library.removeTemplate(tpl.id);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Search & Library */}
        <section className="builderSection searchSidebar">
          <header className="sectionHeader">
            <Search size={18} />
            <h3>Compendio Mostri</h3>
          </header>
          <div className="searchBox">
            <input 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              placeholder="Cerca mostro..." 
              aria-label="Cerca mostro"
            />
          </div>
          {compendium && (
            <MonsterFilters monsters={compendium} values={filters} onChange={(changes) => setFilters((f) => ({ ...f, ...changes }))} />
          )}
          
          <button className="addHomebrewBtn" onClick={() => setShowHomebrew(true)}>
             <Plus size={14} /> Crea un tuo mostro
          </button>

          {library.homebrew.length > 0 && (
            <div className="savedList">
              <h4><Skull size={16} /> I tuoi mostri</h4>
              {library.homebrew.map(m => (
                <div key={m.id} className="savedRow">
                  <button className="savedLoad" onClick={() => setMonsters(prev => [...prev, fromHomebrew(m)])}>
                    <strong>{m.name}</strong>
                    <span className="mMeta">GS {formatCr(m.cr)} • {formatXp(m.xp)} PE</span>
                  </button>
                  <button
                    className="removeBtn"
                    aria-label={`Elimina il mostro ${m.name}`}
                    onClick={() => {
                      if (window.confirm(`Eliminare il mostro "${m.name}"?`)) library.removeHomebrew(m.id);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {compendiumError && <p className="builderError" role="status">{compendiumError}</p>}
          {found && (
            <p className="mMeta" role="status">
              {found.length === 0 ? "Nessun mostro trovato." : found.length > MAX_RESULTS
                ? `Trovati ${found.length} mostri: vedi i primi ${MAX_RESULTS}.`
                : `Trovati: ${found.length}`}
            </p>
          )}
          <div className="searchResults">
            {found?.slice(0, MAX_RESULTS).map(res => (
              <button key={res.id} className="resultItem" onClick={() => addMonster(res)}>
                <span className="resName">{res.name}</span>
                <small>GS {formatCr(res.cr)}</small>
                <Plus size={14} />
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="builderFooter">
        <div className="thresholds">
          <span>Soglie PE per il gruppo:</span>
          <span className="tag easy">Facile: {formatXp(stats.thresholds.easy)}</span>
          <span className="tag medium">Medio: {formatXp(stats.thresholds.medium)}</span>
          <span className="tag hard">Difficile: {formatXp(stats.thresholds.hard)}</span>
          <span className="tag deadly">Mortale: {formatXp(stats.thresholds.deadly)}</span>
        </div>
      </div>
    </div>
  );
}
