import { ScrollText } from "lucide-react";
import { SrdDetail, Spec } from "../../../shared/components/SrdDetail";
import { SrdSection } from "../../../shared/components/SrdSection";
import type { Equipment, MagicItem, SrdRule } from "../../../shared/srd/types";
import { ITEM_TAB_LABELS, type ItemsTab } from "../itemTabs";

type Item = Equipment | MagicItem | SrdRule;

function subtitle(tab: ItemsTab, item: Item): string {
  if ("category" in item) return item.category;
  if ("type" in item) return item.type;
  return ITEM_TAB_LABELS[tab];
}

function EquipmentSpecs({ item }: { item: Equipment }) {
  return (
    <div className="detailSpecsGrid">
      <Spec label="Costo" value={item.cost} />
      <Spec label="Peso" value={item.weight} />
      <Spec label="Danni" value={item.damage} />
      <Spec label="Classe Armatura" value={item.armorClass} />
      <Spec label="Forza" value={item.strength} />
      <Spec label="Furtività" value={item.stealth} />
      <Spec label="Velocità" value={item.speed} />
      <Spec
        label={item.category.startsWith("Cavalcature") ? "Capacità di trasporto" : "Capienza"}
        value={item.capacity}
      />
      <Spec label="Proprietà" value={item.properties} wide />
    </div>
  );
}

export function ItemDetailContent({ tab, index }: { tab: ItemsTab; index: string }) {
  return (
    <SrdDetail<Item>
      file={tab}
      id={index}
      favoriteKey={`items/${tab}/${index}`}
      recent={{ type: "item", category: tab }}
      withImage
      subtitle={(item) => subtitle(tab, item)}
    >
      {(item) => (
        <>
          {"category" in item && <EquipmentSpecs item={item} />}
          <SrdSection title="Descrizione" Icon={ScrollText} blocks={item.desc} />
        </>
      )}
    </SrdDetail>
  );
}
