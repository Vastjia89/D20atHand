import { useRef, useState } from "react";
import { Heart, Info, Plus, Save, ScrollText, Shield, Wind, Zap } from "lucide-react";
import { abilityModifier } from "../../../shared/lib/encounterUtils";
import { newId } from "../../../shared/lib/newId";
import { missingForMulticlass } from "../../../shared/srd/classes";
import { SRD_CLASSES, SRD_RACES } from "../../../shared/srd/srd";
import { useSrd } from "../../../shared/srd/useSrd";
import { ABILITY_LABELS, type AbilityKey, type AbilityScores } from "../../../shared/types/dnd";
import { useApp } from "../../../app/providers/useApp";
import { entryOfSheet } from "../../campaign/npc";
import { useNpcs } from "../../campaign/useNpcs";
import { useCampaigns } from "../../campaign/useCampaigns";
import { ImagePicker } from "../../images/ImagePicker";
import { NewImageField } from "../../images/NewImageField";
import { useSaveImage } from "../../images/useSaveImage";
import { valuesFromSheet } from "../baseSheet";
import { useRoster } from "../hooks/useRoster";
import { RACE_LANGUAGES, SKILLS, classOf, entriesOf, proficiencyBonus, savesOf, suggestedHp, syncMagic, tidyClasses } from "../rules";
import type { CharacterSheet, ClassShare, RosterEntity, RosterEntityType, SkillRank } from "../types";
import { BaseSheetSelect } from "./BaseSheetSelect";

const ABILITIES = Object.keys(ABILITY_LABELS) as AbilityKey[];
const ALIGNMENTS = [
  "Legale buono", "Neutrale buono", "Caotico buono", "Legale neutrale", "Neutrale",
  "Caotico neutrale", "Legale malvagio", "Neutrale malvagio", "Caotico malvagio",
];

const FIGHTING_STYLES = ["Combattere con Armi Possenti", "Combattere con Due Armi", "Difesa", "Duellare", "Protezione", "Tiro"];

/** Tiene visibile anche un valore salvato che non è nell'SRD. */
const withCurrent = (options: string[], current = "") => (!current || options.includes(current) ? options : [...options, current]);
const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.trunc(n) || 0));
const toMeters = (feet: number) => Math.round(feet * 3) / 10;
const toFeet = (meters: number) => Math.round((meters / 1.5) * 5);

const emptyEntity = (): RosterEntity => ({
  id: newId(),
  type: "pc",
  name: "",
  level: 1,
  hpMax: 10,
  ac: 10,
  speed: { walk: 30 },
  initiativeBonus: 0,
  abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
});

interface RosterFormProps {
  /** Assente quando si crea un personaggio nuovo. */
  entity?: RosterEntity;
  /** Riceve la scheda al posto dell'archivio: serve al giocatore, che lavora su una copia. Nasconde i campi del DM. */
  onSubmit?: (entity: RosterEntity) => void;
  onSaved: (id: string) => void;
  onCancel: () => void;
}

