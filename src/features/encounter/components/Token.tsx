import { useApp } from "../../../app/providers/useApp";
import { Thumb } from "../../../shared/components/Thumb";
import { CHARACTER_ICON, DEFAULT_MONSTER_ICON, srdIcon } from "../../../shared/icons/srdIcons";
import { useSrd } from "../../../shared/srd/useSrd";
import type { EncounterSource } from "../types";

function MonsterToken({ id, size }: { id: string; size: number }) {
  const { data } = useSrd("monsters");
  const monster = data?.find((m) => m.id === id);
  return <Thumb imageKey={`monsters/${id}`} icon={monster && srdIcon("monsters", monster)} size={size} />;
}

/** Miniatura di una creatura, con l'icona adatta se non ha un'immagine. */
export function Token({ source, isPerson, size }: { source?: EncounterSource; isPerson?: boolean; size: number }) {
  const { images } = useApp().state;
  if (source && "srdId" in source) return <MonsterToken id={source.srdId} size={size} />;
  const key = !source ? undefined
    : // Un PNG senza valori ha l'immagine nella sua voce del diario
    "rosterId" in source ? [`roster/${source.rosterId}`, `campaign/${source.rosterId}`].find((k) => images[k])
    : "homebrewId" in source ? `homebrew/${source.homebrewId}` : undefined;
  return <Thumb imageKey={key} icon={isPerson ? CHARACTER_ICON : DEFAULT_MONSTER_ICON} size={size} />;
}
