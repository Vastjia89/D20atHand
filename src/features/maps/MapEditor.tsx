import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Eye, EyeOff, MonitorPlay, SquareDashedMousePointer, Trash2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { CampaignSelect } from "../campaign/CampaignSelect";
import { useSaveImage } from "../images/useSaveImage";
import { usePlayerScreen } from "../players/usePlayerScreen";
import { mapImageKey, maskedImage, rectBetween, type GameMap, type MapZone, type Rect } from "./maps";

const percent = ({ x, y, w, h }: Rect) => ({ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });

export function MapEditor({ map, onClose }: { map: GameMap; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const saveImage = useSaveImage();
  const { screen, set, open } = usePlayerScreen();
  const image = state.images[mapImageKey(map.id)];
  const [isDrawing, setIsDrawing] = useState(false);
  const [from, setFrom] = useState<{ x: number; y: number } | null>(null);
  const [drawn, setDrawn] = useState<Rect | null>(null);
  const [asPlayers, setAsPlayers] = useState(false);
  const [masked, setMasked] = useState<{ url: string; map: GameMap } | null>(null);
  const [error, setError] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const isLive = screen.isOn && screen.mapId === map.id;

  const edit = (patch: Partial<GameMap>) => dispatch({ type: "CAMPAIGN_MAP", payload: { ...map, ...patch } });
  const editZone = (id: string, patch: Partial<MapZone>) => edit({ zones: map.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) });

  useEffect(() => {
    if (!image) return;
    let cancelled = false;
    maskedImage(image, map).then(
      (url) => { if (!cancelled) setMasked({ url, map }); },
      () => { if (!cancelled) setError("Mappa non leggibile."); }
    );
    return () => { cancelled = true; };
  }, [image, map]);

  // Mentre la mappa è in onda, ogni zona scoperta o coperta arriva subito ai giocatori
  const liveUrl = isLive && masked?.map === map ? masked.url : null;
  useEffect(() => {
    if (liveUrl && liveUrl !== screen.image) dispatch({ type: "SCREEN_SET", payload: { image: liveUrl, mapId: map.id } });
  }, [liveUrl, screen.image, map.id, dispatch]);

  const show = () => {
    if (masked?.map !== map) return;
    const view = { mode: "image" as const, image: masked.url, mapId: map.id };
    if (screen.isOn) set(view);
    else open(view);
  };

  const pointOf = (e: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  };
  const finish = (e: PointerEvent) => {
    const rect = from && rectBetween(from, pointOf(e));
    setFrom(null);
    setDrawn(null);
    if (rect) edit({ zones: [...map.zones, { ...rect, id: crypto.randomUUID(), name: `Zona ${map.zones.length + 1}`, isOpen: false }] });
  };

  const remove = () => {
    if (!window.confirm(`Eliminare per sempre la mappa ${map.name}?`)) return;
    if (screen.mapId === map.id) set({ mode: "logo", image: null });
    dispatch({ type: "CAMPAIGN_MAP_REMOVE", payload: { id: map.id } });
    saveImage(mapImageKey(map.id), null).catch(() => undefined);
    onClose();
  };

  return (
    <>
      <div className="formRow">
        <label>Nome<input value={map.name} onChange={(e) => edit({ name: e.target.value })} maxLength={80} /></label>
        <CampaignSelect value={map.campaignId} onChange={(campaignId) => edit({ campaignId })} />
      </div>
      <div className="partyActions">
        <button type="button" className="primaryButton" disabled={masked?.map !== map || (isLive && screen.mode === "image")} onClick={show}>
          <MonitorPlay size={18} /> {isLive && screen.mode === "image" ? "I giocatori la vedono" : "Mostra ai giocatori"}
        </button>
        <button type="button" className="btn" aria-pressed={isDrawing} disabled={asPlayers} onClick={() => setIsDrawing(!isDrawing)}><SquareDashedMousePointer size={16} /> {isDrawing ? "Fine disegno" : "Disegna una zona"}</button>
        <label className="checkLabel"><input type="checkbox" checked={map.isCovered} onChange={(e) => edit({ isCovered: e.target.checked })} /> Tutta coperta, tranne le zone scoperte</label>
        <label className="checkLabel"><input type="checkbox" checked={asPlayers} onChange={(e) => { setAsPlayers(e.target.checked); setIsDrawing(false); }} /> Vedi come i giocatori</label>
      </div>
      <p className="muted" role="status">
        {isDrawing ? "Trascina sulla mappa per disegnare un rettangolo. La zona nasce nascosta."
          : map.zones.length ? "Tocca una zona per scoprirla o nasconderla."
          : map.isCovered ? "I giocatori vedono tutto nero. Disegna le zone da scoprire." : "I giocatori vedono tutta la mappa. Disegna le zone da nascondere."}
      </p>
      {error && <p className="builderError" role="alert">{error}</p>}
      {!image ? <p className="warnText">L'immagine di questa mappa non c'è più.</p> : asPlayers ? (
        <div className="mapStage">{masked && <img src={masked.url} alt="La mappa come la vedono i giocatori" />}</div>
      ) : (
        <div
          ref={stage} className={`mapStage ${isDrawing ? "drawing" : ""} ${map.isCovered ? "covered" : ""}`}
          onPointerDown={(e) => { if (isDrawing && e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); setFrom(pointOf(e)); } }}
          onPointerMove={(e) => { if (from) setDrawn(rectBetween(from, pointOf(e))); }}
          onPointerUp={finish}
          onPointerCancel={() => { setFrom(null); setDrawn(null); }}
        >
          <img src={image} alt={`Mappa ${map.name}`} draggable={false} />
          {map.zones.map((z) => (
            <button key={z.id} type="button" className={`mapZone ${z.isOpen ? "open" : ""}`} style={percent(z)} disabled={isDrawing}
              aria-pressed={z.isOpen} aria-label={`${z.name}: ${z.isOpen ? "scoperta" : "nascosta"}`} onClick={() => editZone(z.id, { isOpen: !z.isOpen })}>
              <span>{z.name}</span>
            </button>
          ))}
          {drawn && <div className="mapZone" style={percent(drawn)} />}
        </div>
      )}
      <ul className="gearList">
        {map.zones.map((z) => (
          <li key={z.id}>
            <input className="zoneName" value={z.name} aria-label="Nome della zona" maxLength={60} onChange={(e) => editZone(z.id, { name: e.target.value })} />
            <button type="button" className="btn" onClick={() => editZone(z.id, { isOpen: !z.isOpen })}>{z.isOpen ? <><EyeOff size={16} /> Nascondi</> : <><Eye size={16} /> Scopri</>}</button>
            <button type="button" className="btn small" aria-label={`Elimina ${z.name}`} onClick={() => edit({ zones: map.zones.filter((x) => x.id !== z.id) })}><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>
      <div><button type="button" className="btn" onClick={remove}><Trash2 size={16} /> Elimina la mappa</button></div>
    </>
  );
}
