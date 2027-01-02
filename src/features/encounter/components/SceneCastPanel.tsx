import { useState } from "react";
import { Plus, Sword } from "lucide-react";
import { useApp } from "../../../app/providers/useApp";
import { useSrd } from "../../../shared/srd/useSrd";
import { entryOfSheet } from "../../campaign/npc";
import { partyOf } from "../../campaign/party";
import type { Scene } from "../../session/session.reducer";
import { castCombatants, memberCombatant, rosterCombatant, sourceKey, type Sheets } from "../combatants";
import { useEncounterLibrary } from "../hooks/useEncounterLibrary";
import { useOpenSheet } from "../hooks/useOpenSheet";
import { Token } from "./Token";

/** Le creature preparate per la scena in corso, da scegliere e mandare in campo. */
export function SceneCastPanel({ onFight }: { onFight: () => void }) {
  const { live, plans } = useApp().state.session;
  const plan = plans.find((p) => p.id === live?.planId);
  const scene = plan?.scenes.find((s) => s.id === live?.sceneId);
  return scene?.cast?.length ? <CastPanel key={scene.id} scene={scene} campaignId={plan?.campaignId} onFight={onFight} /> : null;
}

function CastPanel({ scene, campaignId, onFight }: { scene: Scene; campaignId?: string; onFight: () => void }) {
  const { state, dispatch } = useApp();
  const { homebrew } = useEncounterLibrary();
  const { data: monsters } = useSrd("monsters");
  const openSheet = useOpenSheet();
  const [selected, setSelected] = useState<string[]>([]);

  const fighters = state.encounter.entities;
  const sheets: Sheets = { roster: state.roster.entities, homebrew, monsters: monsters ?? [] };
  const rows = (scene.cast ?? []).map((member) => {
    const combatant = memberCombatant(member, sheets);
    const inFight = fighters.filter((e) => sourceKey(e.source) === sourceKey(member.source)).length;
    // Un PNG è una persona sola: non può entrare due volte nello stesso combattimento
    const entry = "rosterId" in member.source ? entryOfSheet(state.campaign.entries, member.source.rosterId) : undefined;
    return { member, combatant, entry, inFight, canJoin: !!combatant && !(combatant.isNpc && inFight > 0) };
  });
  const available = rows.filter((r) => r.combatant).map((r) => r.member.id);
  const chosen = rows.filter((r) => r.combatant && selected.includes(r.member.id));
  const joining = chosen.filter((r) => r.canJoin).map((r) => r.member);
  const heroes = partyOf(state.roster.entities, state.campaign, campaignId);

  const start = () => {
    if (fighters.length > 0 && !window.confirm("C'è già un incontro in corso. Vuoi sostituirlo?")) return;
    const members = chosen.map((r) => r.member);
    dispatch({ type: "ENCOUNTER_START", payload: [...heroes.map(rosterCombatant), ...castCombatants(members, sheets, [])] });
    setSelected([]);
    onFight();
  };

  const join = () => {
    for (const payload of castCombatants(joining, sheets, fighters)) dispatch({ type: "ENCOUNTER_ADD", payload });
    dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" });
    setSelected([]);
    onFight();
  };

  return (
    <section className="castPanel" aria-label="Creature della scena">
      <header>
        <h3>In questa scena: {scene.title || "senza titolo"}</h3>
        {available.length > 1 && (
          <button className="btn" onClick={() => setSelected(chosen.length === available.length ? [] : available)}>
            {chosen.length === available.length ? "Nessuno" : "Tutti"}
          </button>
        )}
      </header>
      <ul>
        {rows.map(({ member, combatant, entry, inFight }) => (
          <li key={member.id}>
            <label>
              <input
                type="checkbox"
                checked={!!combatant && selected.includes(member.id)}
                disabled={!combatant}
                onChange={(e) => setSelected((ids) => (e.target.checked ? [...ids, member.id] : ids.filter((id) => id !== member.id)))}
              />
              <Token source={member.source} isPerson={"rosterId" in member.source} size={36} />
              <span>
                <strong>{combatant?.name ?? (entry?.name || member.name)}{member.count > 1 && ` ×${member.count}`}</strong>
                <small>
                  {combatant ? `CA ${combatant.ac ?? "–"} · ${combatant.hpMax} PF` : entry ? "Senza valori di combattimento" : "Scheda non trovata"}
                  {inFight > 0 && " · già in campo"}
                </small>
              </span>
            </label>
            {(combatant || entry) && <button className="btn" onClick={openSheet(member.source)} aria-label={`Apri la scheda: ${member.name}`}>Scheda</button>}
          </li>
        ))}
      </ul>
      <div className="sessionActions">
        {fighters.length > 0 && (
          <button className="btn primary" disabled={joining.length === 0} onClick={join}><Plus size={16} /> Aggiungi al combattimento</button>
        )}
        <button className={`btn ${fighters.length > 0 ? "" : "primary"}`} disabled={chosen.length === 0} onClick={start}>
          <Sword size={16} /> {fighters.length > 0 ? "Nuovo combattimento" : "Inizia il combattimento"}
        </button>
      </div>
      <p className="muted">Un nuovo combattimento comprende anche i personaggi giocanti.</p>
    </section>
  );
}
