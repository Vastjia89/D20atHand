import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, History, LockKeyhole, Plus, Search, Trash2, Waypoints, X } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { Thumb } from "../../shared/components/Thumb";
import { MAX_DAY, clampDay } from "../calendar/calendar";
import { ImagePicker } from "../images/ImagePicker";
import { ENTRY_KINDS, QUEST_STATES, type CampaignEntry, type EntryKind, type QuestState } from "./campaign.reducer";
import { CampaignSelect } from "./CampaignSelect";
import { PERSON_KINDS } from "../bonds/bonds";
import { CampaignTabs } from "./CampaignTabs";
import { imageKeyOf } from "./npc";
import { NpcNotice } from "./NpcNotice";
import { NpcValues } from "./NpcValues";
import { useNpcs } from "./useNpcs";
import { OrphanNotice } from "./OrphanNotice";
import { activeCampaign, canMeet, ofActive } from "./party";
import { findMentions, searchEntries } from "./search";

const PARAM = "voce";
const PLACEHOLDERS: Record<EntryKind, string> = {
  PNG: "Chi è, che aspetto ha, come parla, dove l'hanno incontrato...",
  Luogo: "Com'è fatto, chi ci vive, cosa si trova qui...",
  Fazione: "Che cosa vuole, chi la guida, come si riconosce...",
  Missione: "Chi l'ha affidata, che cosa chiede, quale ricompensa promette...",
  Oggetto: "Che aspetto ha, chi lo possiede, da dove viene...",
  Altro: "Quello che vuoi ricordare...",
};
const PLURALS: Record<EntryKind, string> = {
  PNG: "PNG", Luogo: "Luoghi", Fazione: "Fazioni", Missione: "Missioni", Oggetto: "Oggetti", Altro: "Altro",
};

