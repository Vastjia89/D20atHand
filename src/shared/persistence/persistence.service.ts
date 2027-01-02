import { LocalStorageAdapter } from "./adapters/localStorage.adapter";
import { IndexedDbAdapter } from "./adapters/indexedDb.adapter";
import type { SettingsState } from "../../features/settings/types";
import type { StoredAppData } from "../../app/state/rootReducer";
import type { RecentItem } from "../../features/dashboard/types";
import type { ActiveEncounter, EncounterTemplate, HomebrewMonster } from "../../features/encounter/types";
import type { RollResult } from "../components/DiceTray/dice.types";
import { restoreSession, type SessionState } from "../../features/session/session.reducer";
import type { CampaignState } from "../../features/campaign/campaign.reducer";
import { mergeNpcs } from "../../features/campaign/npc";
import type { Backup } from "./backup";
import type { RosterEntity } from "../../features/roster/types";

const IMAGE_PREFIX = "image:";
/** I dati com'erano prima di unire diario e schede dei PNG. */
const NPC_COPY = "npc_copy";

class PersistenceService {
  private localKV = new LocalStorageAdapter();
  private localDB = new IndexedDbAdapter();
  private npcMerge?: Promise<void>;

  async init() {
    await this.localKV.init();
    await this.localDB.init();
  }

  /** Legge tutto ciò che serve ad AppProvider. Le voci mai salvate restano assenti. */
  async loadAppData(): Promise<StoredAppData> {
    // Una volta sola, anche se il caricamento parte due volte
    this.npcMerge ??= this.mergeNpcs().catch((e) => console.error("Unione dei PNG non riuscita, i dati restano com'erano:", e));
    await this.npcMerge;
    const [settings, sessionNotes, recentItems, indices, encounter, entities, images, session, campaign] = await Promise.all([
      this.getSettings(),
      this.getSessionNotes(),
      this.localDB.getKey<RecentItem[]>("recent_items"),
      this.localDB.getKey<string[]>("favorites"),
      this.localDB.getKey<ActiveEncounter>("active_encounter"),
      this.getRoster(),
      this.getImages(),
      this.localDB.getKey<SessionState>("session_plans"),
      this.localDB.getKey<CampaignState>("campaign"),
    ]);

    return {
      images,
      ...(campaign && { campaign }),
      session: restoreSession(session, Date.now()),
      ...(settings && { settings }),
      ...(indices && { favorites: { indices } }),
      ...(encounter && { encounter }),
      roster: { entities },
      dashboard: { sessionNotes, recentItems: recentItems ?? [] },
    };
  }

  /** Prima mette da parte una copia, poi scrive tutto insieme: o riesce per intero, o non cambia nulla. */
  private async mergeNpcs(): Promise<void> {
    const { images = {}, ...copy } = await this.exportBackup();
    const merged = mergeNpcs({ roster: copy.roster, campaign: copy.campaign ?? { entries: [] }, images, plans: copy.session?.plans ?? [] }, Date.now());
    if (!merged) return;
    await this.localDB.replaceAll({ roster: merged.roster }, {
      // Le immagini non servono nella copia: l'unione ne aggiunge, ma non ne toglie
      [NPC_COPY]: copy,
      campaign: merged.campaign,
      ...Object.fromEntries(Object.entries(merged.images).map(([key, image]) => [IMAGE_PREFIX + key, image])),
    });
  }

  getNpcCopy(): Promise<Backup | null> {
    return this.localDB.getKey<Backup>(NPC_COPY);
  }

  async undoNpcMerge(): Promise<void> {
    const copy = await this.getNpcCopy();
    if (!copy) throw new Error("Copia non trovata.");
    await this.importBackup({ ...copy, campaign: { entries: [], ...copy.campaign, npcMerge: "off" } });
  }

  /** L'unione riparte al prossimo caricamento. */
  async allowNpcMerge(): Promise<void> {
    const campaign = await this.localDB.getKey<CampaignState>("campaign");
    if (campaign) await this.saveCampaign({ ...campaign, npcMerge: undefined });
  }

  async saveFavorites(indices: string[]): Promise<void> {
    await this.localDB.setKey("favorites", indices);
  }

  async saveRecentItems(items: RecentItem[]): Promise<void> {
    await this.localDB.setKey("recent_items", items);
  }

  /** Combattimento in corso, così sopravvive al ricaricamento della pagina. */
  async saveActiveEncounter(encounter: ActiveEncounter): Promise<void> {
    await this.localDB.setKey("active_encounter", encounter);
  }

  async saveSession(session: SessionState): Promise<void> {
    await this.localDB.setKey("session_plans", session);
  }

  async saveCampaign(campaign: CampaignState): Promise<void> {
    await this.localDB.setKey("campaign", campaign);
  }

