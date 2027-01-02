import { useState } from "react";
import { UserPlus } from "lucide-react";
import type { Monster } from "../../shared/srd/types";
import { NewImageField } from "../images/NewImageField";
import { useSaveImage } from "../images/useSaveImage";
import { valuesFromSheet } from "../roster/baseSheet";
import { BaseSheetSelect } from "../roster/components/BaseSheetSelect";
import { useApp } from "../../app/providers/useApp";
import type { CampaignEntry } from "../campaign/campaign.reducer";
import { useRoster } from "../roster/hooks/useRoster";

interface NpcFormProps {
  initialName: string;
  campaignId?: string;
  onCreated: (npc: CampaignEntry) => void;
  onCancel: () => void;
}

/** Crea un PNG senza lasciare la scaletta. Finisce nel diario come tutti gli altri. */
export function NpcForm({ initialName, campaignId, onCreated, onCancel }: NpcFormProps) {
  const { dispatch } = useApp();
  const { addEntity } = useRoster();
  const saveImage = useSaveImage();
  const [name, setName] = useState(initialName);
  const [role, setRole] = useState("");
  const [base, setBase] = useState<Monster | null>(null);
  const [notes, setNotes] = useState("");
  const [image, setImage] = useState<string | null>(null);

  const create = () => {
    if (!name.trim()) return;
    const id = crypto.randomUUID();
    const person = { id, name: name.trim(), role: role.trim() || undefined };
    const npc: CampaignEntry = { ...person, kind: "PNG", text: notes.trim(), links: [], plans: [], campaignId, rosterId: id };
    dispatch({ type: "CAMPAIGN_ADD", payload: npc });
    if (base) addEntity({ ...valuesFromSheet(base), ...person, type: "npc" });
    if (image) saveImage(`roster/${id}`, image).catch(() => window.alert("PNG creato, ma l'immagine non è stata salvata. Riprova dalla sua pagina."));
    onCreated(npc);
  };

  return (
    <form className="npcForm" onSubmit={(e) => { e.preventDefault(); create(); }}>
      <h5>Nuovo PNG</h5>
      <label>Nome<input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></label>
      <label>Ruolo (facoltativo)<input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Es: re, campione del torneo" maxLength={80} /></label>
      <label htmlFor="npcBase">Scheda ufficiale di partenza (facoltativa)</label>
      <BaseSheetSelect id="npcBase" value={base?.id ?? ""} onChange={setBase} />
      <p className="muted">Dà al PNG punti ferita, CA, caratteristiche e azioni. Serve solo se può combattere, e puoi aggiungerla dopo.</p>
      <label>Cosa ricordare (facoltativo)<textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <NewImageField value={image} onChange={setImage} />
      <div className="sessionActions">
        <button className="btn primary" disabled={!name.trim()}><UserPlus size={16} /> Crea e metti nella scena</button>
        <button type="button" className="btn" onClick={onCancel}>Annulla</button>
      </div>
    </form>
  );
}
