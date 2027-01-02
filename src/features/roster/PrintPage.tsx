import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { SrdText } from "../../shared/components/SrdText";
import { illustrationUrl } from "../../shared/illustrations/illustrations";
import { feetToMeters, formatXp } from "../../shared/lib/encounterUtils";
import { multiclassProficiencies } from "../../shared/srd/classes";
import type { SrdFeature, SrdTrait } from "../../shared/srd/types";
import { useSrd } from "../../shared/srd/useSrd";
import { ABILITY_LABELS, type AbilityKey } from "../../shared/types/dnd";
import { useApp } from "../../app/providers/useApp";
import { useCampaigns } from "../campaign/useCampaigns";
import { formatCoins } from "../loot/loot";
import { useRoster } from "./hooks/useRoster";
import { abilityScore, itemLabel, wornGear } from "./magic";
import {
  SKILLS, checkBonus, classLabel, classLevels, classResources, entriesOf, formatBonus, hitDicePools, levelOf, pactOf, passivePerception,
  proficiencyOf, saveBonus, savesOf, skillBonus, slotsOf, spellcasting, weaponAttack, xpOf,
} from "./rules";
import { raceTraits } from "./raceTraits";

const ABILITIES = Object.keys(ABILITY_LABELS) as AbilityKey[];
const boxes = (n: number) => "☐".repeat(Math.min(n, 30));

