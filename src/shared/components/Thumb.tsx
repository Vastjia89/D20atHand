import type { CSSProperties } from "react";
import { useApp } from "../../app/providers/useApp";
import { iconUrl } from "../icons/srdIcons";
import { illustrationThumbUrl } from "../illustrations/illustrations";

interface ThumbProps {
  /** Chiave dell'immagine dell'utente, per esempio "monsters/goblin". */
  imageKey?: string;
  /** Icona mostrata quando non c'è nessuna immagine. */
  icon?: string;
  size: number;
}

/** Miniatura decorativa: prima l'immagine dell'utente, poi l'illustrazione del progetto, poi l'icona. */
export function Thumb({ imageKey = "", icon, size }: ThumbProps) {
  const image = useApp().state.images[imageKey] ?? illustrationThumbUrl(imageKey);
  if (image) return <img className="thumb" src={image} alt="" width={size} height={size} draggable={false} />;

  const url = icon && iconUrl(icon);
  if (!url) return null;
  const mask = `url("${url}")`;
  const style: CSSProperties = { width: size, height: size, maskImage: mask, WebkitMaskImage: mask };
  return <span className="srdIcon" style={style} aria-hidden="true" />;
}
