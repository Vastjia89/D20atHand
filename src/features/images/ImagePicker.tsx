import { useRef, useState } from "react";
import { ImagePlus, MonitorPlay, RotateCcw, Trash2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { illustrationUrl } from "../../shared/illustrations/illustrations";
import { usePlayerScreen } from "../players/usePlayerScreen";
import { resizeImage } from "./resizeImage";
import { useSaveImage } from "./useSaveImage";

/** Immagine della scheda: quella dell'utente, che resta sul dispositivo, oppure l'illustrazione del progetto. */
export function ImagePicker({ imageKey, name }: { imageKey: string; name: string }) {
  const { state } = useApp();
  const saveImage = useSaveImage();
  const { screen, set: setScreen } = usePlayerScreen();
  const own = state.images[imageKey];
  const illustration = illustrationUrl(imageKey);
  const image = own ?? illustration;
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const save = (value: string | null) => saveImage(imageKey, value);

  const choose = async (file: File) => {
    setError("");
    try {
      const resized = await resizeImage(file);
      await save(resized).catch(() => {
        throw new Error("Immagine non salvata: lo spazio del browser potrebbe essere pieno.");
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Immagine non salvata.");
    }
  };

  const remove = () => {
    if (!window.confirm(`Togliere la tua immagine di ${name}?`)) return;
    setError("");
    save(null).catch(() => setError("Immagine non rimossa. Riprova."));
  };

  return (
    <div className="imagePicker">
      {image && <img className="entityImage" src={image} alt={`Immagine di ${name}`} />}
      <div className="imageActions">
        <button type="button" className="btn" onClick={() => input.current?.click()}>
          <ImagePlus size={16} /> {own ? "Cambia immagine" : illustration ? "Usa una tua immagine" : "Aggiungi immagine"}
        </button>
        {own && (
          <button type="button" className="btn" onClick={remove}>
            {illustration ? <><RotateCcw size={16} /> Torna all'originale</> : <><Trash2 size={16} /> Togli</>}
          </button>
        )}
        {image && screen.isOn && (
          <button type="button" className="btn" onClick={() => setScreen({ mode: "image", image })}>
            <MonitorPlay size={16} /> Mostra ai giocatori
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // permette di riscegliere lo stesso file
          if (file) choose(file);
        }}
      />
      {error && <p className="builderError" role="alert">{error}</p>}
    </div>
  );
}