/** Scheda su fondo bianco. Dalla finestra di stampa del browser si salva anche in PDF. */
export default function PrintPage() {
  const { id = "" } = useParams();
  const { images } = useApp().state;
  const { entities } = useRoster();
  const { campaigns } = useCampaigns();
  const classes = useSrd("classes").data;
  const equipment = useSrd("equipment").data;
  const spells = useSrd("spells").data;
  const races = useSrd("races").data;
  const [withTexts, setWithTexts] = useState(false);
  const [withNotes, setWithNotes] = useState(false);
  const e = entities.find((x) => x.id === id && x.type === "pc");

  // Il titolo della pagina diventa il nome proposto per il file PDF
  const name = e?.name;
  useEffect(() => {
    if (!name) return;
    const before = document.title;
    document.title = `${name} - scheda`;
    return () => { document.title = before; };
  }, [name]);

  if (!e) return <div className="emptyState"><p>Questo personaggio non c'è più.</p><Link className="btn" to="/roster">Torna ai personaggi</Link></div>;
  if (!classes || !equipment || !spells || !races) return <div className="loadingState">Preparo la scheda...</div>;

  const sheet = e.sheet ?? {};
  const entries = entriesOf(e, classes);
  const cls = entries[0]?.cls;
  const saves = savesOf(e, cls);
  const race = races.find((r) => r.name === e.race);
  const image = images[`roster/${e.id}`] ?? illustrationUrl(`roster/${e.id}`);
  const attacks = wornGear(e, equipment).flatMap((w) => {
    const a = weaponAttack(e, w);
    return a ? [{ w, a }] : [];
  });
  const casters = entries.flatMap((x) => {
    const c = spellcasting(e, x.cls);
    return c ? [{ name: x.cls.name, ...c }] : [];
  });
  const slots = slotsOf(entries);
  const pact = pactOf(entries);
  const known = (sheet.spells ?? []).flatMap((k) => {
    const spell = spells.find((s) => s.id === k.id);
    return spell ? [{ ...k, spell }] : [];
  });
  const subclasses = classLevels(e).map((c) => c.subclass).filter(Boolean);
  const features = entries.flatMap(({ cls: c, level, subclass }) =>
    [...c.features, ...(subclass === c.subclass.name ? c.subclass.features : [])].filter((f) => f.level <= level));
  const languages = [sheet.languages && `Linguaggi: ${sheet.languages}`, cls && `Armature: ${cls.armor}`, cls && `Armi: ${cls.weapons}`,
    ...entries.slice(1).map((x) => multiclassProficiencies(x.cls.name) && `Da ${x.cls.name.toLowerCase()}: ${multiclassProficiencies(x.cls.name)}`),
    [cls && cls.tools !== "Nessuno" && cls.tools, sheet.proficiencies].filter(Boolean).join(", ")].filter(Boolean);

  return (
    <section className="printPage">
      <div className="printTools">
        <Link className="btn iconify" to={`/roster/${e.id}`}><ArrowLeft size={16} /> Scheda</Link>
        <button type="button" className="primaryButton" onClick={() => window.print()}><Printer size={18} /> Stampa o salva in PDF</button>
        <label className="checkLabel"><input type="checkbox" checked={withTexts} onChange={(x) => setWithTexts(x.target.checked)} /> Testi completi dei privilegi</label>
        <label className="checkLabel"><input type="checkbox" checked={withNotes} onChange={(x) => setWithNotes(x.target.checked)} /> Note del Master</label>
        <small>Per il PDF scegli “Salva come PDF” nella finestra di stampa.</small>
      </div>

      <article className="paper">
        <header>
          {image && <img src={image} alt="" />}
          <div>
            <h1>{e.name}</h1>
            <p>{[sheet.subrace ?? e.race, e.className && classLabel(e), `${levelOf(e)}° livello`, ...subclasses].filter(Boolean).join(" · ")}</p>
            <p>{[e.background, e.alignment, sheet.player && `Giocatore: ${sheet.player}`, campaigns.find((c) => c.id === e.campaignId)?.name, `${formatXp(xpOf(e))} PE`].filter(Boolean).join(" · ")}</p>
          </div>
        </header>

        <dl className="paperStats">
          {([
            ["Classe Armatura", e.ac ?? "—"], ["Punti ferita max", e.hpMax], ["PF attuali", ""], ["Iniziativa", formatBonus(e.initiativeBonus ?? 0)],
            ["Velocità", feetToMeters(e.speed?.walk ?? 30)], ["Competenza", formatBonus(proficiencyOf(e))], ["Percez. passiva", passivePerception(e)],
            ["Dadi Vita", hitDicePools(e, entries).map((p) => `${p.max}d${p.die}`).join(" + ") || "—"],
          ] as Array<[string, string | number]>).map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
        </dl>

        <dl className="paperStats six">
          {ABILITIES.map((k) => (
            <div key={k}><dt>{ABILITY_LABELS[k]} {abilityScore(e, k)}</dt><dd>{formatBonus(checkBonus(e, k))}</dd><dt>{saves.includes(k) ? "●" : "○"} TS {formatBonus(saveBonus(e, k, cls))}</dt></div>
          ))}
        </dl>

        <Block title="Abilità">
          <ul className="paperSkills">
            {SKILLS.map(({ name: skill, ability }) => {
              const rank = sheet.skills?.[skill];
              return <li key={skill}>{rank === 2 ? "◆" : rank ? "●" : "○"} {skill} ({ABILITY_LABELS[ability]}) <strong>{formatBonus(skillBonus(e, skill))}</strong></li>;
            })}
          </ul>
          <small>● competenza, ◆ maestria</small>
        </Block>

        {attacks.length > 0 && (
          <Block title="Attacchi">
            <table><tbody>
              {attacks.map(({ w, a }) => (
                <tr key={w.itemId}><th scope="row">{w.name}</th><td>{formatBonus(a.attack)} per colpire</td><td>{a.dice}{a.bonus ? ` ${formatBonus(a.bonus)}` : ""} {a.type}{a.versatile && ` (${a.versatile} a due mani)`}</td><td>{w.properties}</td></tr>
              ))}
            </tbody></table>
          </Block>
        )}

        {(classResources(e, entries).length > 0 || !!sheet.resources?.length) && (
          <Block title="Privilegi a usi limitati">
            <ul className="paperSkills">
              {[...classResources(e, entries), ...(sheet.resources ?? [])].map((r) => <li key={r.name}>{r.name}: {r.max > 10 ? `${r.max} ______` : boxes(r.max)} <small>riposo {r.rest}</small></li>)}
            </ul>
          </Block>
        )}

        {(casters.length > 0 || known.length > 0) && (
          <Block title="Incantesimi">
            {casters.map((c) => <p key={c.name}><strong>{c.name}</strong>: {ABILITY_LABELS[c.ability]}, CD {c.dc}, attacco {formatBonus(c.attack)}</p>)}
            <p>{[...slots.flatMap((n, i) => (n ? [`${i + 1}° ${boxes(n)}`] : [])), pact && `patto ${pact.level}° ${boxes(pact.count)}`].filter(Boolean).join("   ")}</p>
            {Array.from({ length: 10 }, (_, level) => {
              const list = known.filter((k) => k.spell.level === level).sort((a, b) => a.spell.name.localeCompare(b.spell.name, "it"));
              return list.length > 0 && (
                <table key={level}><caption>{level ? `${level}° livello` : "Trucchetti"}</caption><tbody>
                  {list.map(({ spell, prepared, className }) => (
                    <tr key={`${spell.id}/${className ?? ""}`}><th scope="row">{prepared && level ? "● " : ""}{spell.name}</th><td>{spell.castingTime}</td><td>{spell.range}</td><td>{spell.duration}</td><td>{spell.components.replace(/\s*\(.*/, "")}</td></tr>
                  ))}
                </tbody></table>
              );
            })}
            {known.some((k) => k.prepared && k.spell.level) && <small>● preparato</small>}
          </Block>
        )}

        <Block title="Equipaggiamento">
          <p>{(sheet.items ?? []).map((i) => `${itemLabel(i, equipment)}${i.quantity > 1 ? ` ×${i.quantity}` : ""}${i.attuned ? " (in sintonia)" : ""}`).join(", ") || "—"}</p>
          <p><strong>Monete</strong>: {formatCoins(sheet.coins ?? {})}</p>
        </Block>

        {languages.length > 0 && <Block title="Linguaggi e competenze">{languages.map((l) => <p key={String(l)}>{l}</p>)}</Block>}

        {(features.length > 0 || race) && (
          <Block title="Privilegi e tratti">
            {sheet.fightingStyle && <p>Stile di Combattimento: {sheet.fightingStyle}</p>}
            {withTexts ? (
              <Texts list={[...features, ...(race ? raceTraits(race, sheet.subrace) : [])]} />
            ) : <p>{[...new Set([...features, ...(race ? raceTraits(race, sheet.subrace) : [])].map((f) => f.name))].join(", ")}</p>}
          </Block>
        )}

        {withNotes && e.notes && <Block title="Note"><SrdText blocks={[e.notes]} /></Block>}
        <footer>D20 at Hand · contenuti SRD 5.1, Wizards of the Coast, licenza CC BY 4.0</footer>
      </article>
    </section>
  );
}

const Block = ({ title, children }: { title: string; children: ReactNode }) => <section><h2>{title}</h2>{children}</section>;

const Texts = ({ list }: { list: Array<SrdTrait | SrdFeature> }) => list.map((f, i) => (
  <div key={`${f.name}-${i}`}><h3>{f.name}</h3><SrdText blocks={f.desc} /></div>
));
