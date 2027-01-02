import { useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Sword, UserPlus, X } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { filterByName } from "../../shared/srd/srd";
import { useSrd } from "../../shared/srd/useSrd";
import { formatCr } from "../../shared/lib/encounterUtils";
import { addToCast, MAX_COUNT, sourceKey, templateCast, type CastMember } from "../encounter/combatants";
import { Token } from "../encounter/components/Token";
import { useEncounterLibrary } from "../encounter/hooks/useEncounterLibrary";
import { useOpenSheet } from "../encounter/hooks/useOpenSheet";
import { entryOfSheet, sheetIdOf } from "../campaign/npc";
import { activeCampaign, canMeet } from "../campaign/party";
import { ROSTER_TYPE_LABELS } from "../roster/types";
import { NpcForm } from "./NpcForm";

interface SceneCastProps {
  cast: CastMember[];
  sceneName: string;
  /** Campagna della scaletta: i nuovi PNG nascono lì. */
  campaignId?: string;
  isCurrent: boolean;
  onChange: (cast: CastMember[]) => void;
}

/** Chi c'è nella scena: solo le creature scelte dal Master. */
export function SceneCast({ cast, sceneName, campaignId, isCurrent, onChange }: SceneCastProps) {
  const { state } = useApp();
  const openSheet = useOpenSheet();
  const [isPicking, setIsPicking] = useState(false);
  const roster = state.roster.entities;

  return (
    <div className="sceneCast">
      {cast.length > 0 && (
        <ul>
          {cast.map((member) => {
            const { source } = member;
            const person = "rosterId" in source ? roster.find((e) => e.id === source.rosterId) : undefined;
            const entry = "rosterId" in source ? entryOfSheet(state.campaign.entries, source.rosterId) : undefined;
            const isMissing = "rosterId" in source && !person && !entry;
            const name = entry?.name || person?.name || member.name;
            const setCount = (count: number) => onChange(cast.map((m) => (m.id === member.id ? { ...m, count } : m)));
            return (
              <li key={member.id}>
                <button type="button" className="castName" disabled={isMissing} onClick={openSheet(source)} title="Apri la scheda">
                  <Token source={source} isPerson={"rosterId" in source} size={32} />
                  <span>{name}{isMissing && <small>Scheda eliminata</small>}{person?.role && <small>{person.role}</small>}</span>
                </button>
                {person?.type !== "npc" && !isMissing && (
                  <span className="castCount">
                    <button type="button" className="btn" aria-label={`Uno in meno: ${name}`} disabled={member.count <= 1} onClick={() => setCount(member.count - 1)}><Minus size={14} /></button>
                    <b>{member.count}</b>
                    <button type="button" className="btn" aria-label={`Uno in più: ${name}`} disabled={member.count >= MAX_COUNT} onClick={() => setCount(member.count + 1)}><Plus size={14} /></button>
                  </span>
                )}
                <button type="button" className="btn" aria-label={`Togli dalla scena: ${name}`} onClick={() => onChange(cast.filter((m) => m.id !== member.id))}><X size={14} /></button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="sessionActions">
        <button type="button" className="btn" aria-expanded={isPicking} aria-label={`PNG e mostri: ${sceneName}`} onClick={() => setIsPicking(!isPicking)}>
          <UserPlus size={16} /> {isPicking ? "Chiudi" : "PNG e mostri"}
        </button>
        {isCurrent && cast.length > 0 && <Link className="btn" to="/encounter"><Sword size={16} /> Vai all'incontro</Link>}
      </div>
      {isPicking && <CastPicker cast={cast} campaignId={campaignId} onAdd={(added) => onChange(addToCast(cast, added))} />}
    </div>
  );
}

const MAX_RESULTS = 20;

function CastPicker({ cast, campaignId, onAdd }: { cast: CastMember[]; campaignId?: string; onAdd: (added: Omit<CastMember, "id">[]) => void }) {
  const { state } = useApp();
  const { templates, homebrew, error } = useEncounterLibrary();
  const { data: monsters } = useSrd("monsters");
  const [query, setQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const home = campaignId ?? activeCampaign(state.campaign)?.id;

  if (isCreating) {
    return (
      <NpcForm
        initialName={query.trim()}
        campaignId={home}
        onCancel={() => setIsCreating(false)}
        onCreated={(npc) => {
          onAdd([{ name: npc.name, count: 1, source: { rosterId: sheetIdOf(npc) } }]);
          setQuery("");
          setIsCreating(false);
        }}
      />
    );
  }

  const { entities } = state.roster;
  const npcs = filterByName(state.campaign.entries.filter((e) => e.kind === "PNG" && canMeet(e, { campaignId: home })), query);
  const creatures = filterByName(entities.filter((e) => e.type !== "pc" && !entryOfSheet(state.campaign.entries, e.id)), query);
  const own = filterByName(homebrew, query);
  const saved = filterByName(templates, query);
  const official = query.trim() ? filterByName(monsters ?? [], query) : [];
  const count = (source: CastMember["source"]) => cast.find((m) => sourceKey(m.source) === sourceKey(source))?.count ?? 0;

  const option = (key: string, name: string, detail: string, source: CastMember["source"]) => {
    const present = count(source);
    const isPerson = "rosterId" in source;
    return (
      <button key={key} type="button" disabled={isPerson && present > 0} onClick={() => onAdd([{ name, count: 1, source }])}>
        <Token source={source} isPerson={isPerson} size={32} />
        <span>{name}<small>{detail}{present > 0 && (isPerson ? " · nella scena" : ` · nella scena ×${present}`)}</small></span>
        <Plus size={16} aria-hidden="true" />
      </button>
    );
  };

  return (
    <div className="castPicker">
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca PNG, mostri, incontri salvati..." aria-label="Cerca chi mettere nella scena" />
      <button type="button" className="btn" onClick={() => setIsCreating(true)}>
        <UserPlus size={16} /> {query.trim() ? `Crea il PNG "${query.trim()}"` : "Crea un nuovo PNG"}
      </button>
      {error && <p className="builderError" role="alert">{error}</p>}
      <div className="castResults">
        {npcs.length > 0 && <h5>I tuoi PNG</h5>}
        {npcs.map((e) => option(e.id, e.name || "Senza nome", [e.role ?? "PNG", !entities.some((s) => s.id === sheetIdOf(e)) && "senza valori"].filter(Boolean).join(" · "), { rosterId: sheetIdOf(e) }))}
        {creatures.length > 0 && <h5>Le tue creature</h5>}
        {creatures.map((e) => option(e.id, e.name, e.role ?? ROSTER_TYPE_LABELS[e.type], { rosterId: e.id }))}
        {saved.length > 0 && <h5>Incontri salvati</h5>}
        {saved.map((t) => {
          const added = templateCast(t);
          return (
            <button key={t.id} type="button" disabled={added.length === 0} onClick={() => onAdd(added)}>
              <Sword size={20} aria-hidden="true" />
              <span>{t.name}<small>{added.length === 1 ? "1 mostro" : `${added.length} mostri`}{added.length < t.entities.length && `, ${t.entities.length - added.length} senza scheda esclusi`}</small></span>
              <Plus size={16} aria-hidden="true" />
            </button>
          );
        })}
        {own.length > 0 && <h5>I tuoi mostri</h5>}
        {own.map((m) => option(m.id, m.name, `GS ${formatCr(m.cr)}`, { homebrewId: m.id }))}
        {official.length > 0 && <h5>Mostri ufficiali</h5>}
        {official.slice(0, MAX_RESULTS).map((m) => option(m.id, m.name, `GS ${formatCr(m.cr)}`, { srdId: m.id }))}
        {official.length > MAX_RESULTS && <p className="muted">Altri {official.length - MAX_RESULTS}: scrivi qualche lettera in più.</p>}
        {!query.trim() && <p className="muted">Scrivi un nome per cercare tra i mostri ufficiali.</p>}
      </div>
    </div>
  );
}
