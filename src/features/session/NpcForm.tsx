import { useState } from "react";
import { UserPlus } from "lucide-react";
import type { Monster } from "../../shared/srd/types";
import { NewImageField } from "../images/NewImageField";
import { useSaveImage } from "../images/useSaveImage";
import { valuesFromSheet } from "../roster/baseSheet";
import { BaseSheetSelect } from "../roster/components/BaseSheetSelect";
import { useRoster } from "../roster/hooks/useRoster";
import type { RosterEntity } from "../roster/types";

interface NpcFormProps {
  initialName: string;
  onCreated: (npc: RosterEntity) => void;
  onCancel: () => void;
}

/** Crea un PNG senza lasciare la scaletta. Finisce tra i Personaggi come tutti gli altri. */
export function NpcForm({ initialName, onCreated, onCancel }: NpcFormProps) {
  const { addEntity } = useRoster();
  const saveImage = useSaveImage();
  const [name, setName] = useState(initialName);
  const [role, setRole] = useState("");
  const [base, setBase] = useState<Monster | null>(null);
  const [notes, setNotes] = useState("");
  const [image, setImage] = useState<string | null>(null);

  const create = () => {
    if (!name.trim() || !base) return;
    const npc: RosterEntity = {
      ...valuesFromSheet(base),
      id: crypto.randomUUID(),
      type: "npc",
      name: name.trim(),
      role: role.trim() || undefined,
      notes: notes.trim() || undefined,
    };
    addEntity(npc);
    if (image) saveImage(`roster/${npc.id}`, image).catch(() => window.alert("PNG creato, ma l'immagine non è stata salvata. Riprova dalla sua scheda."));
    onCreated(npc);
  };

  return (
    <form className="npcForm" onSubmit={(e) => { e.preventDefault(); create(); }}>
      <h5>Nuovo PNG</h5>
      <label>Nome<input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></label>
      <label>Ruolo (facoltativo)<input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Es: re, campione del torneo" maxLength={80} /></label>
      <label htmlFor="npcBase">Scheda ufficiale di partenza</label>
      <BaseSheetSelect id="npcBase" value={base?.id ?? ""} onChange={setBase} />
      <p className="muted">Dà al PNG punti ferita, CA, caratteristiche e azioni. Potrai cambiare i valori in Personaggi.</p>
      <label>Note (facoltative)<textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <NewImageField value={image} onChange={setImage} />
      <div className="sessionActions">
        <button className="btn primary" disabled={!name.trim() || !base}><UserPlus size={16} /> Crea e metti nella scena</button>
        <button type="button" className="btn" onClick={onCancel}>Annulla</button>
      </div>
    </form>
  );
}
