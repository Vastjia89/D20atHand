import { useApp } from "../../app/providers/useApp";
import { persistenceService } from "../../shared/persistence/persistence.service";

/** Salva l'immagine di una scheda, o la toglie se è null. */
export function useSaveImage() {
  const { dispatch } = useApp();
  return async (key: string, image: string | null) => {
    await persistenceService.saveImage(key, image);
    dispatch({ type: "IMAGES_SET", payload: { key, image } });
  };
}
