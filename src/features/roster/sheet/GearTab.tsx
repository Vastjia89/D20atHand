import { Trash2 } from "lucide-react";
import { newId } from "../../../shared/lib/newId";
import type { Equipment } from "../../../shared/srd/types";
import { useSrd } from "../../../shared/srd/useSrd";
import { useUI } from "../../ui/hooks/useUI";
import { baseOptions, effectOf, isActive } from "../magic";
import { MAX_ATTUNED, carryingCapacity, changeGear, formatKg, patchSheet, weightOf } from "../rules";
import { stackItem } from "../../loot/loot";
import { ItemSearch } from "../components/ItemSearch";
import { COINS, type SheetItem } from "../types";
import type { SheetProps } from "./sheet.types";

export function GearTab({ entity, onChange }: SheetProps) {
  const { data: equipment } = useSrd("equipment");
  const { data: magic } = useSrd("magic-items");
  const { openDrawer } = useUI();
  const sheet = entity.sheet ?? {};
  const items = sheet.items ?? [];
  const attuned = items.filter((i) => i.attuned).length;

  const gearOf = (item: SheetItem) => (item.srd?.file === "equipment" ? equipment?.find((g) => g.id === item.srd?.id) : undefined);
  const needsAttunement = (item: SheetItem) =>
    item.srd?.file === "magic-items" && !!magic?.find((m) => m.id === item.srd?.id)?.type.includes("sintonia");
  const isWearable = (item: SheetItem) => /^(Arm|Scudi)/.test(gearOf(item)?.category ?? "") || item.srd?.file !== "equipment";
  const carried = items.reduce((kg, i) => kg + weightOf(gearOf(i) ?? {}) * i.quantity, 0);
  const capacity = carryingCapacity(entity);

  const save = (next: SheetItem[], label?: string) => onChange(changeGear(entity, patchSheet(entity, { items: next }), equipment ?? []), label);
  const edit = (id: string, patch: Partial<SheetItem>) => save(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  return (
    <div className="sheetColumns">
      <section className="sheetBox">
        <h3>Aggiungi un oggetto</h3>
        <ItemSearch onAdd={(name, srd) => save(stackItem(items, { name, quantity: 1, srd }, newId()))} />
      </section>

      <section className="sheetBox">
        <h3>Monete e peso</h3>
        <div className="coinRow">
          {COINS.map(([key, label]) => (
            <label key={key}>{label} ({key})
              <input type="number" min={0} inputMode="numeric" value={sheet.coins?.[key] ?? 0}
                onChange={(e) => onChange(patchSheet(entity, { coins: { ...sheet.coins, [key]: Math.max(0, Math.trunc(Number(e.target.value)) || 0) } }))} />
            </label>
          ))}
        </div>
        <p className={carried > capacity ? "warnText" : "muted"}>
          Peso: {formatKg(carried)} su {formatKg(capacity)} trasportabili. Contano solo gli oggetti del compendio con un peso; monete escluse.
        </p>
        <p className={attuned > MAX_ATTUNED ? "warnText" : "muted"}>Oggetti in sintonia: {attuned} su {MAX_ATTUNED}</p>
      </section>

      <section className="sheetBox wide">
        <h3>Zaino</h3>
        <p className="muted">I bonus fissi degli oggetti magici in uso entrano da soli nella scheda. Cariche, veleni ed effetti temporanei li gestite voi.</p>
        {items.length === 0 && <p className="muted">Ancora niente. Cerca un oggetto qui sopra.</p>}
        <ul className="gearList">
          {items.map((item) => (
            <li key={item.id}>
              {item.srd
                ? <button type="button" className="linkName" onClick={() => openDrawer("item", `${item.srd!.file}/${item.srd!.id}`)}>{item.name}</button>
                : <span className="linkName">{item.name}</span>}
              <label className="quantity">
                <span className="srOnly">Quantità di {item.name}</span>
                <input type="number" min={1} max={9999} value={item.quantity} onChange={(e) => edit(item.id, { quantity: Math.max(1, Math.min(9999, Math.trunc(Number(e.target.value)) || 1)) })} />
              </label>
              {isWearable(item) && (
                <label className="checkLabel"><input type="checkbox" checked={!!item.equipped} onChange={(e) => edit(item.id, { equipped: e.target.checked })} /> In uso</label>
              )}
              {needsAttunement(item) && (
                <label className="checkLabel" title={!item.attuned && attuned >= MAX_ATTUNED ? "Al massimo tre oggetti in sintonia" : undefined}>
                  <input type="checkbox" checked={!!item.attuned} disabled={!item.attuned && attuned >= MAX_ATTUNED} onChange={(e) => edit(item.id, { attuned: e.target.checked })} /> Sintonia
                </label>
              )}
              <MagicChoices item={item} equipment={equipment ?? []} onChange={(patch) => edit(item.id, patch)} />
              <button type="button" className="btn small" aria-label={`Togli ${item.name}`} onClick={() => save(items.filter((i) => i.id !== item.id), `togli ${item.name}`)}><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Le scelte che il regolamento lascia aperte: +1/+2/+3, quale arma o armatura, quale tipo. */
function MagicChoices({ item, equipment, onChange }: { item: SheetItem; equipment: Equipment[]; onChange: (patch: Partial<SheetItem>) => void }) {
  const effect = effectOf(item);
  if (!effect) return null;
  const bases = baseOptions(item, equipment);
  const variants = Object.keys(effect.variants ?? {});
  const isMissing = !!item.equipped && ((bases.length > 1 && !item.base) || (variants.length > 0 && !item.variant));
  return (
    <span className="giveRow">
      {effect.own === "scelto" && (
        <select value={item.bonus ?? 1} aria-label={`Bonus di ${item.name}`} onChange={(e) => onChange({ bonus: Number(e.target.value) })}>
          {[1, 2, 3].map((n) => <option key={n} value={n}>+{n}</option>)}
        </select>
      )}
      {bases.length > 1 && (
        <select value={item.base ?? ""} aria-label={`Tipo di ${item.name}`} onChange={(e) => onChange({ base: e.target.value || undefined })}>
          <option value="">Quale?</option>
          {bases.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      )}
      {variants.length > 0 && (
        <select value={item.variant ?? ""} aria-label={`Tipo di ${item.name}`} onChange={(e) => onChange({ variant: e.target.value || undefined })}>
          <option value="">Quale?</option>
          {variants.map((v) => <option key={v}>{v}</option>)}
        </select>
      )}
      {isMissing && <small className="warnText">Scegli quale</small>}
      {!!item.equipped && !isActive(item) && <small className="warnText">Senza sintonia non dà bonus</small>}
    </span>
  );
}
