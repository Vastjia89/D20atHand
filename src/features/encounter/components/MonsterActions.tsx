import { useState, type ReactNode } from "react";
import { ChevronDown, Crown, Dices, Sword } from "lucide-react";
import { SrdText } from "../../../shared/components/SrdText";
import {
  attackOutcome, formatDamage, rollAttack, rollDamage,
  type Ability, type AbilitySection, type AbilitySheet, type AttackMode, type DamageGroup,
} from "../abilities";
import { isOut } from "../combatRules";
import { useAbilities } from "../hooks/useAbilities";
import { useEncounter } from "../hooks/useEncounter";
import type { EncounterEntity } from "../types";

const SECTIONS: Array<[AbilitySection, string]> = [
  ["actions", "Azioni"], ["reactions", "Reazioni"], ["legendary", "Azioni leggendarie"], ["traits", "Tratti a usi limitati"],
];

const rollD6 = () => Math.floor(Math.random() * 6) + 1;

/** `key` è la voce che ha tirato: il risultato compare lì sotto. */
type RollMessage = { key?: string; title: string; detail: string; tone?: "critical" | "failure"; damage?: number; source?: string };

/** Azioni della scheda da usare al tavolo. Si aprono da sole nel turno della creatura. */
export function MonsterActions({ entity, isActive }: { entity: EncounterEntity; isActive: boolean }) {
  const sheet = useAbilities(entity.source);
  const [choice, setChoice] = useState<boolean | null>(null);
  if (!sheet?.abilities.length) return null;

  const isOpen = choice ?? (isActive && !isOut(entity));
  const left = sheet.legendaryUses - (entity.legendaryUsed ?? 0);
  return (
    <div className="monsterActions">
      <button type="button" className="rulesToggle" aria-expanded={isOpen} aria-label={`Azioni di ${entity.name}`} onClick={() => setChoice(!isOpen)}>
        <Sword size={14} /> Azioni
        {sheet.legendaryUses > 0 && <span className="legendaryLeft"><Crown size={14} aria-hidden="true" /> leggendarie {left}/{sheet.legendaryUses}</span>}
        <ChevronDown size={14} className={isOpen ? "open" : ""} aria-hidden="true" />
      </button>
      {isOpen && <ActionPanel entity={entity} sheet={sheet} isActive={isActive} />}
    </div>
  );
}

