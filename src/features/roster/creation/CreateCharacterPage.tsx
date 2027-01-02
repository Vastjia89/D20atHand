import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, UserPlus } from "lucide-react";
import { abilityModifier, feetToMeters } from "../../../shared/lib/encounterUtils";
import { SrdText } from "../../../shared/components/SrdText";
import { newId } from "../../../shared/lib/newId";
import { useSrd } from "../../../shared/srd/useSrd";
import { ABILITY_LABELS } from "../../../shared/types/dnd";
import { useCampaigns } from "../../campaign/useCampaigns";
import { NewImageField } from "../../images/NewImageField";
import { useSaveImage } from "../../images/useSaveImage";
import { useRoster } from "../hooks/useRoster";
import { formatBonus } from "../rules";
import type { RosterEntity } from "../types";
import { RaceTraits, TraitList } from "../sheet/FeaturesTab";
import { AbilitiesStep } from "./AbilitiesStep";
import { ChoiceFields } from "./ChoiceFields";
import { ABILITIES, ACOLYTE_GEAR, STEPS, buildCharacter, choicesFor, classFor, emptyDraft, missingFor, raceOf, type Draft, type Step } from "./creation";
import { GearStep } from "./GearStep";
import { SpellsStep } from "./SpellsStep";

const DRAFT_KEY = "d20-nuovo-personaggio";
const ALIGNMENTS = [
  "Legale buono", "Neutrale buono", "Caotico buono", "Legale neutrale", "Neutrale",
  "Caotico neutrale", "Legale malvagio", "Neutrale malvagio", "Caotico malvagio",
];

/** La bozza sopravvive al ricaricamento finché la scheda del browser resta aperta. */
function readDraft(campaignId?: string): { draft: Draft; step: Step } {
  const fresh = { draft: emptyDraft(campaignId), step: STEPS[0] };
  try {
    const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
    return saved ? { draft: { ...fresh.draft, ...saved.draft }, step: STEPS.includes(saved.step) ? saved.step : STEPS[0] } : fresh;
  } catch {
    return fresh;
  }
}

/** Creazione guidata di un personaggio giocante di 1° livello. */
export default function CreateCharacterPage() {
  const navigate = useNavigate();
  const { addEntity } = useRoster();
  const saveImage = useSaveImage();
  return (
    <CharacterWizard
      onExit={() => navigate("/roster")}
      onDone={(hero, image) => {
        addEntity(hero);
        if (image) saveImage(`roster/${hero.id}`, image).catch(() => window.alert("Personaggio creato, ma l'immagine non è stata salvata. Riprova dalla sua scheda."));
        navigate(`/roster/${hero.id}`, { replace: true });
      }}
    />
  );
}

interface CharacterWizardProps {
  onDone: (hero: RosterEntity, image: string | null) => void;
  onExit: () => void;
  /** Sul telefono del giocatore: campagna e immagine le sceglie il DM. */
  isPlayer?: boolean;
}

