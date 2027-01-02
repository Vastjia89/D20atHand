import { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { maxSpellLevel } from "../../../shared/srd/classes";
import { filterByName } from "../../../shared/srd/srd";
import type { Spell } from "../../../shared/srd/types";
import { useSrd } from "../../../shared/srd/useSrd";
import { ABILITY_LABELS } from "../../../shared/types/dnd";
import { useUI } from "../../ui/hooks/useUI";
import { castOptions, formatBonus, pactOf, patchSheet, preparedLimit, slotsOf, spellcasting, spendSlot, type Slot } from "../rules";
import { Pips } from "./Pips";
import type { RollProps, SheetProps } from "./sheet.types";

const LEVEL_TITLE = (n: number) => (n === 0 ? "Trucchetti" : `${n}° livello`);
const slotKey = (s: Slot) => `${s.level}${s.isPact ? " patto" : ""}`;

export function SpellsTab({ entity, entries, onChange, onRoll, isPreparing }: SheetProps & RollProps & { /** Si sceglie soltanto: niente slot né lanci. */ isPreparing?: boolean }) {
  const { data } = useSrd("spells");
  const { openDrawer } = useUI();
  const [query, setQuery] = useState("");
  const [allClasses, setAllClasses] = useState(false);
  const [addTo, setAddTo] = useState("");
  const [slotFor, setSlotFor] = useState<Record<string, string>>({});
  const sheet = entity.sheet ?? {};
  const known = sheet.spells ?? [];
  const slots = slotsOf(entries);
  const pact = pactOf(entries);

  // Ogni incantesimo appartiene a una classe: con più classi si preparano e si conoscono separatamente
  const casters = entries.flatMap((entry) => {
    const casting = spellcasting(entity, entry.cls);
    return casting ? [{ ...entry, name: entry.cls.name, casting, limit: preparedLimit(entity, entry), values: entry.cls.levels[entry.level - 1].values ?? {} }] : [];
  });
  const isMulti = casters.length > 1;
  const ownerOf = (className?: string) => casters.find((c) => c.name === className) ?? casters[0];
  const target = ownerOf(addTo);

  const rows = known.flatMap((entry) => {
    const spell = data?.find((s) => s.id === entry.id);
    return spell ? [{ entry, spell, owner: ownerOf(entry.className) }] : [];
  });

  const isAllowed = (s: Spell) => allClasses || !target || (s.classes.includes(target.name.toLowerCase()) && s.level <= maxSpellLevel(target.name, target.level));
  const isKnown = (s: Spell) => rows.some((r) => r.spell.id === s.id && (!isMulti || r.owner === target));
  const results = query.trim() ? filterByName(data?.filter((s) => isAllowed(s) && !isKnown(s)) ?? [], query).slice(0, 20) : [];

  const save = (spells: typeof known, label?: string) => onChange(patchSheet(entity, { spells }), label);
  const spendOf = (i: number, spent: number) => {
    const next = slots.map((_, j) => sheet.slotsSpent?.[j] ?? 0);
    next[i] = spent;
    onChange(patchSheet(entity, { slotsSpent: next }));
  };

  return (
    <div className="sheetColumns">
      <section className="sheetBox">
        <h3>Lanciare incantesimi</h3>
        {casters.length === 0 && <p className="muted">La sua classe non lancia incantesimi. Puoi comunque aggiungerne, per esempio quelli dati dalla razza o da un oggetto.</p>}
        {casters.map(({ name, casting, limit, values, ...c }) => {
          const own = rows.filter((r) => r.owner?.name === name);
          const cantrips = own.filter((r) => r.spell.level === 0).length;
          const prepared = own.filter((r) => r.entry.prepared && !r.entry.always && r.spell.level > 0).length;
          return (
            <div key={name} className="casterBlock">
              {isMulti && <h4>{name} {c.level}</h4>}
              <div className="sheetStats">
                <div><small>CD tiro salvezza</small><strong>{casting.dc}</strong></div>
                <button type="button" onClick={() => onRoll(isMulti ? `Attacco con incantesimo da ${name.toLowerCase()}` : "Attacco con incantesimo", casting.attack)}><small>Attacco</small><strong>{formatBonus(casting.attack)}</strong></button>
                <div><small>Caratteristica</small><strong>{ABILITY_LABELS[casting.ability]}</strong></div>
              </div>
              <ul className="spellCounts">
                {values["Trucchetti conosciuti"] && <li>Trucchetti: <strong>{cantrips}</strong> su {values["Trucchetti conosciuti"]}</li>}
                {values["Incantesimi conosciuti"] && <li>Incantesimi conosciuti: <strong>{own.length - cantrips}</strong> su {values["Incantesimi conosciuti"]}</li>}
                {limit !== null && <li>Preparati: <strong className={prepared > limit ? "warnText" : ""}>{prepared}</strong> su {limit}</li>}
              </ul>
            </div>
          );
        })}
        {pact && !isPreparing && (
          <div className="resourceRow">
            <span>{slots.length > 0 ? "Slot del patto" : "Slot"} di {pact.level}° livello <small>riposo breve o lungo</small></span>
            <Pips label={`Slot ${slots.length > 0 ? "del patto " : ""}di ${pact.level}° livello`} max={pact.count} spent={sheet.pactSpent ?? 0} onChange={(pactSpent) => onChange(patchSheet(entity, { pactSpent }))} />
          </div>
        )}
        {!isPreparing && slots.map((max, i) => max > 0 && (
          <div key={i} className="resourceRow">
            <span>Slot di {i + 1}° livello</span>
            <Pips label={`Slot di ${i + 1}° livello`} max={max} spent={sheet.slotsSpent?.[i] ?? 0} onChange={(spent) => spendOf(i, spent)} />
          </div>
        ))}
      </section>

      <section className="sheetBox">
        <h3>Aggiungi un incantesimo</h3>
        {isMulti && (
          <label className="diceField">Per la classe
            <select value={target.name} onChange={(e) => setAddTo(e.target.value)}>{casters.map((c) => <option key={c.name}>{c.name}</option>)}</select>
          </label>
        )}
        <div className="sheetSearch">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nome dell'incantesimo" aria-label="Cerca un incantesimo da aggiungere" />
        </div>
        {target && (
          <label className="checkLabel">
            <input type="checkbox" checked={allClasses} onChange={(e) => setAllClasses(e.target.checked)} />
            Cerca in tutte le classi e livelli
          </label>
        )}
        {query.trim() && results.length === 0 && <p className="muted">Nessun incantesimo trovato.</p>}
        <ul className="addList">
          {results.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => { save([...known, { id: s.id, ...(isMulti && { className: target.name }) }]); setQuery(""); }}>
                <Plus size={16} /> <span>{s.name} <small>{LEVEL_TITLE(s.level)}</small></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {Array.from({ length: 10 }, (_, level) => {
        const list = rows.filter((r) => r.spell.level === level).sort((a, b) => a.spell.name.localeCompare(b.spell.name, "it"));
        if (list.length === 0) return null;
        const options = level ? castOptions(entity, entries, level) : [];
        return (
          <section key={level} className="sheetBox wide">
            <h3>{level === 0 ? LEVEL_TITLE(0) : `Incantesimi di ${LEVEL_TITLE(level)}`}</h3>
            <ul className="spellList">
              {list.map(({ entry, spell, owner }) => {
                const key = `${entry.id}/${entry.className ?? ""}`;
                const slot = options.find((o) => slotKey(o) === slotFor[key]) ?? options[0];
                const mustPrepare = level > 0 && !!owner && owner.limit !== null;
                const isReady = !mustPrepare || !!entry.prepared;
                return (
                  <li key={key}>
                    {mustPrepare && (
                      <label className="checkLabel" title={entry.always ? "Sempre preparato: non conta nel limite" : "Preparato"}>
                        <input type="checkbox" checked={!!entry.prepared} disabled={entry.always} aria-label={`${spell.name} preparato`} onChange={(e) => save(known.map((k) => (k === entry ? { ...k, prepared: e.target.checked } : k)))} />
                      </label>
                    )}
                    <button type="button" className="linkName" onClick={() => openDrawer("spell", spell.id)}>
                      {spell.name}
                      <small>{[isMulti && owner?.name, spell.castingTime, spell.concentration && "concentrazione", spell.ritual && "rituale", entry.always && "sempre preparato"].filter(Boolean).join(" · ")}</small>
                    </button>
                    {level > 0 && owner && !isPreparing && (
                      <span className="castActions">
                        {options.length > 1 && (
                          <select value={slotKey(slot)} aria-label={`Slot per ${spell.name}`} onChange={(e) => setSlotFor({ ...slotFor, [key]: e.target.value })}>
                            {options.map((o) => <option key={slotKey(o)} value={slotKey(o)}>slot {o.level}°{o.isPact && slots.length > 0 && " (patto)"}</option>)}
                          </select>
                        )}
                        <button type="button" className="btn" disabled={!slot || !isReady} title={!isReady ? "Non è preparato" : slot ? `Spende uno slot di ${slot.level}° livello` : "Nessuno slot adatto"}
                          onClick={() => onChange(spendSlot(entity, entries, slot), `${spell.name} (slot di ${slot.level}° livello)`)}>Lancia</button>
                      </span>
                    )}
                    <button type="button" className="btn small" aria-label={`Togli ${spell.name}`} onClick={() => save(known.filter((k) => k !== entry), `togli ${spell.name}`)}><Trash2 size={14} /></button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
