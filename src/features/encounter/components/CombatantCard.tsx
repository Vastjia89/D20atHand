import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Brain, Dices, Eye, EyeOff, GripVertical, MessageSquare, ScrollText, Shield, Trash2 } from "lucide-react";
import { rollD20 } from "../../../shared/lib/encounterUtils";
import { SrdText } from "../../../shared/components/SrdText";
import { useSrd } from "../../../shared/srd/useSrd";
import { CONDITIONS, isDead, isOut, isStable, maxHp, MAX_EXHAUSTION } from "../combatRules";
import { useEncounter } from "../hooks/useEncounter";
import { useOpenSheet } from "../hooks/useOpenSheet";
import type { EncounterEntity } from "../types";
import { MonsterActions } from "./MonsterActions";
import { Token } from "./Token";

const TOKEN_SIZE = 36;
const EXHAUSTION = "Indebolimento";

function statusLabel(e: EncounterEntity): string {
  if (isDead(e)) return "Morto";
  if (isStable(e)) return "Stabile";
  if (e.hpCurrent === 0) return e.type === "pc" ? "Morente" : "Sconfitto";
  return e.type === "pc" ? "Giocatore" : e.isNpc ? "PNG" : "Nemico";
}

function InitiativeInput({ entity }: { entity: EncounterEntity }) {
  const { updateEntity, sortByInitiative } = useEncounter();
  const [draft, setDraft] = useState<string | null>(null); // null = non in modifica

  const commit = () => {
    const value = Number(draft);
    if (draft?.trim() && Number.isInteger(value) && value !== entity.initiative) {
      updateEntity(entity.id, { initiative: value });
      sortByInitiative();
    }
    setDraft(null);
  };

  return (
    <input
      className="initValue"
      inputMode="numeric"
      aria-label={`Iniziativa di ${entity.name}`}
      title="Iniziativa: toccala per cambiarla"
      value={draft ?? entity.initiative}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    />
  );
}

function HpForm({ entity }: { entity: EncounterEntity }) {
  const { damage, heal, grantTempHp } = useEncounter();
  const [amount, setAmount] = useState("");
  const value = /^\d+$/.test(amount.trim()) ? Number(amount) : null;

  const apply = (change: (id: string, amount: number) => void) => {
    if (value === null) return;
    change(entity.id, value);
    setAmount("");
  };

  return (
    <form
      className="hpForm"
      onSubmit={(e) => {
        e.preventDefault();
        apply(damage);
      }}
    >
      <input
        inputMode="numeric"
        placeholder="PF"
        aria-label={`Punti ferita da applicare a ${entity.name}`}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <button type="submit" className="hpAction damage" disabled={!value || isDead(entity)}>Danno</button>
      <button type="button" className="hpAction heal" disabled={!value || isDead(entity)} onClick={() => apply(heal)}>
        Cura
      </button>
      <button
        type="button"
        className="hpAction"
        disabled={value === null}
        title="Punti ferita temporanei: non si sommano, resta il valore più alto. Scrivi 0 per toglierli."
        onClick={() => apply(grantTempHp)}
      >
        Temp.
      </button>
    </form>
  );
}