export function CharacterWizard({ onDone, onExit, isPlayer }: CharacterWizardProps) {
  const { campaigns, active, create } = useCampaigns();
  const [{ draft, step }, setState] = useState(() => readDraft(active?.id));
  const [image, setImage] = useState<string | null>(null);
  const [newCampaign, setNewCampaign] = useState("");
  const { data: races, error } = useSrd("races");
  const { data: classes } = useSrd("classes");
  const { data: equipment } = useSrd("equipment");
  const { data: spells } = useSrd("spells");

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ draft, step }));
    } catch {
      // Senza memoria del browser la bozza vale solo finché la pagina è aperta
    }
  }, [draft, step]);

  if (error) return <div className="emptyState">Non riesco a leggere il regolamento. Ricarica la pagina.</div>;
  if (!races || !classes || !equipment || !spells) return <div className="loadingState">Apro il regolamento...</div>;

  const compendium = { races, classes, equipment, spells };
  const edit = (patch: Partial<Draft>) => setState((s) => ({ ...s, draft: { ...s.draft, ...patch } }));
  const choose = (id: string, value: string) => setState((s) => ({ ...s, draft: { ...s.draft, choices: { ...s.draft.choices, [id]: value } } }));
  const goTo = (next: Step) => {
    setState((s) => ({ ...s, step: next }));
    window.scrollTo({ top: 0 });
  };

  const race = raceOf(draft, compendium);
  const cls = classFor(draft, compendium);
  const resolved = choicesFor(draft, compendium);
  const hero = buildCharacter(draft, compendium, "bozza");
  const missing = missingFor(draft, compendium);
  const blocking = missing.filter((m) => m.required);
  const index = STEPS.indexOf(step);
  const fields = <ChoiceFields step={step} resolved={resolved} onChoose={choose} />;
  const text = (key: "traits" | "ideal" | "bond" | "flaw" | "notes", label: string) => (
    <label>{label}<textarea rows={2} value={draft[key]} onChange={(e) => edit({ [key]: e.target.value })} maxLength={2000} /></label>
  );

  const chooseBackground = (background: string) => {
    if (background !== "Accolito") {
      // Lasciando l'Accolito se ne va anche la sua dotazione, se non è stata cambiata
      const wasAcolyte = draft.background === "Accolito" && draft.backgroundGear === ACOLYTE_GEAR;
      return edit({ background, ...(wasAcolyte && { backgroundGear: "", gold: 0 }) });
    }
    edit({
      background, backgroundGear: ACOLYTE_GEAR, gold: 15,
      choices: { ...draft.choices, "background-abilità-1": "Intuizione", "background-abilità-2": "Religione" },
    });
  };

  const addCampaign = () => {
    if (!newCampaign.trim()) return;
    edit({ campaignId: create(newCampaign.trim()) });
    setNewCampaign("");
  };

  const finish = () => {
    sessionStorage.removeItem(DRAFT_KEY);
    onDone(buildCharacter(draft, compendium, newId()), image);
  };

  const restart = () => {
    if (window.confirm("Cancellare questa bozza e ricominciare?")) setState({ draft: emptyDraft(active?.id), step: STEPS[0] });
  };

  return (
    <section className="rosterPage creation">
      <header className="rosterHeader">
        <h2 className="sheetTitle">Nuovo personaggio giocante</h2>
        <div className="partyActions">
          <button type="button" className="btn" onClick={restart}>Ricomincia</button>
          <button type="button" className="btn" onClick={onExit}>Esci</button>
        </div>
      </header>

      <nav className="creationSteps" aria-label="Passi">
        {STEPS.map((s, i) => {
          const isDone = !missing.some((m) => m.step === s) && i < STEPS.length - 1 && (!!cls || (s !== "Incantesimi" && s !== "Equipaggiamento"));
          return (
            <button key={s} type="button" aria-current={s === step ? "step" : undefined} onClick={() => goTo(s)}>
              <span>{isDone ? <Check size={14} aria-label="completo" /> : i + 1}</span><b>{s}</b>
            </button>
          );
        })}
      </nav>

      <div className="rosterForm creationBody">
        <h3>{step}</h3>

        {step === "Inizio" && (
          <>
            <p className="muted">Il personaggio parte dal 1° livello. Puoi saltare avanti e tornare indietro quando vuoi: la bozza resta.</p>
            <div className="formRow">
              <label>Nome del personaggio<input value={draft.name} onChange={(e) => edit({ name: e.target.value })} maxLength={80} /></label>
              {!isPlayer && <label>Giocatore<input value={draft.player} onChange={(e) => edit({ player: e.target.value })} maxLength={60} placeholder="Chi lo gioca" /></label>}
              <label>Allineamento
                <select value={draft.alignment} onChange={(e) => edit({ alignment: e.target.value })}>
                  <option value="">— Nessuno —</option>
                  {ALIGNMENTS.map((a) => <option key={a}>{a}</option>)}
                </select>
              </label>
            </div>
            {!isPlayer && <><div className="formRow">
              <label>Campagna
                <select value={draft.campaignId} onChange={(e) => edit({ campaignId: e.target.value })}>
                  <option value="">— Nessuna —</option>
                  {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>Oppure creane una nuova
                <span className="inlineAdd">
                  <input value={newCampaign} onChange={(e) => setNewCampaign(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCampaign()} placeholder="Nome della campagna" maxLength={80} />
                  <button type="button" className="btn" disabled={!newCampaign.trim()} onClick={addCampaign}>Crea</button>
                </span>
              </label>
            </div>
            <NewImageField value={image} onChange={setImage} /></>}
          </>
        )}

        {step === "Razza" && (
          <>
            <div className="optionGrid">
              {races.map((r) => (
                <button key={r.name} type="button" aria-pressed={r.name === draft.race} onClick={() => edit({ race: r.name, subrace: r.subraces.length === 1 ? r.subraces[0].name : "" })}>
                  <strong>{r.name}</strong>
                  <small>{r.name === "Umano" ? "+1 a tutto" : ABILITIES.filter((k) => r.bonuses[k]).map((k) => `${ABILITY_LABELS[k]} +${r.bonuses[k]}`).join(", ")}</small>
                </button>
              ))}
            </div>
            {race && (
              <>
                {race.subraces.length > 0 && (
                  <label>Sottorazza
                    <select value={draft.subrace} onChange={(e) => edit({ subrace: e.target.value })}>
                      <option value="">Scegli</option>
                      {race.subraces.map((s) => <option key={s.name}>{s.name}</option>)}
                    </select>
                  </label>
                )}
                {fields}
                <p>Taglia {race.size}, velocità {feetToMeters(race.speed)}{race.darkvision ? ", scurovisione 18 m" : ""}. Linguaggi: {resolved.taken.lingua.join(", ")}.</p>
                <RaceTraits race={race} subrace={draft.subrace} />
              </>
            )}
          </>
        )}

        {step === "Classe" && (
          <>
            <div className="optionGrid">
              {classes.map((x) => (
                <button key={x.name} type="button" aria-pressed={x.name === draft.className} onClick={() => x.name !== draft.className && edit({ className: x.name, gear: {}, spells: [], prepared: [] })}>
                  <strong>{x.name}</strong>
                  <small>Dado Vita d{x.hitDie}, TS {x.saves.map((k) => ABILITY_LABELS[k]).join(" e ")}</small>
                </button>
              ))}
            </div>
            {cls && (
              <>
                {fields}
                <dl className="sheetFacts">
                  <div><dt>Armature</dt><dd>{cls.armor}</dd></div>
                  <div><dt>Armi</dt><dd>{cls.weapons}</dd></div>
                  <div><dt>Strumenti</dt><dd>{cls.tools}</dd></div>
                </dl>
                <h4>Privilegi di 1° livello</h4>
                <TraitList traits={[...cls.features, ...(hero.sheet?.subclass ? cls.subclass.features : [])].filter((f) => f.level === 1)} />
              </>
            )}
          </>
        )}

        {step === "Caratteristiche" && (
          <>
            <AbilitiesStep draft={draft} compendium={compendium} resolved={resolved} onEdit={edit} />
            {!race && <p className="formHint">Scegli la razza per vedere i suoi aumenti.</p>}
          </>
        )}

        {step === "Background" && (
          <>
            <div className="formRow">
              <label>Background
                <select value={draft.background === "Accolito" ? "Accolito" : "altro"} onChange={(e) => chooseBackground(e.target.value === "Accolito" ? "Accolito" : "")}>
                  <option value="altro">Un altro, scritto da te</option>
                  <option>Accolito</option>
                </select>
              </label>
              {draft.background !== "Accolito" && (
                <label>Nome del background<input value={draft.background} onChange={(e) => chooseBackground(e.target.value)} placeholder="Come nel tuo manuale" maxLength={80} /></label>
              )}
            </div>
            <p className="muted">Ogni background dà due abilità e, in tutto, due tra linguaggi e strumenti. Se una competenza c'è già, il regolamento permette di sceglierne un'altra. Il testo libero dell'SRD comprende solo l'Accolito: per gli altri copia i dati dal tuo manuale.</p>
            {fields}
            {draft.background && (
              <div className="formRow">
                <label>Dotazione del background, un oggetto per riga<textarea rows={6} value={draft.backgroundGear} onChange={(e) => edit({ backgroundGear: e.target.value })} maxLength={2000} /></label>
                <label>Monete d'oro<input type="number" min={0} inputMode="numeric" value={draft.gold} onChange={(e) => edit({ gold: Math.max(0, Math.trunc(Number(e.target.value)) || 0) })} /></label>
              </div>
            )}
            <h4>Personalità</h4>
            <div className="formRow">
              {text("traits", "Due tratti caratteriali")}
              {text("ideal", "Un ideale")}
              {text("bond", "Un legame")}
              {text("flaw", "Un difetto")}
            </div>
            {text("notes", "Storia e altre note")}
          </>
        )}

        {step === "Incantesimi" && <SpellsStep draft={draft} compendium={compendium} resolved={resolved} hero={hero} onEdit={edit} />}
        {step === "Equipaggiamento" && <GearStep draft={draft} compendium={compendium} resolved={resolved} hero={hero} onEdit={edit} onChoose={choose} />}

        {step === "Riepilogo" && (
          <>
            <p className="summaryName"><strong>{hero.name || "Senza nome"}</strong> {[hero.sheet?.subrace ?? hero.race, hero.className && `${hero.className} di 1° livello`, hero.background, campaigns.find((c) => c.id === hero.campaignId)?.name].filter(Boolean).join(" · ")}</p>
            {cls && race && !blocking.some((m) => m.step === "Caratteristiche") && (
              <div className="sheetStats">
                <div><small>Punti ferita</small><strong>{hero.hpMax}</strong></div>
                <div><small>Classe Armatura</small><strong>{hero.ac}</strong></div>
                {ABILITIES.map((k) => <div key={k}><small>{ABILITY_LABELS[k]} {hero.abilities[k]}</small><strong>{formatBonus(abilityModifier(hero.abilities[k]))}</strong></div>)}
              </div>
            )}
            <dl className="sheetFacts">
              <div><dt>Abilità</dt><dd>{Object.keys(hero.sheet?.skills ?? {}).join(", ") || "—"}</dd></div>
              <div><dt>Linguaggi</dt><dd>{hero.sheet?.languages ?? "—"}</dd></div>
              <div><dt>Equipaggiamento</dt><dd>{hero.sheet?.items?.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.name}` : i.name)).join(", ") || "—"}</dd></div>
              <div><dt>Incantesimi</dt><dd>{hero.sheet?.spells?.map((s) => spells.find((x) => x.id === s.id)?.name).join(", ") || "—"}</dd></div>
            </dl>
            {hero.notes && <SrdText blocks={hero.notes.split("\n")} />}
            {missing.length > 0 ? (
              <div className="missingList">
                <p>{blocking.length ? "Prima di creare il personaggio completa le voci in evidenza." : "Puoi crearlo già ora. Restano da scegliere:"}</p>
                <ul>
                  {STEPS.map((s) => {
                    const here = missing.filter((m) => m.step === s);
                    return here.length > 0 && <li key={s}><button type="button" className={`btn ${here.some((m) => m.required) ? "levelReady" : ""}`} onClick={() => goTo(s)}>{s}</button> {here.map((m) => m.text).join(", ")}</li>;
                  })}
                </ul>
              </div>
            ) : <p><Check size={16} /> È tutto completo.</p>}
          </>
        )}
      </div>

      <div className="creationNav">
        <button type="button" className="btn" disabled={index === 0} onClick={() => goTo(STEPS[index - 1])}><ArrowLeft size={16} /> Indietro</button>
        {step === "Riepilogo"
          ? <button type="button" className="primaryButton" disabled={blocking.length > 0} onClick={finish}><UserPlus size={18} /> {isPlayer ? "Invia al DM" : "Crea il personaggio"}</button>
          : <button type="button" className="primaryButton" onClick={() => goTo(STEPS[index + 1])}>Avanti: {STEPS[index + 1]} <ArrowRight size={18} /></button>}
      </div>
    </section>
  );
}
