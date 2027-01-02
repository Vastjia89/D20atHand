import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, Map as MapIcon } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { CampaignTabs } from "../campaign/CampaignTabs";
import { activeCampaign, ofActive } from "../campaign/party";
import { resizeImage } from "../images/resizeImage";
import { useSaveImage } from "../images/useSaveImage";
import { MapEditor } from "./MapEditor";
import { mapImageKey } from "./maps";

const MAP_SIDE = 1920;

export default function MapsPage() {
  const { state, dispatch } = useApp();
  const saveImage = useSaveImage();
  const [params, setParams] = useSearchParams();
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const all = state.campaign.maps ?? [];
  const maps = ofActive(all, state.campaign);
  const open = maps.find((m) => m.id === params.get("mappa"));

  const add = async (file: File) => {
    setError("");
    const id = crypto.randomUUID();
    try {
      const image = await resizeImage(file, MAP_SIDE);
      await saveImage(mapImageKey(id), image).catch(() => {
        throw new Error("Mappa non salvata: lo spazio del browser potrebbe essere pieno.");
      });
      // Una mappa nuova parte tutta coperta: niente si vede per sbaglio
      dispatch({ type: "CAMPAIGN_MAP", payload: { id, name: file.name.replace(/\.\w+$/, "").slice(0, 80) || "Mappa", campaignId: activeCampaign(state.campaign)?.id, isCovered: true, zones: [] } });
      setParams({ mappa: id });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Immagine non leggibile.");
    }
  };

  return (
    <section className="rosterPage mapsPage">
      <CampaignTabs />
      {open && <div><button type="button" className="btn" onClick={() => setParams({})}><ArrowLeft size={16} /> Tutte le mappe</button></div>}
      {open ? <MapEditor key={open.id} map={open} onClose={() => setParams({}, { replace: true })} /> : (
        <>
          <header className="pageHeader">
            <h2 className="pageTitle">Mappe</h2>
            <p className="muted">Aggiungi un'immagine, copri quello che i giocatori non devono vedere e scoprilo mentre esplorano.</p>
          </header>
          <div><button type="button" className="primaryButton" onClick={() => input.current?.click()}><ImagePlus size={18} /> Aggiungi una mappa</button></div>
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // permette di riscegliere lo stesso file
            if (file) add(file);
          }} />
          {error && <p className="builderError" role="alert">{error}</p>}
          {maps.length === 0 && <div className="emptyState">Nessuna mappa{all.length > 0 && " in questa campagna"}.</div>}
          <div className="mapGrid">
            {maps.map((m) => (
              <button key={m.id} type="button" onClick={() => setParams({ mappa: m.id })}>
                {state.images[mapImageKey(m.id)] ? <img src={state.images[mapImageKey(m.id)]} alt="" /> : <MapIcon size={48} />}
                <strong>{m.name || "Senza nome"}</strong>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
