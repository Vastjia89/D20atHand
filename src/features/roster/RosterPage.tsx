import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { 
  UserPlus, Users, Trash2, Shield, Heart, 
  Wind, Zap, ScrollText, Info, Search, Save, Edit3, X, Sparkles, Package
} from "lucide-react";
import { ABILITY_LABELS, type AbilityKey, type AbilityScores } from "../../shared/types/dnd";
import { AddToEncounterButton } from "../../shared/components/AddToEncounterButton";
import { abilityModifier, feetToMeters } from "../../shared/lib/encounterUtils";
import { Thumb } from "../../shared/components/Thumb";
import { isCaster, matchClass } from "../../shared/srd/classes";
import { SRD_CLASSES, SRD_RACES } from "../../shared/srd/srd";
import { ROSTER_TYPE_LABELS, type RosterEntity, type RosterEntityType } from "./types";
import { useRoster } from "./hooks/useRoster";
import { rosterCombatant } from "../encounter/combatants";
import { useEncounter } from "../encounter/hooks/useEncounter";
import { ImagePicker } from "../images/ImagePicker";
import { NewImageField } from "../images/NewImageField";
import { useSaveImage } from "../images/useSaveImage";
import { valuesFromSheet } from "./baseSheet";
import { BaseSheetSelect } from "./components/BaseSheetSelect";

// ===== Utils =====
/** Tiene visibile anche un valore salvato che non è nell'SRD. */
function withCurrent(options: string[], current: string): string[] {
  return !current || options.includes(current) ? options : [...options, current];
}

function isRosterType(v: string): v is RosterEntityType {
  return v === "pc" || v === "npc" || v === "mob";
}