function DeathSaves({ entity }: { entity: EncounterEntity }) {
  const { deathSave, updateEntity } = useEncounter();
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const saves = entity.deathSaves ?? { successes: 0, failures: 0 };

  const roll = () => {
    const result = rollD20();
    setLastRoll(result);
    deathSave(entity.id, result);
  };

  const dots = (kind: "successes" | "failures", label: string) => (
    <div className={`deathDots ${kind}`}>
      <span>{label}</span>
      {[1, 2, 3].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${label}: ${n}`}
          aria-pressed={saves[kind] >= n}
          onClick={() =>
            // Toccare l'ultimo segnato lo toglie: serve anche a correggere un errore.
            updateEntity(entity.id, { deathSaves: { ...saves, [kind]: saves[kind] === n ? n - 1 : n } })
          }
        />
      ))}
    </div>
  );

  return (
    <div className="combatNotice">
      <strong>Tiri salvezza contro morte</strong>
      {dots("successes", "Successi")}
      {dots("failures", "Fallimenti")}
      <button type="button" className="btn iconify" onClick={roll} disabled={isDead(entity) || isStable(entity)}>
        <Dices size={16} /> Tira
      </button>
      {lastRoll !== null && <span role="status">Ultimo tiro: {lastRoll}</span>}
    </div>
  );
}

function ConditionRules({ names }: { names: string[] }) {
  const { data, error } = useSrd("conditions");
  if (error) return <p>{error}</p>;
  if (!data) return <p>Apro il regolamento...</p>;
  return names.map((name) => {
    const rule = data.find((c) => c.name === name);
    return (
      <div key={name}>
        <h4>{name}</h4>
        {rule
          ? <SrdText blocks={rule.desc} />
          : <p>L'SRD italiano ufficiale non riporta il testo di questa condizione: vedi il Manuale del Giocatore.</p>}
      </div>
    );
  });
}

function Conditions({ entity }: { entity: EncounterEntity }) {
  const { toggleCondition, setExhaustion } = useEncounter();
  const exhaustion = entity.exhaustion ?? 0;
  const active = exhaustion > 0 ? [...entity.conditions, EXHAUSTION] : entity.conditions;
  const [showRules, setShowRules] = useState(false);

  return (
    <div className="conditionsList">
      {entity.conditions.map((c) => (
        <button key={c} className="condTag active" title="Tocca per togliere" onClick={() => toggleCondition(entity.id, c)}>
          {c} ✕
        </button>
      ))}
      {exhaustion > 0 && (
        <button
          className="condTag active"
          title="Tocca per togliere un livello"
          onClick={() => setExhaustion(entity.id, exhaustion - 1)}
        >
          {EXHAUSTION} {exhaustion} −
        </button>
      )}
      <select
        className="conditionSelect"
        aria-label={`Aggiungi una condizione a ${entity.name}`}
        value=""
        onChange={(e) => {
          if (e.target.value === EXHAUSTION) setExhaustion(entity.id, exhaustion + 1);
          else toggleCondition(entity.id, e.target.value);
        }}
      >
        <option value="" disabled>+ Condizione</option>
        {CONDITIONS.filter((c) => !entity.conditions.includes(c)).map((c) => (
          <option key={c}>{c}</option>
        ))}
        {exhaustion < MAX_EXHAUSTION && <option>{EXHAUSTION}</option>}
      </select>
      {active.length > 0 && (
        <button className="rulesToggle" aria-expanded={showRules} onClick={() => setShowRules(!showRules)}>
          <ScrollText size={14} /> Effetti
        </button>
      )}
      {active.length > 0 && showRules && <div className="conditionRules"><ConditionRules names={active} /></div>}
    </div>
  );
}

export function CombatantCard({ entity, isActive }: { entity: EncounterEntity; isActive: boolean }) {
  const { removeEntity, updateEntity, resolveConcentration, setHidden } = useEncounter();
  const openSheet = useOpenSheet()(entity.source);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: entity.id });
  const concentrationDc = entity.concentrationChecks?.[0];

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`combatantCard ${isActive ? "active" : ""} ${isOut(entity) ? "downed" : ""}`}
    >
      <div className="cardMain">
        <div className="dragHandle" aria-label={`Sposta ${entity.name}`} {...attributes} {...listeners}>
          <GripVertical size={18} />
        </div>

        <div className="combatantIdentity">
          <InitiativeInput entity={entity} />
          <Token source={entity.source} isPerson={entity.type === "pc" || entity.isNpc} size={TOKEN_SIZE} />
          <div className="nameGroup">
            {openSheet ? (
              <button className="cName" onClick={openSheet} title="Apri la scheda">{entity.name}</button>
            ) : (
              <span className="cName">{entity.name}</span>
            )}
            <span className="cType">{statusLabel(entity)}{entity.hidden && " · nascosto ai giocatori"}</span>
          </div>
        </div>

        <div className="combatantStats">
          <div className="hpDisplay" title="Punti ferita">
            <span className={`hpCurr ${entity.hpCurrent === 0 ? "zero" : ""}`}>{entity.hpCurrent}</span>
            <span className="hpSep">/</span>
            <span className="hpMax">{maxHp(entity)} PF</span>
            {!!entity.tempHp && <span className="hpTemp">+{entity.tempHp} temp.</span>}
          </div>
          <div className="acDisplay" title="Classe Armatura">
            <Shield size={14} />
            <span>{entity.ac ?? "--"}</span>
          </div>
        </div>

        <div className="combatantActions">
          {entity.type === "monster" && (
            <button
              className={`iconBtn ${entity.hidden ? "active" : ""}`}
              title={entity.hidden ? "Nascosto ai giocatori: tocca per mostrarlo" : "Nascondi ai giocatori"}
              aria-label={`Nascondi ai giocatori ${entity.name}`}
              aria-pressed={!!entity.hidden}
              onClick={() => setHidden(entity.id, !entity.hidden)}
            >
              {entity.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
          <button
            className={`iconBtn ${entity.isConcentrating ? "active" : ""}`}
            title="Concentrazione"
            aria-label={`Concentrazione di ${entity.name}`}
            aria-pressed={!!entity.isConcentrating}
            onClick={() => updateEntity(entity.id, { isConcentrating: !entity.isConcentrating, concentrationChecks: [] })}
          >
            <Brain size={16} />
          </button>
          <button
            className="iconBtn"
            aria-label={`Rimuovi ${entity.name}`}
            title="Rimuovi"
            onClick={() => removeEntity(entity.id)}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <HpForm entity={entity} />

      {entity.type === "pc" && entity.hpCurrent === 0 && <DeathSaves entity={entity} />}

      {concentrationDc !== undefined && (
        <div className="combatNotice" role="status">
          <span>
            Concentrazione: tiro salvezza su Costituzione, <strong>CD {concentrationDc}</strong>
          </span>
          <button className="btn" onClick={() => resolveConcentration(entity.id, true)}>Superato</button>
          <button className="btn" onClick={() => resolveConcentration(entity.id, false)}>Fallito</button>
        </div>
      )}

      <MonsterActions entity={entity} isActive={isActive} />

      <div className="cardExtra">
        <Conditions entity={entity} />
        <div className="notesInput">
          <MessageSquare size={14} />
          <input
            placeholder="Note rapide..."
            aria-label={`Note su ${entity.name}`}
            value={entity.notes || ""}
            onChange={(e) => updateEntity(entity.id, { notes: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
