import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { AddToEncounterButton } from "../../shared/components/AddToEncounterButton";
import { rosterCombatant } from "../encounter/combatants";
import { valuesFromSheet } from "../roster/baseSheet";
import { BaseSheetSelect } from "../roster/components/BaseSheetSelect";
import { SheetValues } from "../roster/components/SheetValues";
import type { CampaignEntry } from "./campaign.reducer";
import { useNpcs } from "./useNpcs";

const BLANK = { level: 1, hpMax: 10, ac: 10, speed: { walk: 30 }, initiativeBonus: 0, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } };

/** La parte facoltativa di un PNG: serve solo se può combattere. */
export function NpcValues({ entry }: { entry: CampaignEntry }) {
  const { state, dispatch } = useApp();
  const { sheetOf, addValues, removeValues } = useNpcs();
  const navigate = useNavigate();
  const [isAdding, setIsAdding] = useState(false);
  const sheet = sheetOf(entry);

  const add = (values: Parameters<typeof addValues>[1]) =>
    addValues(entry, values).then((id) => { setIsAdding(false); return id; }, () => window.alert("Valori non aggiunti: lo spazio del browser potrebbe essere pieno."));

  if (!sheet) {
    return (
      <section>
        <h4>Valori di combattimento</h4>
        {!isAdding ? (
          <>
            <p className="muted">Punti ferita, CA, caratteristiche e azioni. Servono solo se può combattere.</p>
            <p className="formActions"><button type="button" className="btn" onClick={() => setIsAdding(true)}><Plus size={16} /> Aggiungi i valori</button></p>
          </>
        ) : (
          <div className="npcForm">
            <label htmlFor="entryBase">Parti da una scheda ufficiale</label>
            <BaseSheetSelect id="entryBase" value="" onChange={(monster) => monster && add(valuesFromSheet(monster))} />
            <div className="sessionActions">
              <button type="button" className="btn" onClick={() => add(BLANK).then((id) => id && navigate(`/roster/${id}?modifica`))}><Pencil size={16} /> Scrivili a mano</button>
              <button type="button" className="btn" onClick={() => setIsAdding(false)}>Annulla</button>
            </div>
          </div>
        )}
      </section>
    );
  }

  const name = entry.name || "questo PNG";
  const inFight = state.encounter.entities.some((e) => e.source && "rosterId" in e.source && e.source.rosterId === sheet.id);
  return (
    <section className="npcValues">
      <h4>Valori di combattimento</h4>
      <SheetValues entity={sheet} />
      <div className="formActions">
        <AddToEncounterButton className="btn" alreadyIn={inFight} onAdd={() => {
          dispatch({ type: "ENCOUNTER_ADD", payload: rosterCombatant(sheet) });
          dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" });
        }} />
        <Link className="btn" to={`/roster/${sheet.id}?modifica`}><Pencil size={16} /> Modifica i valori</Link>
        <button type="button" className="btn" onClick={() => window.confirm(`Togliere i valori di combattimento di ${name}? Storia, legami e immagine restano.`) && removeValues(entry)}><Trash2 size={16} /> Togli i valori</button>
      </div>
    </section>
  );
}
