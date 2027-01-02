import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { RefreshCw, SkipForward, Undo2, Sword, Zap } from "lucide-react";
import { useState } from "react";
import { OpenScreenButton } from "../players/OpenScreenButton";
import EncounterBuilder from "./EncounterBuilder";
import { useEncounter } from "./hooks/useEncounter";
import { FightEndPanel } from "./components/FightEndPanel";
import { sheetResults } from "./fightResults";
import { useRoster } from "../roster/hooks/useRoster";
import { CombatLog } from "./components/CombatLog";
import { CombatantCard } from "./components/CombatantCard";
import { SceneCastPanel } from "./components/SceneCastPanel";

export default function EncounterPage() {
  const { entities, activeIndex, round, nextTurn, resetEncounter, reorderEntities, undo, past, log } = useEncounter();
  const [view, setView] = useState<'builder' | 'tracker'>(entities.length > 0 ? 'tracker' : 'builder');

  const [isEnding, setIsEnding] = useState(false);
  const { entities: roster } = useRoster();
  const results = sheetResults(entities, roster);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = entities.findIndex((e) => e.id === active.id);
      const newIndex = entities.findIndex((e) => e.id === over.id);
      const newOrder = arrayMove(entities, oldIndex, newIndex);
      reorderEntities(newOrder);
    }
  };

  const handleReset = () => {
    // Con dei personaggi in campo si sceglie prima cosa riportare sulle schede
    if (results.length > 0) setIsEnding(!isEnding);
    else if (window.confirm("Terminare l'incontro e togliere tutti i combattenti?")) resetEncounter();
  };

  const activeEntity = entities[activeIndex];

  return (
    <div className="encounterPage">
      <nav className="viewToggle">
        <button className={view === 'builder' ? 'active' : ''} onClick={() => setView('builder')}>
          Costruttore
        </button>
        <button className={view === 'tracker' ? 'active' : ''} onClick={() => setView('tracker')}>
          Combattimento
        </button>
      </nav>

      <SceneCastPanel onFight={() => setView('tracker')} />

      {view === 'builder' ? (
        <EncounterBuilder onStarted={() => { setView('tracker'); window.scrollTo(0, 0); }} />
      ) : (
        <div className="trackerContainer">
          <header className="trackerHeader">
             <div className="combatStatus">
                <div className="roundCounter">
                   <span className="label">ROUND</span>
                   <span className="value">{round}</span>
                </div>
                <div className="turnIndicator">
                   {activeEntity ? (
                     <>
                       <Zap size={20} className="gold" />
                       <span>Tocca a: <strong>{activeEntity.name}</strong></span>
                     </>
                   ) : (
                     <span>Nessun combattente</span>
                   )}
                </div>
             </div>
             <div className="trackerActions">
                <OpenScreenButton mode="fight" />
                <button
                  className="btn btnUndo"
                  onClick={undo}
                  disabled={past.length === 0}
                  title={past.length > 0 ? `Annulla: ${past[past.length - 1].text}` : "Niente da annullare"}
                >
                  <Undo2 size={16} /> Annulla
                </button>
                <button className="btn btnReset" onClick={handleReset} disabled={entities.length === 0}>
                  <RefreshCw size={16} /> Azzera
                </button>
                <button className="btnNext" onClick={nextTurn} disabled={entities.length === 0}>
                  Turno Successivo <SkipForward size={18} />
                </button>
             </div>
          </header>

          {isEnding && results.length > 0 && (
            <FightEndPanel
              entities={entities}
              results={results}
              onFinish={() => { resetEncounter(); setIsEnding(false); }}
              onClose={() => setIsEnding(false)}
            />
          )}

          <div className="combatantList">
            <DndContext 
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext 
                items={entities.map(e => e.id)}
                strategy={verticalListSortingStrategy}
              >
                {entities.map((entity, index) => (
                  <CombatantCard 
                    key={entity.id} 
                    entity={entity} 
                    isActive={index === activeIndex}
                  />
                ))}
              </SortableContext>
            </DndContext>
            
            {entities.length === 0 && (
              <div className="emptyTracker">
                <Sword size={48} />
                <p>Nessun combattimento attivo. Usa il Costruttore per aggiungere mostri.</p>
                <button className="btn" onClick={() => setView('builder')}>Vai al Costruttore</button>
              </div>
            )}
          </div>

          <CombatLog log={log} />
        </div>
      )}
    </div>
  );
}

