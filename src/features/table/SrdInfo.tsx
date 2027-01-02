import { X } from "lucide-react";
import { SrdText } from "../../shared/components/SrdText";
import type { Equipment, MagicItem, Spell } from "../../shared/srd/types";
import { useSrd } from "../../shared/srd/useSrd";
import { useUI } from "../ui/hooks/useUI";

export const SpellInfo = ({ spell }: { spell: Spell }) => (
  <>
    <p><strong>Gittata:</strong> {spell.range}. <strong>Durata:</strong> {spell.duration}. <strong>Componenti:</strong> {spell.components.replace(/<\/?[bi]>/g, "")}</p>
    <SrdText blocks={spell.desc} />
  </>
);

export function ItemInfo({ gear, wonder }: { gear?: Equipment; wonder?: MagicItem }) {
  const specs = gear ? [gear.category, gear.damage, gear.armorClass && `CA ${gear.armorClass}`, gear.properties, gear.weight].filter(Boolean).join(" · ") : wonder?.type;
  return (
    <>
      {specs && <p>{specs}</p>}
      <SrdText blocks={(gear ?? wonder)?.desc ?? []} />
      {!gear && !wonder && <p className="muted">Oggetto scritto a mano, senza descrizione nel compendio.</p>}
    </>
  );
}

/** Dettaglio di un incantesimo o di un oggetto sul telefono: niente mostri e niente immagini da salvare. */
export function PlayerDrawer() {
  const { activeDrawer, closeDrawer } = useUI();
  const { data: spells } = useSrd("spells");
  const { data: equipment } = useSrd("equipment");
  const { data: magic } = useSrd("magic-items");
  if (!activeDrawer) return null;
  const [file, id] = activeDrawer.index.split("/");
  const spell = activeDrawer.type === "spell" ? spells?.find((s) => s.id === activeDrawer.index) : undefined;
  const gear = file === "equipment" ? equipment?.find((g) => g.id === id) : undefined;
  const wonder = file === "magic-items" ? magic?.find((m) => m.id === id) : undefined;
  return (
    <div className="playerDrawer" role="dialog" aria-modal="true" aria-label={(spell ?? gear ?? wonder)?.name}>
      <header><h2>{(spell ?? gear ?? wonder)?.name}</h2><button type="button" className="btn" autoFocus onClick={closeDrawer} aria-label="Chiudi"><X size={18} /></button></header>
      {spell ? <SpellInfo spell={spell} /> : <ItemInfo gear={gear} wonder={wonder} />}
    </div>
  );
}
