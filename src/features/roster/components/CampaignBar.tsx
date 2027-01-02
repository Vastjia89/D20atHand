import { useState } from "react";
import { Check, Plus, Settings2, Trash2 } from "lucide-react";
import { useCampaigns } from "../../campaign/useCampaigns";
import { useRoster } from "../hooks/useRoster";

/** Crea le campagne e decide quali personaggi giocanti ne fanno parte. La scelta di quella in uso è nella barra in alto. */
export function CampaignBar() {
  const { campaigns, active, use, create, rename, remove } = useCampaigns();
  const { entities, updateEntity } = useRoster();
  const [panel, setPanel] = useState<"nuova" | "gestisci" | null>(null);
  const [name, setName] = useState("");
  const heroes = entities.filter((e) => e.type === "pc");
  const campaignOf = (id?: string) => campaigns.find((c) => c.id === id);

  const deleteActive = () => {
    if (!active || !window.confirm(`Eliminare la campagna ${active.name}? Personaggi, voci del diario, scalette e mappe restano, senza campagna. Si cancellano per sempre le sue note veloci, il bottino e il calendario.`)) return;
    heroes.filter((e) => e.campaignId === active.id).forEach((e) => updateEntity({ ...e, campaignId: undefined }));
    remove(active.id);
    setPanel(null);
  };

  return (
    <section className="campaignBar" aria-label="Campagna">
      <div className="campaignRow">
        {active && (
          <button type="button" className="btn" aria-expanded={panel === "gestisci"} onClick={() => setPanel(panel === "gestisci" ? null : "gestisci")}><Settings2 size={16} /> Gestisci</button>
        )}
        <button type="button" className="btn" aria-expanded={panel === "nuova"} onClick={() => setPanel(panel === "nuova" ? null : "nuova")}><Plus size={16} /> Nuova campagna</button>
      </div>

      {panel === "nuova" && (
        <form className="campaignRow" onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          use(create(name.trim()));
          setName("");
          setPanel("gestisci");
        }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome della campagna" aria-label="Nome della campagna" maxLength={80} autoFocus />
          <button type="submit" className="primaryButton" disabled={!name.trim()}>Crea</button>
        </form>
      )}

      {panel === "gestisci" && active && (
        <div className="sheetPanel">
          <label className="diceField">Nome
            <input key={active.id} defaultValue={active.name} maxLength={80} onBlur={(e) => e.target.value.trim() && rename(active.id, e.target.value.trim())} />
          </label>
          {heroes.length > 0 ? (
            <>
              <p>Personaggi giocanti di questa campagna:</p>
              <div className="checkRow">
                {heroes.map((e) => {
                  const other = e.campaignId !== active.id && campaignOf(e.campaignId);
                  return (
                    <label key={e.id} className="checkLabel">
                      <input type="checkbox" checked={e.campaignId === active.id} onChange={(ev) => updateEntity({ ...e, campaignId: ev.target.checked ? active.id : undefined })} />
                      <span>{e.name}{other && <small> (ora in {other.name})</small>}</span>
                    </label>
                  );
                })}
              </div>
            </>
          ) : <p className="muted">Non ci sono ancora personaggi giocanti: creane uno.</p>}
          <div className="formActions">
            <button type="button" className="btn" onClick={() => setPanel(null)}><Check size={16} /> Fatto</button>
            <button type="button" className="btn" onClick={deleteActive}><Trash2 size={16} /> Elimina campagna</button>
          </div>
        </div>
      )}
    </section>
  );
}