function ActionPanel({ entity, sheet, isActive }: { entity: EncounterEntity; sheet: AbilitySheet; isActive: boolean }) {
  const { entities, damage, logRoll, spendAbility } = useEncounter();
  const [mode, setMode] = useState<AttackMode>("normal");
  const [isCritical, setIsCritical] = useState(false);
  const [targetId, setTargetId] = useState("");
  const [message, setMessage] = useState<RollMessage | null>(null);

  const others = entities.filter((e) => e.id !== entity.id);
  const target = others.find((e) => e.id === targetId);
  const used = entity.used ?? {};
  const waiting = sheet.abilities.filter((a) => a.limit?.kind === "recharge" && used[a.key]);
  const legendaryLeft = sheet.legendaryUses - (entity.legendaryUsed ?? 0);

  const attack = (ability: Ability) => {
    const bonus = ability.attackBonus ?? 0;
    const roll = rollAttack(bonus, mode);
    const outcome = attackOutcome(roll, target?.ac);
    setIsCritical(roll.natural === 20);
    setMessage({
      key: ability.key,
      title: `${roll.total} per colpire`,
      detail: `${outcome}${target ? ` (${target.name})` : ""}. Dado ${roll.natural}${roll.discarded === undefined ? "" : `, scartato ${roll.discarded}`}, bonus ${bonus >= 0 ? "+" : "−"}${Math.abs(bonus)}`,
      tone: roll.natural === 20 ? "critical" : roll.natural === 1 ? "failure" : undefined,
    });
    logRoll(`${entity.name}, ${ability.name}${target ? ` contro ${target.name}` : ""}: ${roll.total} per colpire. ${outcome}`);
  };

  const rollFor = (ability: Ability, group: DamageGroup) => {
    const roll = rollDamage(group, isCritical);
    const critical = isCritical && group.fromAttack;
    setMessage({
      key: ability.key,
      title: `${roll.total} ${roll.total === 1 ? "danno" : "danni"}`,
      detail: `${ability.name}: ${roll.detail}${critical ? " (critico, dadi raddoppiati)" : ""}`,
      tone: critical ? "critical" : undefined,
      damage: roll.total,
      source: `${ability.name} di ${entity.name}`,
    });
    logRoll(`${entity.name}, ${ability.name}: ${roll.detail}${critical ? ", danni critici" : ""}`);
  };

  const spend = (ability: Ability) => {
    if (ability.cost) {
      spendAbility(entity.id, { legendaryUsed: (entity.legendaryUsed ?? 0) + ability.cost }, `${entity.name} usa l'azione leggendaria ${ability.name}`);
    } else {
      spendAbility(entity.id, { used: { ...used, [ability.key]: (used[ability.key] ?? 0) + 1 } }, `${entity.name} usa ${ability.name}`);
    }
  };
  const giveBack = (ability: Ability) =>
    spendAbility(entity.id, { used: { ...used, [ability.key]: Math.max(0, (used[ability.key] ?? 0) - 1) } }, `${entity.name} recupera un uso di ${ability.name}`);

  const rollRecharge = () => {
    const next = { ...used };
    const results = waiting.map((a) => {
      const roll = rollD6();
      const isBack = a.limit?.kind === "recharge" && roll >= a.limit.min;
      if (isBack) next[a.key] = 0;
      return `${a.name} ${roll}, ${isBack ? "di nuovo pronta" : "non ancora"}`;
    });
    spendAbility(entity.id, { used: next, hasRolledRecharge: true }, `${entity.name}, ricarica: ${results.join("; ")}`);
    setMessage({ title: "Ricarica", detail: `${results.join(". ")}.` });
  };

  const targetSelect = (
    <select value={target ? targetId : ""} onChange={(e) => setTargetId(e.target.value)}>
      <option value="">Nessuno</option>
      {others.map((e) => <option key={e.id} value={e.id}>{e.name}{e.ac === undefined ? "" : ` (CA ${e.ac})`}</option>)}
    </select>
  );

  return (
    <div className="actionPanel">
      {isActive && waiting.length > 0 && !entity.hasRolledRecharge && (
        <div className="combatNotice">
          <span>Inizio del turno: ricarica di <strong>{waiting.map((a) => a.name).join(", ")}</strong></span>
          <button type="button" className="btn iconify" onClick={rollRecharge}><Dices size={16} /> Tira d6</button>
        </div>
      )}

      <div className="actionOptions">
        <label>Bersaglio{targetSelect}</label>
        <label>Tiro per colpire
          <select value={mode} onChange={(e) => setMode(e.target.value as AttackMode)}>
            <option value="normal">Normale</option>
            <option value="advantage">Vantaggio</option>
            <option value="disadvantage">Svantaggio</option>
          </select>
        </label>
        <label className="recapToggle">
          <input type="checkbox" checked={isCritical} onChange={(e) => setIsCritical(e.target.checked)} /> Danni critici
        </label>
      </div>

      {message && !message.key && <RollResult message={message} />}

      {SECTIONS.map(([section, title]) => {
        // I tratti senza usi da contare si leggono nella scheda: qui toglierebbero spazio alle azioni.
        const list = sheet.abilities.filter((a) => a.section === section && (section !== "traits" || a.limit));
        if (list.length === 0) return null;
        return (
          <section key={section}>
            <h4>
              {title}
              {section === "legendary" && <span>{legendaryLeft} di {sheet.legendaryUses} · {isActive ? "non nel proprio turno" : "alla fine del turno di un'altra creatura"}</span>}
            </h4>
            <ul>
              {list.map((ability) => (
                <AbilityRow
                  key={ability.key}
                  ability={ability}
                  used={used[ability.key] ?? 0}
                  isCritical={isCritical}
                  canUse={!ability.cost || (!isActive && ability.cost <= legendaryLeft)}
                  onAttack={() => attack(ability)}
                  onDamage={(group) => rollFor(ability, group)}
                  onSpend={() => spend(ability)}
                  onGiveBack={() => giveBack(ability)}
                >
                  {message?.key === ability.key && (
                    <RollResult message={message}>
                      {message.damage !== undefined && (
                        <div className="applyDamage">
                          <label>A chi?{targetSelect}</label>
                          <button type="button" className="hpAction damage" disabled={!target} onClick={() => target && damage(target.id, message.damage ?? 0, message.source)}>
                            Applica {message.damage}
                          </button>
                          <button type="button" className="hpAction" disabled={!target} title="Tiro salvezza riuscito o resistenza ai danni: si arrotonda per difetto" onClick={() => target && damage(target.id, Math.floor((message.damage ?? 0) / 2), message.source)}>
                            Metà ({Math.floor(message.damage / 2)})
                          </button>
                        </div>
                      )}
                    </RollResult>
                  )}
                </AbilityRow>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function RollResult({ message, children }: { message: RollMessage; children?: ReactNode }) {
  return (
    <div className={`rollMessage ${message.tone ?? ""}`}>
      <p role="status"><strong>{message.title}</strong> {message.detail}</p>
      {children}
    </div>
  );
}

interface AbilityRowProps {
  ability: Ability;
  used: number;
  isCritical: boolean;
  canUse: boolean;
  onAttack: () => void;
  onDamage: (group: DamageGroup) => void;
  onSpend: () => void;
  onGiveBack: () => void;
  children?: ReactNode;
}

function limitLabel({ limit, cost }: Ability, left: number): string {
  if (cost) return cost === 1 ? "costa 1 azione" : `costa ${cost} azioni`;
  if (!limit) return "";
  if (limit.kind === "daily") return `${left} di ${limit.uses} al giorno`;
  if (limit.kind === "rest") return left > 0 ? "pronta" : "usata, torna dopo un riposo";
  return left > 0 ? "pronta" : `usata, torna con ${limit.min === 6 ? "6" : `${limit.min}–6`}`;
}

function AbilityRow({ ability, used, isCritical, canUse, onAttack, onDamage, onSpend, onGiveBack, children }: AbilityRowProps) {
  const { limit, cost, name } = ability;
  const left = !limit ? 0 : Math.max(0, (limit.kind === "recharge" ? 1 : limit.uses) - used);
  const label = limitLabel(ability, left);
  return (
    <li className={limit && left === 0 ? "spent" : ""}>
      <details>
        <summary><strong>{name}</strong>{label && <small>{label}</small>}</summary>
        <SrdText blocks={ability.blocks} />
      </details>
      <div className="abilityButtons">
        {ability.attackBonus !== undefined && (
          <button type="button" className="hpAction" aria-label={`Tira per colpire: ${name}`} onClick={onAttack}>
            <Dices size={14} aria-hidden="true" /> {ability.attackBonus >= 0 ? "+" : "−"}{Math.abs(ability.attackBonus)}
          </button>
        )}
        {ability.damage.map((group, i) => (
          <button key={i} type="button" className="hpAction damage" aria-label={`Tira i danni: ${name}, ${formatDamage(group, isCritical)}${group.note ? `, ${group.note}` : ""}`} onClick={() => onDamage(group)}>
            {formatDamage(group, isCritical)}{group.note && <small>{group.note}</small>}
          </button>
        ))}
        {(limit || cost) && (
          <button type="button" className="hpAction" aria-label={`Usa ${name}`} disabled={!canUse || (!!limit && left === 0)} onClick={onSpend}>Usa</button>
        )}
        {limit && used > 0 && (
          <button type="button" className="hpAction" aria-label={`Restituisci un uso di ${name}`} title="Restituisci un uso" onClick={onGiveBack}>+1</button>
        )}
      </div>
      {children}
    </li>
  );
}
