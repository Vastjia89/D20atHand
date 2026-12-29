import { useEffect, useRef, type ReactNode } from "react";
import { Star } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import type { RecentItem } from "../../features/dashboard/types";
import { ImagePicker } from "../../features/images/ImagePicker";
import { srdIcon } from "../icons/srdIcons";
import type { SrdFile } from "../srd/srd";
import type { SrdEntry } from "../srd/types";
import { useSrd } from "../srd/useSrd";
import { Thumb } from "./Thumb";

interface SrdDetailProps<T extends SrdEntry> {
  file: SrdFile;
  id: string;
  /** Chiave nei preferiti, per esempio "spells/scudo". */
  favoriteKey: string;
  recent: Pick<RecentItem, "type" | "category">;
  /** Icona di riserva; mostri e oggetti usano quella del loro tipo. */
  icon?: ReactNode;
  /** Permette all'utente di aggiungere un'immagine. */
  withImage?: boolean;
  subtitle: (entry: T) => ReactNode;
  actions?: (entry: T) => ReactNode;
  children: (entry: T) => ReactNode;
}

/** Parte comune alle schede del compendio: titolo, preferiti e ricerche recenti. */
export function SrdDetail<T extends SrdEntry>({
  file, id, favoriteKey, recent, icon, withImage, subtitle, actions, children,
}: SrdDetailProps<T>) {
  const { state, dispatch } = useApp();
  const { data, error } = useSrd(file);
  const entry = (data as SrdEntry[] | null)?.find((e) => e.id === id) as T | undefined;
  const isFavorite = state.favorites.indices.includes(favoriteKey);
  const { type, category } = recent;

  const seen = useRef("");
  const name = entry?.name;
  useEffect(() => {
    if (!name || seen.current === favoriteKey) return;
    seen.current = favoriteKey;
    dispatch({ type: "DASHBOARD_ADD_RECENT", payload: { index: id, name, type, category } });
  }, [dispatch, favoriteKey, id, name, type, category]);

  const toggleFavorite = () => dispatch({ type: "FAVORITES_TOGGLE", payload: favoriteKey });

  if (error) return <div className="errorState">{error}</div>;
  if (!data) return <div className="loadingState">Apro il compendio...</div>;
  if (!entry) {
    return (
      <div className="emptyState">
        <p>
          Questa voce non c'è nel compendio italiano. Se l'avevi salvata quando i nomi erano in inglese,
          cercala con il nome italiano.
        </p>
        {isFavorite && <button className="btn" onClick={toggleFavorite}>Togli dai preferiti</button>}
      </div>
    );
  }

  return (
    <div className="detailContentWrapper">
      <header className="detailHeader">
        <div className="headerIcon">
          {icon ?? <Thumb icon={srdIcon(file, entry)} size={40} />}
        </div>
        <div className="headerTitle">
          <div className="titleRow">
            <h2>{entry.name}</h2>
            <button
              className={`favoriteBtn ${isFavorite ? "active" : ""}`}
              onClick={toggleFavorite}
              aria-pressed={isFavorite}
              title={isFavorite ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}
            >
              <Star size={20} fill={isFavorite ? "currentColor" : "none"} />
            </button>
          </div>
          <p>{subtitle(entry)}</p>
        </div>
        {actions?.(entry)}
      </header>
      {withImage && <ImagePicker key={favoriteKey} imageKey={favoriteKey} name={entry.name} />}
      {children(entry)}
    </div>
  );
}

/** Riquadro "etichetta: valore"; non compare se il valore manca. */
export function Spec({ label, value, wide }: { label: string; value?: string; wide?: boolean }) {
  if (!value) return null;
  return <div className={`specItem ${wide ? "fullWidth" : ""}`}><strong>{label}:</strong> {value}</div>;
}
