import { useMemo } from "react";
import { MonsterFilters } from "../../shared/components/MonsterFilters";
import { ResourceList } from "../../shared/components/ResourceList";
import { Thumb } from "../../shared/components/Thumb";
import { useFilterParams } from "../../shared/hooks/useFilterParams";
import { srdIcon } from "../../shared/icons/srdIcons";
import { formatCr } from "../../shared/lib/encounterUtils";
import { matchesMonster, MONSTER_FILTERS, monsterType, type MonsterFilterValues } from "../../shared/srd/monsterFilters";
import type { Monster } from "../../shared/srd/types";
import { useSrd } from "../../shared/srd/useSrd";
import { useUI } from "../ui/hooks/useUI";
import { CompendiumTabs } from "../../shared/components/CompendiumTabs";

const ratingGroup = (m: Monster) => `Grado di sfida ${formatCr(m.cr)}`;

export default function MonstersPage() {
  const { openDrawer } = useUI();
  const { data, error } = useSrd("monsters");
  const { params, update } = useFilterParams();
  const groupBy = params.get("gruppi");

  const values = useMemo<MonsterFilterValues>(
    () => Object.fromEntries(MONSTER_FILTERS.map((key) => [key, params.get(key) ?? ""])), [params]);
  const items = useMemo(() => data?.filter((m) => matchesMonster(m, values)) ?? null, [data, values]);

  const groupOf = groupBy === "gs" ? ratingGroup : groupBy === "tipo" ? monsterType : undefined;
  const groups = useMemo(() => {
    if (!data || !groupOf) return undefined;
    const sorted = [...data].sort((a, b) => groupOf === ratingGroup ? a.cr - b.cr : monsterType(a).localeCompare(monsterType(b), "it"));
    return [...new Set(sorted.map(groupOf))];
  }, [data, groupOf]);

  return (
    <section>
      <CompendiumTabs />
      <header className="pageHeader">
        <h2 className="pageTitle">Mostri</h2>
      </header>
      <ResourceList
        items={items}
        total={data?.length}
        error={error}
        renderIcon={(m) => <Thumb imageKey={`monsters/${m.id}`} icon={srdIcon("monsters", m)} size={32} />}
        renderMeta={(m) => `GS ${formatCr(m.cr)}`}
        label="mostri"
        placeholder="Cerca mostro nel compendio..."
        onOpen={(id) => openDrawer("monster", id)}
        groupOf={groupOf}
        groups={groups}
        filters={data && (
          <MonsterFilters monsters={data} values={values} onChange={update}>
            <select aria-label="Ordine dell'elenco" value={groupOf ? groupBy ?? "" : ""} onChange={(e) => update({ gruppi: e.target.value })}>
              <option value="">Ordine alfabetico</option>
              <option value="gs">Dividi per grado di sfida</option>
              <option value="tipo">Dividi per tipo</option>
            </select>
          </MonsterFilters>
        )}
      />
    </section>
  );
}
