import { useMemo } from "react";
import { FilterPanel } from "../../shared/components/FilterPanel";
import { ResourceList } from "../../shared/components/ResourceList";
import { Thumb } from "../../shared/components/Thumb";
import { srdIcon } from "../../shared/icons/srdIcons";
import { canAttune, canUseAsMulticlass, canUseEquipment, magicItemKind, RARITIES, raritiesOf } from "../../shared/srd/classes";
import type { Equipment, MagicItem, SrdRule } from "../../shared/srd/types";
import { useSrd } from "../../shared/srd/useSrd";
import { ClassSelect } from "../classFilter/ClassSelect";
import { useClassFilter } from "../classFilter/useClassFilter";
import { useUI } from "../ui/hooks/useUI";
import { ITEM_TAB_LABELS, isItemsTab, type ItemsTab } from "./itemTabs";
import { CompendiumTabs } from "../../shared/components/CompendiumTabs";

type Item = Equipment | MagicItem | SrdRule;

const TABS = Object.entries(ITEM_TAB_LABELS) as Array<[ItemsTab, string]>;
const MANY_RARITIES = "Più rarità";

const kindOf = (item: Item) => ("category" in item ? item.category : "type" in item ? magicItemKind(item) : "");
/** L'equipaggiamento è diviso per categoria, gli oggetti magici per rarità. */
function groupOf(item: Item): string {
  if (!("type" in item)) return kindOf(item);
  const rarities = raritiesOf(item);
  return rarities.length > 1 ? MANY_RARITIES : rarities[0];
}

/** Dalla seconda classe in poi valgono le competenze ridotte del multiclasse. */
function canUse(classes: string[], item: Item): boolean {
  if ("category" in item) return classes.some((c, i) => (i ? canUseAsMulticlass(c, item) : canUseEquipment(c, item)));
  return "type" in item ? classes.some((c) => canAttune(c, item)) : true;
}

function usageHint(tab: ItemsTab, className: string | null): string {
  if (!className) return "";
  if (tab === "magic-items") {
    return "Sono nascosti gli oggetti che richiedono la sintonia di un'altra classe. Per armi e armature magiche serve comunque la competenza.";
  }
  const druid = className === "Druido" ? " I druidi non usano armature e scudi di metallo." : "";
  return `Sono nascoste le armi e le armature in cui la classe ${className} non ha competenza.${druid} Razza e sottoclasse possono aggiungerne altre.`;
}

export default function ItemsPage() {
  const { openDrawer } = useUI();
  const filter = useClassFilter();
  const { params, update, className, character, classes } = filter;
  const requested = params.get("tab");
  const tab = isItemsTab(requested) ? requested : "equipment";
  const { data, error } = useSrd(tab);
  const kind = params.get("tipo") ?? "";
  const rarity = params.get("rarita") ?? "";

  const classKey = classes.map((c) => c.name).join("/");
  const kinds = useMemo(() => [...new Set((data ?? []).map(kindOf))].filter(Boolean).sort((a, b) => a.localeCompare(b, "it")), [data]);
  const items = useMemo(() => data?.filter((item: Item) =>
    (!kind || kindOf(item) === kind) &&
    (!rarity || !("type" in item) || raritiesOf(item).includes(rarity)) &&
    (!classKey || canUse(classKey.split("/"), item))) ?? null, [data, kind, rarity, classKey]);

  const hint = usageHint(tab, className);
  const active = [character?.name ?? className ?? "", kind, rarity].filter(Boolean);

  return (
    <section>
      <CompendiumTabs />
      <header className="pageHeader">
        <h2 className="pageTitle">Oggetti ed Equipaggiamento</h2>
        <div className="tabRowContainer">
          <div className="tabRow">
            {TABS.map(([id, label]) => (
              <button
                key={id}
                onClick={() => update({ tab: id, tipo: "", rarita: "" })}
                className={`tabButton ${id === tab ? "active" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>
      <ResourceList<Item>
        key={tab}
        items={items}
        total={data?.length}
        error={error}
        renderIcon={(item) => <Thumb imageKey={`items/${tab}/${item.id}`} icon={srdIcon(tab, item)} size={32} />}
        label="voci"
        placeholder={`Cerca in ${ITEM_TAB_LABELS[tab]}...`}
        onOpen={(id) => openDrawer("item", `${tab}/${id}`)}
        groupOf={tab === "weapon-properties" ? undefined : groupOf}
        groups={tab === "weapon-properties" ? undefined : tab === "equipment" ? kinds : [...RARITIES, MANY_RARITIES]}
        filters={tab !== "weapon-properties" && (
          <>
            <FilterPanel active={active} onReset={() => update({ pg: "", classe: "", liv: "", tipo: "", rarita: "" })}>
              <div className="resourceFilters">
                <ClassSelect filter={filter} />
                <select aria-label="Tipo di oggetto" value={kind} onChange={(e) => update({ tipo: e.target.value })}>
                  <option value="">Tutti i tipi</option>
                  {kinds.map((k) => <option key={k}>{k}</option>)}
                </select>
                {tab === "magic-items" && (
                  <select aria-label="Rarità" value={rarity} onChange={(e) => update({ rarita: e.target.value })}>
                    <option value="">Tutte le rarità</option>
                    {RARITIES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                )}
              </div>
            </FilterPanel>
            {hint && <p className="filterHint">{hint}</p>}
          </>
        )}
      />
    </section>
  );
}
