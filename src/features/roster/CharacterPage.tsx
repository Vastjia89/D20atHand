import { useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Coffee, Moon, Pencil, Plus, Printer, Waypoints, TrendingUp, Undo2 } from "lucide-react";
import { Thumb } from "../../shared/components/Thumb";
import { formatXp, rollD20 } from "../../shared/lib/encounterUtils";
import { matchClass } from "../../shared/srd/classes";
import { useSrd } from "../../shared/srd/useSrd";
import { useApp } from "../../app/providers/useApp";
import { entryOfSheet } from "../campaign/npc";
import { useCampaigns } from "../campaign/useCampaigns";
import { useEncounter } from "../encounter/hooks/useEncounter";
import { RestPanel } from "./components/RestPanel";
import { RosterDetailContent } from "./components/RosterDetailContent";
import { RosterForm } from "./components/RosterForm";
import { useRoster } from "./hooks/useRoster";
import { MAX_LEVEL, canLevelUp, classLabel, classLevels, entriesOf, formatBonus, levelOf, nextLevelXp, patchSheet, xpOf } from "./rules";
import { FeaturesTab } from "./sheet/FeaturesTab";
import { GearTab } from "./sheet/GearTab";
import { LevelUpPanel } from "./sheet/LevelUpPanel";
import { MainTab } from "./sheet/MainTab";
import { SpellsTab } from "./sheet/SpellsTab";
import type { SheetRoll } from "./sheet/sheet.types";
import type { RosterEntity } from "./types";

const TABS = { scheda: "Scheda", incantesimi: "Incantesimi", equipaggiamento: "Equipaggiamento", privilegi: "Privilegi" };
type Tab = keyof typeof TABS;
type RollMode = "normale" | "vantaggio" | "svantaggio";

/** Scheda di un personaggio: `/roster/<id>`, oppure `/roster/nuovo` per crearne uno. */
export default function CharacterPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { entities, status } = useRoster();
  const entity = entities.find((e) => e.id === id);
  const isNew = id === "nuovo";
  const entry = entryOfSheet(useApp().state.campaign.entries, id);

  if (!entity && !isNew) {
    if (status === "loading") return <div className="loadingState">Apro la scheda...</div>;
    return <div className="emptyState"><p>Questo personaggio non c'è più.</p><Link className="btn" to="/roster">Torna ai personaggi</Link></div>;
  }

  if (isNew || params.has("modifica")) {
    return (
      <section className="rosterPage">
        <h2 className="sheetTitle">{isNew ? "Nuovo personaggio" : `Modifica ${entity!.name || "il PNG"}`}</h2>
        <RosterForm
          key={id}
          entity={entity}
          onSaved={(saved) => navigate(`/roster/${saved}`, { replace: true })}
          onCancel={() => (isNew ? navigate("/roster") : setParams({}, { replace: true }))}
        />
      </section>
    );
  }
  if (entity!.type !== "pc") {
    // Un PNG ha una pagina sola, nel diario della campagna
    if (entry) return <Navigate to={`/diary?voce=${entry.id}`} replace />;
    return (
      <section className="rosterPage">
        <SheetNav id={id} />
        <RosterDetailContent id={id} />
      </section>
    );
  }
  return <CharacterSheetView key={id} entity={entity!} />;
}

function SheetNav({ id, canPrint }: { id: string; canPrint?: boolean }) {
  return (
    <nav className="sheetNav" aria-label="Scheda">
      <Link className="btn" to="/roster"><ArrowLeft size={16} /> Personaggi</Link>
      <Link className="btn" to={`/roster/${id}?modifica`}><Pencil size={16} /> Modifica</Link>
      {canPrint && <Link className="btn" to={`/bonds?chi=${id}`}><Waypoints size={16} /> Legami</Link>}
      {canPrint && <Link className="btn" to={`/roster/${id}/stampa`}><Printer size={16} /> Stampa</Link>}
    </nav>
  );
}