export default function DiaryPage() {
  const { state, dispatch } = useApp();
  const { campaigns } = state.campaign;
  const active = activeCampaign(state.campaign);
  const entries = ofActive(state.campaign.entries, state.campaign);
  const orphans = state.campaign.entries.filter((e) => !e.campaignId);
  const nameOf = (id?: string) => campaigns?.find((c) => c.id === id)?.name;
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<EntryKind | "">(() => ENTRY_KINDS.find((k) => k === params.get("tipo")) ?? "");
  // Anche una voce di un'altra campagna, se ci si arriva da un collegamento
  const open = state.campaign.entries.find((e) => e.id === params.get(PARAM));

  const ofKind = kind ? entries.filter((e) => e.kind === kind) : entries;
  const found = searchEntries(ofKind, query);
  const shown = query.trim() ? found : [...found].sort((a, b) => a.name.localeCompare(b.name, "it"));

  const create = (newKind: EntryKind) => {
    const entry: CampaignEntry = {
      id: crypto.randomUUID(), kind: newKind, name: query.trim(), text: "", links: [], plans: [], campaignId: active?.id,
      ...(newKind === "Missione" && { quest: "In corso" as const }),
    };
    dispatch({ type: "CAMPAIGN_ADD", payload: entry });
    setQuery("");
    setParams({ [PARAM]: entry.id });
  };

  return (
    <section className={`diaryPage ${open ? "hasOpen" : ""}`}>
      <CampaignTabs />
      <header className="pageHeader">
        <h2 className="pageTitle">Diario della campagna</h2>
        <p className="muted">Persone, luoghi, fazioni e missioni da ricordare, sessione dopo sessione.</p>
      </header>
      {!open && <NpcNotice />}
      <OrphanNotice count={orphans.length} one="voce" many="voci" onAdopt={(campaignId) => orphans.forEach((e) =>
        dispatch({ type: "CAMPAIGN_EDIT", payload: { id: e.id, changes: { campaignId } } }))} />

      <div className="diaryLayout">
        <div className="diaryList">
          <label className="diarySearch">
            <Search size={18} aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chi era quel mercante?" aria-label="Cerca nel diario" />
          </label>
          <div className="diaryKinds" role="group" aria-label="Tipo di voce">
            <button type="button" aria-pressed={kind === ""} onClick={() => setKind("")}>Tutto</button>
            {ENTRY_KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? "" : k)}>{PLURALS[k]}</button>
            ))}
          </div>

          <label className="diaryNew">
            <Plus size={18} aria-hidden="true" />
            <select value="" aria-label="Aggiungi una voce" onChange={(e) => create(e.target.value as EntryKind)}>
              <option value="" disabled>{query.trim() ? `Aggiungi "${query.trim()}" come...` : "Aggiungi una voce..."}</option>
              {ENTRY_KINDS.map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>

          {shown.length === 0 && (
            <p className="muted">{entries.length === 0 ? "Il diario è vuoto. Aggiungi la prima persona o il primo luogo della tua campagna." : "Nessuna voce trovata."}</p>
          )}
          <ul>
            {shown.map((entry) => (
              <li key={entry.id}>
                <Link to={`?${PARAM}=${entry.id}`} aria-current={entry.id === open?.id || undefined}>
                  <Thumb imageKey={imageKeyOf(entry)} size={40} />
                  <span>
                    <strong>{entry.name || "Senza nome"}</strong>
                    <small>{entry.kind}{entry.kind === "PNG" && entry.role && ` · ${entry.role}`}{entry.kind === "Missione" && entry.quest && ` · ${entry.quest}`}{!active && nameOf(entry.campaignId) && ` · ${nameOf(entry.campaignId)}`}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {open
          ? <EntryEditor key={open.id} entry={open} onClose={() => setParams({})} />
          : <p className="diaryEmpty muted">Scegli una voce per leggerla o modificarla.</p>}
      </div>
    </section>
  );
}

function EntryEditor({ entry, onClose }: { entry: CampaignEntry; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const { sheetOf, editEntry, removeNpc } = useNpcs();
  const { entries } = state.campaign;
  const { plans } = state.session;
  const sheet = sheetOf(entry);
  const mentions = findMentions(entry, plans.filter((p) => canMeet(p, entry)));
  const linked = entry.links.flatMap((id) => entries.find((e) => e.id === id) ?? []);
  const played = plans.filter((p) => entry.plans.includes(p.id));
  const otherPlans = plans.filter((p) => !entry.plans.includes(p.id) && canMeet(p, entry));
  const unlinked = entries.filter((e) => e.id !== entry.id && canMeet(e, entry) && !entry.links.includes(e.id)).sort((a, b) => a.name.localeCompare(b.name, "it"));

  const edit = (changes: Partial<Omit<CampaignEntry, "id" | "links">>) => editEntry(entry, changes);
  const link = (id: string, isLinked: boolean) => dispatch({ type: "CAMPAIGN_LINK", payload: { a: entry.id, b: id, linked: isLinked } });

  const remove = () => {
    if (!window.confirm(`Eliminare "${entry.name || "questa voce"}" dal diario?${sheet ? " Si cancellano anche i valori di combattimento e l'immagine." : ""} Non si può annullare.`)) return;
    removeNpc(entry);
    onClose();
  };

  return (
    <article className="diaryEntry sessionPanel">
      <button type="button" className="btn iconify diaryBack" onClick={onClose}><ArrowLeft size={16} /> Tutte le voci</button>
      <div className="diaryEntry__head">
        <label>Nome<input value={entry.name} autoFocus={!entry.name} maxLength={120} onChange={(e) => edit({ name: e.target.value })} /></label>
        <label>Tipo
          <select value={entry.kind} disabled={!!sheet} title={sheet && "Per cambiare tipo togli prima i valori di combattimento"} onChange={(e) => {
            const kind = e.target.value as EntryKind;
            edit({ kind, ...(kind === "Missione" && !entry.quest && { quest: "In corso" }) });
          }}>
            {ENTRY_KINDS.map((k) => <option key={k}>{k}</option>)}
          </select>
        </label>
        {entry.kind === "PNG" && (
          <label>Ruolo<input value={entry.role ?? ""} maxLength={80} placeholder="Es: re, mercante" onChange={(e) => edit({ role: e.target.value || undefined })} /></label>
        )}
        {entry.kind === "Missione" && (
          <label>Stato
            <select value={entry.quest ?? "In corso"} onChange={(e) => edit({ quest: e.target.value as QuestState })}>
              {QUEST_STATES.map((q) => <option key={q}>{q}</option>)}
            </select>
          </label>
        )}
        {entry.kind === "Missione" && (
          <label>Scade il giorno
            <input type="number" min={1} max={MAX_DAY} inputMode="numeric" value={entry.dueDay ?? ""} placeholder="Mai" onChange={(e) => edit({ dueDay: Number(e.target.value) > 0 ? clampDay(Number(e.target.value)) : undefined })} />
          </label>
        )}
        <CampaignSelect value={entry.campaignId} onChange={(campaignId) => edit({ campaignId })} />
      </div>

      <ImagePicker key={imageKeyOf(entry)} imageKey={imageKeyOf(entry)} name={entry.name || "questa voce"} />

      <label>Cosa ricordare
        <textarea rows={5} value={entry.text} placeholder={PLACEHOLDERS[entry.kind]} onChange={(e) => edit({ text: e.target.value })} />
      </label>

      <details className="sessionSecret diarySecret">
        <summary>
          <LockKeyhole size={18} aria-hidden="true" />
          <span><strong>Segreto</strong><small>Solo per il Dungeon Master{entry.secret?.trim() ? " · scritto, tocca per leggerlo" : " · facoltativo"}</small></span>
        </summary>
        <textarea rows={4} value={entry.secret ?? ""} aria-label="Segreto" placeholder="Quello che i giocatori non sanno ancora..." onChange={(e) => edit({ secret: e.target.value })} />
      </details>

      {entry.kind === "PNG" && <NpcValues entry={entry} />}

      <section>
        <h4>Collegamenti</h4>
        <Chips
          items={linked.map((e) => ({ id: e.id, label: e.name || "Senza nome", detail: e.kind, to: `?${PARAM}=${e.id}` }))}
          onRemove={(id) => link(id, false)}
        />
        {unlinked.length > 0 && (
          <select value="" aria-label="Collega a un'altra voce" onChange={(e) => link(e.target.value, true)}>
            <option value="" disabled>Collega a...</option>
            {unlinked.map((e) => <option key={e.id} value={e.id}>{e.name || "Senza nome"} ({e.kind})</option>)}
          </select>
        )}
        {PERSON_KINDS.includes(entry.kind) && (
          <p className="formActions">
            <Link className="btn" to={`/bonds?chi=${entry.id}`}><Waypoints size={16} /> Legami</Link>
            <Link className="btn" to={`/timeline?chi=${entry.id}`}><History size={16} /> La sua storia</Link>
          </p>
        )}
        {linked.length + unlinked.length === 0 && <p className="muted">Quando avrai altre voci, potrai collegarle a questa.</p>}
      </section>

      <section>
        <h4>Sessioni</h4>
        <Chips
          items={played.map((p) => ({ id: p.id, label: p.name || "Senza nome", detail: p.date.split("-").reverse().join("/") }))}
          onRemove={(id) => edit({ plans: entry.plans.filter((x) => x !== id) })}
        />
        {otherPlans.length > 0 && (
          <select value="" aria-label="Collega a una sessione" onChange={(e) => edit({ plans: [...entry.plans, e.target.value] })}>
            <option value="" disabled>Compare nella sessione...</option>
            {otherPlans.map((p) => <option key={p.id} value={p.id}>{p.name || "Senza nome"}</option>)}
          </select>
        )}
        {mentions.length > 0 && (
          <div className="diaryMentions">
            <h5>Negli avvenimenti</h5>
            <ul>
              {mentions.map((m) => <li key={m.id}>{m.text}<small>{[m.planName, m.date.split("-").reverse().join("/")].filter(Boolean).join(", ")}</small></li>)}
            </ul>
          </div>
        )}
        {plans.length === 0 && <p className="muted">Gli avvenimenti annotati durante le sessioni compariranno qui, se nominano questa voce.</p>}
      </section>

      <button type="button" className="btn iconify" onClick={remove}><Trash2 size={16} /> Elimina la voce</button>
    </article>
  );
}

type Chip = { id: string; label: string; detail?: string; to?: string };

function Chips({ items, onRemove }: { items: Chip[]; onRemove: (id: string) => void }) {
  if (items.length === 0) return null;
  return (
    <ul className="diaryChips">
      {items.map(({ id, label, detail, to }) => {
        const content = <>{label}{detail && <small>{detail}</small>}</>;
        return (
          <li key={id}>
            {to ? <Link to={to}>{content}</Link> : <span>{content}</span>}
            <button type="button" aria-label={`Scollega ${label}`} onClick={() => onRemove(id)}><X size={14} /></button>
          </li>
        );
      })}
    </ul>
  );
}