  // --- Immagini dell'utente ---
  async getImages(): Promise<Record<string, string>> {
    return this.localDB.getByPrefix<string>(IMAGE_PREFIX);
  }

  /** Salva l'immagine, o la toglie se è null. */
  async saveImage(key: string, image: string | null): Promise<void> {
    if (image) await this.localDB.setKey(IMAGE_PREFIX + key, image);
    else await this.localDB.removeKey(IMAGE_PREFIX + key);
  }

  // --- Copia di sicurezza ---
  async exportBackup(): Promise<Backup> {
    const [roster, customMonsters, encounterTemplates, activeEncounter, favorites, recentItems, sessionNotes, images, session, campaign] =
      await Promise.all([
        this.getRoster(),
        this.getCustomMonsters(),
        this.getSavedEncounters(),
        this.localDB.getKey<ActiveEncounter>("active_encounter"),
        this.localDB.getKey<string[]>("favorites"),
        this.localDB.getKey<RecentItem[]>("recent_items"),
        this.getSessionNotes(),
        this.getImages(),
        this.localDB.getKey<SessionState>("session_plans"),
        this.localDB.getKey<CampaignState>("campaign"),
      ]);
    return {
      app: "d20-at-hand",
      version: 1,
      createdAt: new Date().toISOString(),
      roster,
      customMonsters,
      encounterTemplates,
      activeEncounter,
      favorites: favorites ?? [],
      recentItems: recentItems ?? [],
      sessionNotes,
      images,
      ...(session && { session }),
      ...(campaign && { campaign }),
    };
  }

  async importBackup(backup: Backup): Promise<void> {
    // Le copie fatte prima delle immagini non le contengono: quelle attuali restano.
    const images = Object.entries(backup.images ?? {}).map(([key, image]) => [IMAGE_PREFIX + key, image]);
    await this.localDB.replaceAll(
      { roster: backup.roster, custom_monsters: backup.customMonsters, encounter_templates: backup.encounterTemplates },
      {
        active_encounter: backup.activeEncounter,
        favorites: backup.favorites,
        recent_items: backup.recentItems,
        session_notes: backup.sessionNotes,
        // Come per le immagini: una copia vecchia non cancella le scalette.
        ...(backup.session && { session_plans: backup.session }),
        ...(backup.campaign && { campaign: backup.campaign }),
        ...Object.fromEntries(images),
      },
      backup.images && IMAGE_PREFIX
    );
  }

  // --- User Settings ---
  async getSettings(): Promise<SettingsState | null> {
    return this.localKV.getKey<SettingsState>("settings");
  }

  async saveSettings(settings: SettingsState): Promise<void> {
    await this.localKV.setKey("settings", settings);
  }

  // --- Dice History ---
  async getDiceHistory(): Promise<RollResult[]> {
    return (await this.localKV.getKey<RollResult[]>("diceHistory")) || [];
  }

  async saveDiceHistory(history: RollResult[]): Promise<void> {
    await this.localKV.setKey("diceHistory", history);
  }

  // --- Session Notes ---
  async getSessionNotes(): Promise<string> {
    const raw = await this.localDB.getKey<string>("session_notes");
    return raw || "";
  }

  async saveSessionNote(notes: string): Promise<void> {
    await this.localDB.setKey("session_notes", notes);

  }

  // --- Custom Monsters ---
  async getCustomMonsters(): Promise<HomebrewMonster[]> {
    return this.localDB.getAll<HomebrewMonster>("custom_monsters");
  }

  async saveCustomMonster(monster: HomebrewMonster): Promise<void> {
    await this.localDB.save("custom_monsters", monster);
  }

  async removeCustomMonster(id: string): Promise<void> {
    await this.localDB.remove("custom_monsters", id);
    await this.saveImage(`homebrew/${id}`, null);
  }

  // --- Encounters ---
  async getSavedEncounters(): Promise<EncounterTemplate[]> {
    return this.localDB.getAll<EncounterTemplate>("encounter_templates");
  }

  async saveEncounter(encounter: EncounterTemplate): Promise<void> {
    await this.localDB.save("encounter_templates", encounter);
  }

  async removeEncounter(id: string): Promise<void> {
    await this.localDB.remove("encounter_templates", id);
  }

  // --- Roster (Bonus) ---
  async getRoster(): Promise<RosterEntity[]> {
      return this.localDB.getAll<RosterEntity>("roster");
  }

  async saveRosterEntity(entity: RosterEntity): Promise<void> {
      await this.localDB.save("roster", entity);
  }

  async removeRosterEntity(id: string, keepImage = false): Promise<void> {
      await this.localDB.remove("roster", id);
      if (!keepImage) await this.saveImage(`roster/${id}`, null);
  }
}

export const persistenceService = new PersistenceService();
