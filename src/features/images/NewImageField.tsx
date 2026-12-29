import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { resizeImage } from "./resizeImage";

interface NewImageFieldProps {
  value: string | null;
  onChange: (image: string | null) => void;
}

/** Immagine di una scheda ancora da creare: si salva insieme alla scheda. */
export function NewImageField({ value, onChange }: NewImageFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const choose = async (file: File) => {
    setError("");
    try {
      onChange(await resizeImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Immagine non leggibile.");
    }
  };

  return (
    <div className="newImage">
      {value && <img className="thumb" src={value} alt="Immagine scelta" width={64} height={64} />}
      <button type="button" className="btn" onClick={() => input.current?.click()}>
        <ImagePlus size={16} /> {value ? "Cambia immagine" : "Aggiungi immagine"}
      </button>
      {value && <button type="button" className="btn" aria-label="Togli l'immagine" onClick={() => onChange(null)}><Trash2 size={16} /></button>}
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
