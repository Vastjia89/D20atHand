import { useApp } from "../../app/providers/useApp";
import { useSaveImage } from "../images/useSaveImage";
import { useRoster } from "../roster/hooks/useRoster";
import type { RosterEntity } from "../roster/types";
import type { CampaignEntry } from "./campaign.reducer";
import { entryFromSheet, entryOfSheet, imageKeyOf, joinNpc, sheetIdOf, type Doubt } from "./npc";
import { activeCampaign } from "./party";

type EntryChanges = Partial<Omit<CampaignEntry, "id" | "links">>;

/** Tiene insieme la voce di un PNG e i suoi valori di combattimento. */
export function useNpcs() {
  const { state, dispatch } = useApp();
  const { entities, addEntity, updateEntity, removeEntity } = useRoster();
  const saveImage = useSaveImage();
  const { entries } = state.campaign;
  const edit = (id: string, changes: EntryChanges) => dispatch({ type: "CAMPAIGN_EDIT", payload: { id, changes } });
  const sheetOf = (entry: CampaignEntry) => entities.find((s) => s.type !== "pc" && s.id === sheetIdOf(entry));

  return {
    sheetOf,

    editEntry(entry: CampaignEntry, changes: EntryChanges) {
      edit(entry.id, changes);
      const sheet = sheetOf(entry);
      if (!sheet || !("name" in changes || "role" in changes)) return;
      updateEntity({ ...sheet, name: changes.name ?? entry.name, role: ("role" in changes ? changes.role : entry.role) || undefined });
    },

    /** Dopo il modulo: la voce segue la scheda, e nasce se mancava. Restituisce la scheda da salvare. */
    settleSheet(sheet: RosterEntity, campaignId = activeCampaign(state.campaign)?.id): RosterEntity {
      const entry = entryOfSheet(entries, sheet.id);
      if (entry) edit(entry.id, { name: sheet.name, role: sheet.role });
      else if (sheet.type === "npc") dispatch({ type: "CAMPAIGN_ADD", payload: entryFromSheet(sheet, campaignId) });
      else return sheet;
      return { ...sheet, notes: undefined };
    },

    async addValues(entry: CampaignEntry, values: Omit<RosterEntity, "id" | "type" | "name">) {
      const id = sheetIdOf(entry);
      const image = state.images[imageKeyOf(entry)];
      if (image && !entry.rosterId) await saveImage(`roster/${id}`, image);
      addEntity({ ...values, id, type: "npc", name: entry.name, role: entry.role });
      edit(entry.id, { rosterId: id });
      return id;
    },

    /** Resta tutto il resto, e anche il suo posto nelle scene. */
    removeValues: (entry: CampaignEntry) => removeEntity(sheetIdOf(entry), { keepImage: true }),

    removeNpc(entry: CampaignEntry) {
      for (const key of new Set([`campaign/${entry.id}`, imageKeyOf(entry)])) saveImage(key, null).catch((e) => console.error(e));
      if (sheetOf(entry)) removeEntity(sheetIdOf(entry));
      dispatch({ type: "CAMPAIGN_REMOVE", payload: { id: entry.id } });
    },

    async resolve({ sheet, entry }: Doubt, isSame: boolean) {
      if (!isSame) {
        dispatch({ type: "CAMPAIGN_ADD", payload: entryFromSheet(sheet, activeCampaign(state.campaign)?.id) });
        updateEntity({ ...sheet, notes: undefined });
        return;
      }
      const image = state.images[`campaign/${entry.id}`];
      if (image && !state.images[`roster/${sheet.id}`]) await saveImage(`roster/${sheet.id}`, image);
      const joined = joinNpc(entry, sheet);
      updateEntity(joined.sheet);
      const { name, role, secret, rosterId } = joined.entry;
      edit(entry.id, { name, role, secret, rosterId });
    },
  };
}
