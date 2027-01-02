import { normalizeText } from "../../shared/srd/srd";
import type { RosterEntity } from "../roster/types";
import type { SessionPlan } from "../session/session.reducer";
import type { CampaignEntry, CampaignState } from "./campaign.reducer";

/** Il codice con cui scene e incontri conoscono un PNG, anche se non ha ancora i valori di combattimento. */
export const sheetIdOf = (entry: CampaignEntry) => entry.rosterId ?? entry.id;
export const entryOfSheet = (entries: CampaignEntry[], sheetId: string) => entries.find((e) => sheetIdOf(e) === sheetId);

export const imageKeyOf = (entry: CampaignEntry) => (entry.rosterId ? `roster/${entry.rosterId}` : `campaign/${entry.id}`);

const addLine = (text = "", line = "") => [text.trimEnd(), line.trim()].filter(Boolean).join("\n\n");

/** La voce di un PNG che finora aveva solo la scheda. Le note erano solo per il Master, quindi vanno nel segreto. */
export function entryFromSheet(sheet: RosterEntity, campaignId?: string): CampaignEntry {
  return {
    id: sheet.id, kind: "PNG", name: sheet.name, text: "", links: [], plans: [], rosterId: sheet.id,
    ...(sheet.role && { role: sheet.role }),
    ...(sheet.notes?.trim() && { secret: sheet.notes.trim() }),
    ...(campaignId && { campaignId }),
  };
}

/** Nome, ruolo e note stanno nella voce; la scheda tiene i valori e una copia di nome e ruolo. */
export function joinNpc(entry: CampaignEntry, sheet: RosterEntity): { entry: CampaignEntry; sheet: RosterEntity } {
  const name = entry.name.trim() ? entry.name : sheet.name;
  const role = entry.role ?? sheet.role;
  const oldName = normalizeText(name) !== normalizeText(sheet.name) ? sheet.name : "";
  const oldRole = entry.role && sheet.role && entry.role !== sheet.role ? sheet.role : "";
  const secret = [oldName && `Nome sulla scheda: ${oldName}`, oldRole && `Ruolo sulla scheda: ${oldRole}`, sheet.notes]
    .reduce<string>((text, line) => addLine(text, line || ""), entry.secret ?? "");
  const isSame = name === entry.name && name === sheet.name && role === entry.role && role === sheet.role && !sheet.notes?.trim() && entry.rosterId === sheet.id;
  if (isSame) return { entry, sheet };
  return {
    entry: { ...entry, name, rosterId: sheet.id, ...(role && { role }), ...(secret && { secret }) },
    sheet: { ...sheet, name, role, notes: undefined },
  };
}

export type Doubt = { sheet: RosterEntity; entry: CampaignEntry };

/** PNG con lo stesso nome ma non collegati: solo il Master sa se sono la stessa persona. */
export function doubtsOf(roster: RosterEntity[], entries: CampaignEntry[]): Doubt[] {
  const withValues = new Set(roster.map((s) => s.id));
  return looseNpcs(roster, entries).flatMap((sheet) => {
    const entry = entries.find((e) => e.kind === "PNG" && !withValues.has(sheetIdOf(e)) && normalizeText(e.name) === normalizeText(sheet.name));
    return entry ? [{ sheet, entry }] : [];
  });
}

/** Schede di PNG che non hanno una voce nel diario. */
export const looseNpcs = (roster: RosterEntity[], entries: CampaignEntry[]) =>
  roster.filter((s) => s.type === "npc" && !entryOfSheet(entries, s.id));

export type NpcData = { roster: RosterEntity[]; campaign: CampaignState; images: Record<string, string>; plans: SessionPlan[] };

/**
 * Riunisce diario e schede: una voce sola per ogni PNG. Restituisce null se non c'è niente da cambiare.
 * `images` contiene solo le immagini da aggiungere.
 */
export function mergeNpcs({ roster, campaign, images, plans }: NpcData, now: number): Pick<NpcData, "roster" | "campaign" | "images"> | null {
  if (campaign.npcMerge === "off") return null;
  const sheets = new Map(roster.map((s) => [s.id, s]));
  const added: Record<string, string> = {};
  const taken = new Set<string>();
  let linked = 0;

  const entries = campaign.entries.map((old) => {
    let entry = old;
    let sheet = old.rosterId ? sheets.get(old.rosterId) : undefined;
    if (!sheet || sheet.type === "pc") return old;
    const isShared = taken.has(sheet.id);
    if (isShared) {
      // Due voci sulla stessa scheda: la seconda ne riceve una copia, così nessuna perde i valori
      const portrait = images[`roster/${sheet.id}`] ?? images[`campaign/${old.id}`];
      if (portrait) added[`roster/${old.id}`] = portrait;
      sheet = { ...roster.find((s) => s.id === old.rosterId)!, id: old.id };
      entry = { ...old, rosterId: old.id };
    } else if (!images[`roster/${sheet.id}`] && images[`campaign/${old.id}`]) {
      added[`roster/${sheet.id}`] = images[`campaign/${old.id}`];
    }
    taken.add(sheet.id);
    const joined = joinNpc(entry, sheet);
    if (joined.entry !== old || joined.sheet !== sheet) linked += 1;
    sheets.set(sheet.id, joined.sheet);
    return joined.entry;
  });

  const all = [...sheets.values()];
  const doubtful = new Set(doubtsOf(all, entries).map((d) => d.sheet.id));
  const created = looseNpcs(all, entries).filter((s) => !doubtful.has(s.id)).map((sheet) => {
    sheets.set(sheet.id, { ...sheet, notes: undefined });
    return entryFromSheet(sheet, campaignOf(sheet.id, plans));
  });

  if (linked + created.length + Object.keys(added).length === 0) return null;
  return {
    roster: [...sheets.values()],
    campaign: { ...campaign, entries: [...created, ...entries], npcMerge: { at: now, linked, created: created.length } },
    images: added,
  };
}

/** La campagna delle scene in cui compare, se è una sola. */
function campaignOf(sheetId: string, plans: SessionPlan[]): string | undefined {
  const ids = new Set(plans.filter((p) => p.scenes.some((s) => s.cast?.some((m) => "rosterId" in m.source && m.source.rosterId === sheetId))).map((p) => p.campaignId));
  return ids.size === 1 ? [...ids][0] : undefined;
}