function CharacterSheetView({ entity }: { entity: RosterEntity }) {
  const { updateEntity } = useRoster();
  const { entities: combatants } = useEncounter();
  const [params, setParams] = useSearchParams();
  const { data: classes } = useSrd("classes");
  const [tab, setTab] = useState<Tab>("scheda");
  const [rest, setRest] = useState<"breve" | "lungo" | null>(null);
  const [mode, setMode] = useState<RollMode>("normale");
  const [roll, setRoll] = useState<SheetRoll | null>(null);
  const [undo, setUndo] = useState<{ label: string; before: RosterEntity } | null>(null);
  const [xpInput, setXpInput] = useState("");

  const campaign = useCampaigns().campaigns.find((c) => c.id === entity.campaignId);
  const entries = entriesOf(entity, classes);
  const cls = classes?.find((c) => c.name === matchClass(entity.className));
  const level = levelOf(entity);
  const nextXp = nextLevelXp(entity);
  const sheet = entity.sheet ?? {};
  const fighter = combatants.find((c) => c.source && "rosterId" in c.source && c.source.rosterId === entity.id);
  const isLeveling = params.has("livello") && level < MAX_LEVEL;

  const change = (next: RosterEntity, label?: string) => {
    // Annulla riporta all'ultima azione con un nome; le altre modifiche si correggono con un tocco
    setUndo(label ? { label, before: entity } : null);
    updateEntity(next);
  };

  const rollCheck = (title: string, bonus: number) => {
    const dice = mode === "normale" ? [rollD20()] : [rollD20(), rollD20()];
    const kept = mode === "svantaggio" ? Math.min(...dice) : Math.max(...dice);
    const isAttack = title.includes("colpire") || title.startsWith("Attacco");
    setRoll({
      title,
      total: kept + bonus,
      detail: `d20: ${dice.join(" e ")}${dice.length > 1 ? ` (${mode})` : ""} ${formatBonus(bonus)}`,
      tone: isAttack && kept === 20 ? "critical" : isAttack && kept === 1 ? "failure" : undefined,
    });
  };

  const addXp = () => {
    const amount = Math.trunc(Number(xpInput)) || 0;
    if (!amount) return;
    change(patchSheet(entity, { xp: Math.max(0, xpOf(entity) + amount) }), `${formatXp(amount)} PE`);
    setXpInput("");
  };

  const shared = { entity, cls, entries, onChange: change };
  const rolls = { onRoll: rollCheck, onResult: setRoll };

  return (
    <section className="rosterPage characterSheet">
      <SheetNav id={entity.id} canPrint />
      <header className="sheetHeader">
        <Thumb imageKey={`roster/${entity.id}`} size={72} />
        <div>
          <h2>{entity.name}</h2>
          <p>
            {[sheet.subrace ?? entity.race, sheet.multiclass?.length ? `${classLabel(entity)}, ${level}° livello` : entity.className && `${entity.className} di ${level}° livello`, ...(sheet.multiclass?.length ? classLevels(entity).map((c) => c.subclass) : [sheet.subclass]), entity.background, entity.alignment].filter(Boolean).join(" · ") || `${level}° livello`}
            {(sheet.player || campaign) && <small>{[sheet.player && `Giocatore: ${sheet.player}`, campaign && `Campagna: ${campaign.name}`].filter(Boolean).join(" · ")}</small>}
          </p>
        </div>
        <div className="sheetActions">
          <button type="button" className="btn" aria-expanded={rest === "breve"} onClick={() => setRest(rest === "breve" ? null : "breve")}><Coffee size={16} /> Riposo breve</button>
          <button type="button" className="btn" aria-expanded={rest === "lungo"} onClick={() => setRest(rest === "lungo" ? null : "lungo")}><Moon size={16} /> Riposo lungo</button>
          {level < MAX_LEVEL && (
            <button type="button" className={`btn ${canLevelUp(entity) ? "levelReady" : ""}`} aria-expanded={isLeveling} onClick={() => setParams(isLeveling ? {} : { livello: "" }, { replace: true })}>
              <TrendingUp size={16} /> Sali al {level + 1}°
            </button>
          )}
        </div>
      </header>

      <div className="xpRow">
        <span>PE <strong>{formatXp(xpOf(entity))}</strong>{nextXp !== null && ` / ${formatXp(nextXp)}`}</span>
        <input type="number" inputMode="numeric" value={xpInput} onChange={(e) => setXpInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addXp()} placeholder="PE" aria-label="Punti esperienza da aggiungere" />
        <button type="button" className="btn" disabled={!Number(xpInput)} onClick={addXp}><Plus size={16} /> Aggiungi</button>
      </div>

      {!entity.className && <p className="formHint">Con classe, razza e abilità l'app calcola il resto. <Link className="btn" to={`/roster/${entity.id}?modifica`}>Completa la scheda</Link></p>}
      {fighter && (
        <p className="sheetNotice">
          <span>È in combattimento con {fighter.hpCurrent}/{fighter.hpMax} PF. Quando azzeri l'incontro puoi riportare qui i punti ferita.</span>
          <Link className="btn" to="/encounter">Vai all'incontro</Link>
        </p>
      )}
      {undo && (
        <p className="sheetNotice" role="status">
          <span>{undo.label}</span>
          <button type="button" className="btn" onClick={() => { updateEntity(undo.before); setUndo(null); }}><Undo2 size={16} /> Annulla</button>
        </p>
      )}
      {rest && <RestPanel key={rest} people={[entity]} kind={rest} onClose={() => setRest(null)} onRest={([next], summary) => { change(next, summary); setRest(null); }} />}
      {isLeveling && <LevelUpPanel key={level} {...shared} onClose={() => setParams({}, { replace: true })} />}

      <div className="sheetTabs">
        <div className="diaryKinds" role="group" aria-label="Parti della scheda">
          {(Object.keys(TABS) as Tab[]).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</button>)}
        </div>
        <label>Tiri di d20
          <select value={mode} onChange={(e) => setMode(e.target.value as RollMode)}>
            <option value="normale">Normali</option>
            <option value="vantaggio">Con vantaggio</option>
            <option value="svantaggio">Con svantaggio</option>
          </select>
        </label>
      </div>
      {!!sheet.exhaustion && <p className="warnText">Indebolimento {sheet.exhaustion}: svantaggio alle prove di caratteristica{sheet.exhaustion >= 3 && ", ai tiri per colpire e ai tiri salvezza"}.</p>}

      {tab === "scheda" && <MainTab {...shared} {...rolls} />}
      {tab === "incantesimi" && <SpellsTab {...shared} {...rolls} />}
      {tab === "equipaggiamento" && <GearTab {...shared} />}
      {tab === "privilegi" && <FeaturesTab entity={entity} entries={entries} />}

      {roll && (
        <div className={`sheetRoll ${roll.tone ?? ""}`} role="status">
          <strong>{roll.total}</strong>
          <span>{roll.title}<small>{roll.detail}</small></span>
          <button type="button" onClick={() => setRoll(null)} aria-label="Chiudi il risultato">×</button>
        </div>
      )}
    </section>
  );
}