export default function RosterPage() {
  const { entities: rosterEntities, addEntity, removeEntity, updateEntity } = useRoster();
  const { entities: combatants, addEntity: addEncounterEntity, sortByInitiative } = useEncounter();
  const idsInEncounter = new Set(combatants.map((c) => (c.source && "rosterId" in c.source ? c.source.rosterId : "")));

  // ===== Form State =====
  const formRef = useRef<HTMLElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [type, setType] = useState<RosterEntityType>("pc");
  const [name, setName] = useState("");
  const [level, setLevel] = useState(1);
  const [hpMax, setHpMax] = useState(10);
  const [ac, setAc] = useState<number>(13);
  const [walk, setWalk] = useState<number>(30);
  const [initiativeBonus, setInitiativeBonus] = useState(0);

  const [alignment, setAlignment] = useState("");
  const [race, setRace] = useState("");
  const [className, setClassName] = useState("");
  
  const [abilities, setAbilities] = useState<AbilityScores>({
    str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10,
  });

  const [notes, setNotes] = useState("");
  const [role, setRole] = useState("");
  const [baseSrdId, setBaseSrdId] = useState("");
  const [newImage, setNewImage] = useState<string | null>(null);
  const saveImage = useSaveImage();
  const [query, setQuery] = useState("");

  // ===== Actions =====
  function resetForm() {
    setEditingId(null);
    setName("");
    setType("pc");
    setLevel(1);
    setHpMax(10);
    setAc(13);
    setWalk(30);
    setInitiativeBonus(0);
    setAbilities({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
    setAlignment("");
    setRace("");
    setClassName("");
    setNotes("");
    setRole("");
    setBaseSrdId("");
    setNewImage(null);
  }

  // Su telefono il modulo sta sotto l'elenco: lo portiamo in vista.
  const showForm = () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });

  function loadForEdit(entity: RosterEntity) {
    showForm();
    setEditingId(entity.id);
    setName(entity.name);
    setType(entity.type);
    setLevel(entity.level ?? entity.cr ?? 1);
    setHpMax(entity.hpMax);
    setAc(entity.ac || 10);
    setWalk(entity.speed?.walk || 30);
    setInitiativeBonus(entity.initiativeBonus || 0);
    setAbilities(entity.abilities);
    setAlignment(entity.alignment || "");
    setRace(entity.race || "");
    setClassName(entity.className || "");
    setNotes(entity.notes || "");
    setRole(entity.role || "");
    setBaseSrdId(entity.baseSrdId || "");
    setNewImage(null);
  }

  async function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) return;

    const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.trunc(n)));
    const scores = { ...abilities };
    for (const k of Object.keys(scores) as AbilityKey[]) scores[k] = limit(scores[k], 1, 30);
    const validHp = limit(hpMax, 1, 9999);
    const validLevel = limit(level, type === "mob" ? 0 : 1, type === "mob" ? 30 : 20);

    const entity: RosterEntity = {
      // Conserva i campi che questo modulo non mostra
      ...rosterEntities.find((e) => e.id === editingId),
      id: editingId || crypto.randomUUID(),
      type,
      name: trimmed,
      level: type !== "mob" ? validLevel : undefined,
      cr: type === "mob" ? validLevel : undefined,
      hpMax: validHp,
      hpCurrent: validHp,
      ac,
      speed: { walk },
      abilities: scores,
      initiativeBonus,
      alignment,
      race,
      className,
      notes: notes.trim() || undefined,
      role: (type !== "pc" && role.trim()) || undefined,
      baseSrdId: (type !== "pc" && baseSrdId) || undefined,
    };

    if (editingId) {
       updateEntity(entity);
    } else {
       addEntity(entity);
       if (newImage) saveImage(`roster/${entity.id}`, newImage).catch(() => window.alert("Scheda creata, ma l'immagine non è stata salvata. Riprova aprendola."));
    }
    
    resetForm();
  }

  function addRosterToEncounter(entity: RosterEntity) {
    addEncounterEntity(rosterCombatant(entity));
    sortByInitiative();
  }

  const filtered = useMemo(() => {
    const list = rosterEntities ?? [];
    const q = query.trim().toLowerCase();
    return q ? list.filter(x => x.name.toLowerCase().includes(q)) : list;
  }, [rosterEntities, query]);

  return (
    <section className="rosterPageLayout">
      <aside className="rosterSidebar" ref={formRef}>
        <header className="sidebarHeader">
          {editingId ? <Edit3 size={20} className="gold" /> : <UserPlus size={20} />}
          <h2>{editingId ? "Modifica Personaggio" : "Nuovo Personaggio"}</h2>
          {editingId && (
            <button className="cancelEdit" onClick={resetForm} aria-label="Annulla modifica">
              <X size={16} />
            </button>
          )}
        </header>

        <div className="formGroup">
          <label>Tipo</label>
          <select value={type} onChange={(e) => isRosterType(e.target.value) && setType(e.target.value)}>
            <option value="pc">Personaggio Giocante (PG)</option>
            <option value="npc">Personaggio Non Giocante (PNG)</option>
            <option value="mob">Creatura / Mostro</option>
          </select>
        </div>

        <div className="formGroup">
          <label>Nome</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Es: Aelar, Capitano, Lupo..." />
        </div>

        {type !== "pc" && (
          <>
            <div className="formGroup">
              <label htmlFor="rosterRole">Ruolo</label>
              <input id="rosterRole" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Es: re, campione del torneo" maxLength={80} />
            </div>
            <div className="formGroup">
              <label htmlFor="rosterBase">Scheda ufficiale di partenza</label>
              <BaseSheetSelect
                id="rosterBase"
                value={baseSrdId}
                onChange={(monster) => {
                  setBaseSrdId(monster?.id ?? "");
                  if (!monster) return;
                  const values = valuesFromSheet(monster);
                  setHpMax(values.hpMax);
                  setAc(values.ac);
                  setWalk(values.speed.walk);
                  setAbilities(values.abilities);
                  setInitiativeBonus(values.initiativeBonus);
                }}
              />
            </div>
          </>
        )}

        <div className="formGroup">
          {editingId
            ? <ImagePicker key={editingId} imageKey={`roster/${editingId}`} name={name || "questa scheda"} />
            : <NewImageField value={newImage} onChange={setNewImage} />}
        </div>

        <div className="formGrid">
          <div className="formGroup">
            <label>{type === "mob" ? "GS" : "Livello"}</label>
            <input type="number" value={level} onChange={(e) => setLevel(Number(e.target.value))} />
          </div>
          <div className="formGroup">
            <label><Heart size={14} /> Punti Ferita</label>
            <input type="number" value={hpMax} onChange={(e) => setHpMax(Number(e.target.value))} />
          </div>
          <div className="formGroup">
            <label><Shield size={14} /> Classe Armatura</label>
            <input type="number" value={ac} onChange={(e) => setAc(Number(e.target.value))} />
          </div>
          <div className="formGroup">
            <label><Zap size={14} /> Bonus Iniziativa</label>
            <input type="number" value={initiativeBonus} onChange={(e) => setInitiativeBonus(Number(e.target.value))} />
          </div>
        </div>

        <div className="abilitiesEditor">
          {Object.keys(abilities).map((k) => (
            <div key={k} className="abilityInput">
              <label>{ABILITY_LABELS[k as AbilityKey]}</label>
              <input 
                type="number" 
                value={abilities[k as AbilityKey]} 
                min={1}
                max={30}
                onChange={(e) => {
                  const score = Number(e.target.value);
                  setAbilities(prev => ({ ...prev, [k]: score }));
                  // L'iniziativa è una prova di Destrezza; il bonus resta modificabile a mano.
                  if (k === "dex") setInitiativeBonus(abilityModifier(score));
                }}
              />
            </div>
          ))}
        </div>

        <details className="formDetails">
          <summary><Info size={14} /> Dettagli Classe & Razza</summary>
          <div className="detailsContent">
            <div className="formGroup">
              <label htmlFor="rosterClass">Classe</label>
              <select id="rosterClass" value={className} onChange={(e) => setClassName(e.target.value)}>
                <option value="">— Nessuna —</option>
                {withCurrent(SRD_CLASSES, className).map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="formGroup">
              <label htmlFor="rosterRace">Razza</label>
              <select id="rosterRace" value={race} onChange={(e) => setRace(e.target.value)}>
                <option value="">— Nessuna —</option>
                {withCurrent(SRD_RACES, race).map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
          </div>
        </details>

        <div className="formGroup">
          <label><ScrollText size={14} /> Note</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Background, tratti, segreti..." rows={3} />
        </div>

        <button className={`primaryButton fullSize ${editingId ? 'highlight' : ''}`} onClick={handleSave}>
          <Save size={18} /> {editingId ? "Aggiorna" : "Salva"}
        </button>
      </aside>

      <div className="rosterMain">
        <header className="rosterHeader">
          <div className="headerTitle">
            <Users size={24} />
            <h2>I tuoi personaggi ({filtered.length})</h2>
          </div>
          <button className="btn newCharacterBtn" onClick={() => { resetForm(); showForm(); }}>
            <UserPlus size={16} /> Nuovo
          </button>
          <div className="searchBar">
            <Search size={18} />
            <input 
              value={query} 
              onChange={(e) => setQuery(e.target.value)} 
              placeholder="Cerca tra i personaggi..." 
            />
          </div>
        </header>

        <div className="rosterGrid">
          {filtered.length === 0 ? (
            <div className="emptyState">Nessun personaggio trovato. Inizia a crearne uno!</div>
          ) : (
            filtered.map((e) => (
              <div 
                key={e.id} 
                className={`rosterCard ${editingId === e.id ? 'active' : ''}`}
                onClick={() => loadForEdit(e)}
              >
                <div className="cardBadge">{ROSTER_TYPE_LABELS[e.type]}</div>
                <div className="cardHeader">
                  <Thumb imageKey={`roster/${e.id}`} size={48} />
                  <h3><button className="cardTitleButton" title="Modifica">{e.name}</button></h3>
                  <div className="cardMeta">
                    {e.className && <span className="tag">{e.className} {e.level && `liv. ${e.level}`}</span>}
                    {e.role && <span className="tag">{e.role}</span>}
                    {e.race && <span className="tag">{e.race}</span>}
                  </div>
                </div>
                
                <div className="cardStats">
                  <div className="stat"><Heart size={14} /> {e.hpMax}</div>
                  <div className="stat"><Shield size={14} /> {e.ac}</div>
                  <div className="stat"><Zap size={14} /> {(e.initiativeBonus ?? 0) >= 0 ? "+" : ""}{e.initiativeBonus ?? 0}</div>
                  <div className="stat"><Wind size={14} /> {feetToMeters(e.speed?.walk ?? 30)}</div>
                </div>

                {e.notes && <p className="cardNotes">{e.notes}</p>}

                <div className="cardActions" onClick={e => e.stopPropagation()}>
                  <AddToEncounterButton
                    className="actionBtn"
                    onAdd={() => addRosterToEncounter(e)}
                    alreadyIn={e.type === "pc" && idsInEncounter.has(e.id)}
                  />
                  {isCaster(matchClass(e.className) ?? "") && (
                    <Link className="actionBtn small" to={`/spells?pg=${e.id}`} aria-label={`Incantesimi per ${e.name}`} title="I suoi incantesimi">
                      <Sparkles size={14} />
                    </Link>
                  )}
                  {matchClass(e.className) && (
                    <Link className="actionBtn small" to={`/items?pg=${e.id}`} aria-label={`Oggetti per ${e.name}`} title="Gli oggetti che può usare">
                      <Package size={14} />
                    </Link>
                  )}
                  <button className="actionBtn delete" aria-label={`Elimina ${e.name}`} onClick={() => removeEntity(e.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
