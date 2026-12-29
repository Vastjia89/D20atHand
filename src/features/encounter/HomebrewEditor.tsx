import { useState } from "react";
import { 
  Sword, Shield, Heart, Plus, Save, 
  Trash2, X, Zap
} from "lucide-react";
import { ABILITY_LABELS, type AbilityKey } from "../../shared/types/dnd";
import { formatCr, xpForCr } from "../../shared/lib/encounterUtils";
import type { HomebrewMonster } from "./types";

const CR_VALUES = [0, 0.125, 0.25, 0.5, ...Array.from({ length: 30 }, (_, i) => i + 1)];

interface HomebrewEditorProps {
  onClose: () => void;
  /** Restituisce false se il salvataggio non è riuscito. */
  onSave: (monster: HomebrewMonster) => Promise<boolean>;
}

export default function HomebrewEditor({ onClose, onSave }: HomebrewEditorProps) {
  const [name, setName] = useState("");
  const [cr, setCr] = useState(1);
  const [ac, setAc] = useState(13);
  const [hpMax, setHpMax] = useState(15);
  const [type, setType] = useState("Umanoide");
  const [abilities, setAbilities] = useState<Record<AbilityKey, number>>({
    str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10
  });
  const [actions, setActions] = useState<Array<{ name: string; desc: string }>>([]);
  const [newAction, setNewAction] = useState({ name: "", desc: "" });

  const addAction = () => {
    if (!newAction.name || !newAction.desc) return;
    setActions([...actions, newAction]);
    setNewAction({ name: "", desc: "" });
  };

  const removeAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    const monster: HomebrewMonster = {
      id: crypto.randomUUID(),
      name: name.trim(),
      cr,
      xp: xpForCr(cr),
      ac,
      hpMax,
      type,
      abilities,
      actions,
      notes: ""
    };

    if (await onSave(monster)) onClose();
  };

  return (
    <div className="modalOverlay">
      <div className="homebrewEditor">
        <header className="modalHeader">
          <div className="title">
             <Sword className="gold" size={20} />
             <h2>Nuovo mostro</h2>
          </div>
          <button className="closeBtn" onClick={onClose} aria-label="Chiudi"><X size={20} /></button>
        </header>

        <div className="editorScroll">
          <section className="editorGroup">
            <label>Nome Creatura</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Es: Drago del Crepuscolo" />
          </section>

          <div className="editorGrid">
            <section className="editorGroup">
              <label>Tipo</label>
              <input value={type} onChange={e => setType(e.target.value)} />
            </section>
            <section className="editorGroup">
              <label>Grado Sfida</label>
              <select value={cr} onChange={e => setCr(Number(e.target.value))}>
                {CR_VALUES.map(v => <option key={v} value={v}>{formatCr(v)}</option>)}
              </select>
            </section>
            <section className="editorGroup">
              <label>PE</label>
              <output>{xpForCr(cr)}</output>
            </section>
          </div>

          <div className="editorGrid">
            <section className="editorGroup">
              <label><Shield size={14} /> Classe Armatura</label>
              <input type="number" value={ac} onChange={e => setAc(Number(e.target.value))} />
            </section>
            <section className="editorGroup">
              <label><Heart size={14} /> Punti Ferita</label>
              <input type="number" value={hpMax} onChange={e => setHpMax(Number(e.target.value))} />
            </section>
          </div>

          <section className="editorGroup">
            <label>Caratteristiche</label>
            <div className="abilitiesGrid">
               {Object.keys(abilities).map(k => (
                 <div key={k} className="abilityField">
                    <span>{ABILITY_LABELS[k as AbilityKey]}</span>
                    <input 
                      type="number" 
                      value={abilities[k as AbilityKey]} 
                      onChange={e => setAbilities({...abilities, [k]: Number(e.target.value)})}
                    />
                 </div>
               ))}
            </div>
          </section>

          <section className="editorGroup">
            <label><Zap size={14} /> Azioni</label>
            <div className="actionsList">
               {actions.map((a, i) => (
                 <div key={i} className="actionItem">
                    <strong>{a.name}</strong>: {a.desc}
                    <button onClick={() => removeAction(i)}><Trash2 size={14} /></button>
                 </div>
               ))}
            </div>
            <div className="addActionForm">
               <input 
                 placeholder="Nome Azione..." 
                 value={newAction.name} 
                 onChange={e => setNewAction({...newAction, name: e.target.value})} 
               />
               <textarea 
                 placeholder="Descrizione (es: +5 a colpire, 2d6 danni)" 
                 value={newAction.desc} 
                 onChange={e => setNewAction({...newAction, desc: e.target.value})}
               />
               <button onClick={addAction}><Plus size={16} /> Aggiungi Azione</button>
            </div>
          </section>
        </div>

        <footer className="modalFooter">
           <button className="btn secondary" onClick={onClose}>Annulla</button>
           <button className="btn primary iconify" onClick={handleSave}>
             <Save size={18} /> Salva Mostro
           </button>
        </footer>
      </div>
    </div>
  );
}