export function RosterForm({ entity, onSubmit, onSaved, onCancel }: RosterFormProps) {
  const { addEntity, updateEntity } = useRoster();
  const saveImage = useSaveImage();
  const [draft, setDraft] = useState<RosterEntity>(() => entity ?? emptyEntity());
  const [newImage, setNewImage] = useState<string | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const { data: classes } = useSrd("classes");
  const { data: races } = useSrd("races");

  const { campaigns, active } = useCampaigns();
  const { settleSheet } = useNpcs();
  const { entries } = useApp().state.campaign;
  // La storia di un PNG si scrive nella sua voce del diario: qui restano i valori
  const isEntry = !!entity && entity.type !== "pc" && !!entryOfSheet(entries, entity.id);
  const { type } = draft;
  const sheet = draft.sheet ?? {};
  const cls = classOf(draft, classes);
  const race = races?.find((r) => r.name === draft.race);
  const hint = type === "pc" && cls ? suggestedHp(draft, entriesOf(draft, classes)) + (sheet.fromMagic?.hp ?? 0) : null;
  const saves = savesOf(draft, cls);
  const classSkills = cls && cls.skills.from.length < SKILLS.length ? cls.skills.from : null;

  const unmet = [draft.className ?? "", ...(sheet.multiclass ?? []).map((m) => m.className)].map((c) => missingForMulticlass(c, draft.abilities)).filter(Boolean).join(" e ");

  const edit = (patch: Partial<RosterEntity>) => setDraft((d) => ({ ...d, ...patch }));
  const editSheet = (patch: Partial<CharacterSheet>) => setDraft((d) => ({ ...d, sheet: { ...d.sheet, ...patch } }));

  const editAbility = (key: AbilityKey, score: number) =>
    edit({
      abilities: { ...draft.abilities, [key]: score },
      // L'iniziativa è una prova di Destrezza; il bonus resta modificabile a mano.
      ...(key === "dex" && { initiativeBonus: abilityModifier(score) + (sheet.fromMagic?.initiative ?? 0) }),
    });

  const chooseRace = (name: string) => {
    const next = races?.find((r) => r.name === name);
    const isStandard = !sheet.languages || Object.values(RACE_LANGUAGES).includes(sheet.languages);
    setDraft((d) => ({
      ...d,
      race: name,
      ...(next && { speed: { ...d.speed, walk: next.speed } }),
      sheet: { ...d.sheet, subrace: undefined, ...(isStandard && { languages: RACE_LANGUAGES[name] }) },
    }));
  };

  const others = sheet.multiclass ?? [];
  const editOther = (i: number, patch: Partial<ClassShare>) => editSheet({ multiclass: others.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  const chooseSkill = (name: string, rank: number) => {
    const skills = { ...sheet.skills };
    if (rank) skills[name] = rank as SkillRank;
    else delete skills[name];
    editSheet({ skills });
  };

  const save = () => {
    const name = draft.name.trim();
    if (!name) return nameInput.current?.focus();
    const isMob = type === "mob";
    const score = limit(draft.level ?? draft.cr ?? 1, isMob ? 0 : 1, isMob ? 30 : 20);
    const hpMax = limit(draft.hpMax, 1, 9999);
    // I punti ferita attuali non cambiano: chi era al massimo resta al massimo
    const wasFull = !entity || (entity.hpCurrent ?? entity.hpMax) >= entity.hpMax;
    const checked: RosterEntity = {
      ...draft,
      name,
      level: isMob ? undefined : score,
      cr: isMob ? score : undefined,
      hpMax,
      hpCurrent: wasFull ? hpMax : Math.min(hpMax, entity.hpCurrent ?? hpMax),
      ac: limit(draft.ac ?? 10, 0, 99),
      initiativeBonus: limit(draft.initiativeBonus ?? 0, -20, 99),
      abilities: Object.fromEntries(ABILITIES.map((k) => [k, limit(draft.abilities[k], 1, 30)])) as AbilityScores,
      campaignId: (type === "pc" && (draft.campaignId ?? (entity ? "" : active?.id))) || undefined,
      notes: draft.notes?.trim() || undefined,
      role: (type !== "pc" && draft.role?.trim()) || undefined,
      baseSrdId: (type !== "pc" && draft.baseSrdId) || undefined,
    };
    const saved = type === "pc" ? syncMagic(tidyClasses(checked)) : settleSheet(checked, draft.campaignId);
    if (onSubmit) return onSubmit(saved);
    if (entity) updateEntity(saved);
    else {
      addEntity(saved);
      if (newImage) saveImage(`roster/${saved.id}`, newImage).catch(() => window.alert("Scheda creata, ma l'immagine non è stata salvata. Riprova aprendola."));
    }
    onSaved(saved.id);
  };

  return (
    <form className="rosterForm" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="formRow">
        <label>Nome
          <input ref={nameInput} value={draft.name} onChange={(e) => edit({ name: e.target.value })} placeholder="Es: Aelar, Capitano, Lupo..." required />
        </label>
        {!isEntry && !onSubmit && <label>Tipo
          <select value={type} onChange={(e) => edit({ type: e.target.value as RosterEntityType })}>
            <option value="pc">Personaggio Giocante (PG)</option>
            <option value="npc">Personaggio Non Giocante (PNG)</option>
            <option value="mob">Creatura / Mostro</option>
          </select>
        </label>}
        {type === "pc" && campaigns.length > 0 && (
          <label>Campagna
            <select value={draft.campaignId ?? (entity ? "" : active?.id ?? "")} onChange={(e) => edit({ campaignId: e.target.value })}>
              <option value="">— Nessuna —</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
        {onSubmit ? null : type === "pc" ? (
          <label>Giocatore
            <input value={sheet.player ?? ""} onChange={(e) => editSheet({ player: e.target.value })} placeholder="Chi lo gioca" maxLength={60} />
          </label>
        ) : (
          <label>Ruolo
            <input value={draft.role ?? ""} onChange={(e) => edit({ role: e.target.value })} placeholder="Es: re, campione del torneo" maxLength={80} />
          </label>
        )}
      </div>

      {type !== "pc" && (
        <label>Scheda ufficiale di partenza
          <BaseSheetSelect
            id="rosterBase"
            value={draft.baseSrdId ?? ""}
            onChange={(monster) => edit(monster ? valuesFromSheet(monster) : { baseSrdId: undefined })}
          />
        </label>
      )}

      {!onSubmit && <div>
        {entity
          ? <ImagePicker imageKey={`roster/${entity.id}`} name={draft.name || "questa scheda"} />
          : <NewImageField value={newImage} onChange={setNewImage} />}
      </div>}

      {type !== "mob" && (
        <fieldset>
          <legend>Razza e classe</legend>
          <div className="formRow">
            <label>Razza
              <select value={draft.race ?? ""} onChange={(e) => chooseRace(e.target.value)}>
                <option value="">— Nessuna —</option>
                {withCurrent(SRD_RACES, draft.race).map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            {type === "pc" && !!race?.subraces.length && (
              <label>Sottorazza
                <select value={sheet.subrace ?? ""} onChange={(e) => editSheet({ subrace: e.target.value || undefined })}>
                  <option value="">— Nessuna —</option>
                  {race.subraces.map((s) => <option key={s.name}>{s.name}</option>)}
                </select>
              </label>
            )}
            <label>Classe
              <select value={draft.className ?? ""} onChange={(e) => { edit({ className: e.target.value }); editSheet({ saves: undefined, subclass: undefined }); }}>
                <option value="">— Nessuna —</option>
                {withCurrent(SRD_CLASSES, draft.className).map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            {type === "pc" && cls && (
              <label>{cls.subclassLabel}
                <input list="subclassOptions" value={sheet.subclass ?? ""} onChange={(e) => editSheet({ subclass: e.target.value || undefined })} placeholder={cls.subclass.name} maxLength={80} />
                <datalist id="subclassOptions"><option value={cls.subclass.name} /></datalist>
              </label>
            )}
            {type === "pc" && [cls?.name, ...others.map((m) => m.className)].some((c) => ["Guerriero", "Paladino", "Ranger"].includes(c ?? "")) && (
              <label>Stile di Combattimento
                <select value={sheet.fightingStyle ?? ""} onChange={(e) => editSheet({ fightingStyle: e.target.value || undefined })}>
                  <option value="">— Nessuno —</option>
                  {FIGHTING_STYLES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
            )}
            {type === "pc" && (
              <label>Background
                <input list="backgroundOptions" value={draft.background ?? ""} onChange={(e) => edit({ background: e.target.value })} placeholder="Es: Accolito" maxLength={80} />
                <datalist id="backgroundOptions"><option value="Accolito" /></datalist>
              </label>
            )}
            <label>Allineamento
              <select value={draft.alignment ?? ""} onChange={(e) => edit({ alignment: e.target.value })}>
                <option value="">— Nessuno —</option>
                {withCurrent(ALIGNMENTS, draft.alignment).map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
          </div>
          {type === "pc" && others.map((m, i) => {
            const other = classes?.find((c) => c.name === m.className);
            return (
              <div key={m.className} className="formRow">
                <label>Altra classe
                  <select value={m.className} onChange={(e) => (e.target.value ? editOther(i, { className: e.target.value, subclass: undefined }) : editSheet({ multiclass: others.filter((_, j) => j !== i) }))}>
                    <option value="">— Togli —</option>
                    {SRD_CLASSES.filter((c) => c === m.className || (c !== draft.className && !others.some((o) => o.className === c))).map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label>Livelli da {m.className.toLowerCase()}
                  <input type="number" min={1} max={19} value={m.level} onChange={(e) => editOther(i, { level: Number(e.target.value) })} />
                </label>
                <label>{other?.subclassLabel ?? "Sottoclasse"}
                  <input value={m.subclass ?? ""} onChange={(e) => editOther(i, { subclass: e.target.value || undefined })} placeholder={other?.subclass.name} maxLength={80} />
                </label>
              </div>
            );
          })}
          {type === "pc" && cls && (
            <button type="button" className="btn" disabled={others.length >= SRD_CLASSES.length - 1} onClick={() => {
              const free = SRD_CLASSES.find((c) => c !== cls.name && !others.some((o) => o.className === c))!;
              const level = limit(draft.level ?? 1, 1, 20);
              editSheet({ multiclass: [...others, { className: free, level: 1 }] });
              // Il livello del personaggio è la somma: la prima classe ne conserva almeno uno
              edit({ level: Math.max(level, others.reduce((sum, o) => sum + o.level, 0) + 2) });
            }}><Plus size={16} /> Aggiungi una classe (multiclasse)</button>
          )}
          {type === "pc" && others.length > 0 && (
            <p className="formHint"><Info size={14} /> <span>{draft.className}: {Math.max(1, (draft.level ?? 1) - others.reduce((sum, o) => sum + o.level, 0))} livelli, il resto del livello totale. {unmet && <strong className="warnText">Punteggi minimi del multiclasse non raggiunti: {unmet}.</strong>}</span></p>
          )}
        </fieldset>
      )}

      <fieldset>
        <legend>Punteggi di caratteristica</legend>
        <div className="abilitiesEditor">
          {ABILITIES.map((k) => (
            <label key={k} className="abilityInput">{ABILITY_LABELS[k]}
              <input type="number" value={draft.abilities[k]} min={1} max={30} onChange={(e) => editAbility(k, Number(e.target.value))} />
            </label>
          ))}
        </div>
        {type === "pc" && race && (
          <p className="formHint"><Info size={14} /> Scrivi i punteggi finali, già con l'aumento della razza.</p>
        )}
      </fieldset>

      <fieldset>
        <legend>Valori di gioco</legend>
        <div className="formRow short">
          <label>{type === "mob" ? "GS" : others.length ? "Livello totale" : "Livello"}
            <input type="number" value={draft.level ?? draft.cr ?? 1} onChange={(e) => edit({ level: Number(e.target.value) })} />
          </label>
          <label><span><Heart size={14} /> Punti ferita massimi</span>
            <input type="number" value={draft.hpMax} onChange={(e) => edit({ hpMax: Number(e.target.value) })} />
          </label>
          <label><span><Shield size={14} /> Classe Armatura</span>
            <input type="number" value={draft.ac ?? 10} onChange={(e) => edit({ ac: Number(e.target.value) })} />
          </label>
          <label><span><Zap size={14} /> Bonus iniziativa</span>
            <input type="number" value={draft.initiativeBonus ?? 0} onChange={(e) => edit({ initiativeBonus: Number(e.target.value) })} />
          </label>
          <label><span><Wind size={14} /> Velocità (metri)</span>
            <input type="number" step={1.5} min={0} value={toMeters(draft.speed?.walk ?? 30)} onChange={(e) => edit({ speed: { ...draft.speed, walk: toFeet(Number(e.target.value)) } })} />
          </label>
        </div>
        {hint !== null && hint !== draft.hpMax && (
          <p className="formHint">
            Con i valori fissi del Dado Vita sarebbero {hint} punti ferita.
            <button type="button" className="btn" onClick={() => edit({ hpMax: hint })}>Usa {hint}</button>
          </p>
        )}
      </fieldset>

      {type === "pc" && (
        <fieldset>
          <legend>Competenze (bonus {`+${proficiencyBonus(limit(draft.level ?? 1, 1, 20))}`})</legend>
          <div className="checkRow">
            <strong>Tiri salvezza</strong>
            {ABILITIES.map((k) => (
              <label key={k} className="checkLabel">
                <input
                  type="checkbox"
                  checked={saves.includes(k)}
                  onChange={(e) => editSheet({ saves: e.target.checked ? [...saves, k] : saves.filter((s) => s !== k) })}
                />
                {ABILITY_LABELS[k]}
              </label>
            ))}
          </div>
          {cls && (
            <p className="formHint">
              {cls.name}: {cls.skills.count} abilità {classSkills ? "tra quelle con ★" : "a scelta"}, più quelle di razza e background.
            </p>
          )}
          <div className="skillEditor">
            {SKILLS.map(({ name, ability }) => (
              <label key={name}>
                <span>{name} <small>{ABILITY_LABELS[ability]}</small>{classSkills?.includes(name) && " ★"}</span>
                <select value={sheet.skills?.[name] ?? 0} onChange={(e) => chooseSkill(name, Number(e.target.value))}>
                  <option value={0}>—</option>
                  <option value={1}>Competenza</option>
                  <option value={2}>Maestria</option>
                </select>
              </label>
            ))}
          </div>
          <div className="formRow">
            <label>Linguaggi
              <input value={sheet.languages ?? ""} onChange={(e) => editSheet({ languages: e.target.value })} placeholder="Comune, Elfico..." maxLength={200} />
            </label>
            <label>Strumenti e altre competenze
              <input value={sheet.proficiencies ?? ""} onChange={(e) => editSheet({ proficiencies: e.target.value })} placeholder="Es: arnesi da scasso, liuto" maxLength={300} />
            </label>
          </div>
        </fieldset>
      )}

      {!isEntry && !onSubmit && <label><span><ScrollText size={14} /> Note</span>
        <textarea value={draft.notes ?? ""} onChange={(e) => edit({ notes: e.target.value })} placeholder="Storia, tratti, segreti..." rows={4} />
      </label>}

      <div className="formActions">
        <button type="submit" className="primaryButton"><Save size={18} /> {onSubmit ? "Usa questi dati" : "Salva"}</button>
        <button type="button" className="btn" onClick={onCancel}>Annulla</button>
      </div>
    </form>
  );
}
