import { LocalStorageAdapter } from "./adapters/localStorage.adapter";
import { IndexedDbAdapter } from "./adapters/indexedDb.adapter";
import { SupabaseAdapter } from "./adapters/supabase.adapter";
import type { SettingsState } from "../../features/settings/types";
import type { StoredAppData } from "../../app/state/rootReducer";
import type { RecentItem } from "../../features/dashboard/types";
import type { ActiveEncounter, EncounterTemplate, HomebrewMonster } from "../../features/encounter/types";
import type { RollResult } from "../components/DiceTray/dice.types";
import { restoreSession, type SessionState } from "../../features/session/session.reducer";
import type { Backup } from "./backup";
import type { RosterEntity } from "../../features/roster/types";

const IMAGE_PREFIX = "image:";

class PersistenceService {
  private localKV = new LocalStorageAdapter();
  private localDB = new IndexedDbAdapter();
  private cloudDb = new SupabaseAdapter();

  async init() {
    await this.localKV.init();
    await this.localDB.init();
    await this.cloudDb.init();
  }

  /** Legge tutto ciò che serve ad AppProvider. Le voci mai salvate restano assenti. */
  async loadAppData(): Promise<StoredAppData> {
    const [settings, sessionNotes, recentItems, indices, encounter, entities, images, session] = await Promise.all([
      this.getSettings(),
      this.getSessionNotes(),
      this.localDB.getKey<RecentItem[]>("recent_items"),
      this.localDB.getKey<string[]>("favorites"),
      this.localDB.getKey<ActiveEncounter>("active_encounter"),
      this.getRoster(),
      this.getImages(),
      this.localDB.getKey<SessionState>("session_plans"),
    ]);

    return {
      images,
      session: restoreSession(session, Date.now()),
      ...(settings && { settings }),
      ...(indices && { favorites: { indices } }),
      ...(encounter && { encounter }),
      roster: { entities },
      dashboard: { sessionNotes, recentItems: recentItems ?? [] },
    };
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
    const [roster, customMonsters, encounterTemplates, activeEncounter, favorites, recentItems, sessionNotes, images, session] =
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
    
    // Auth & Sync layer future call
    // this.cloudDb.save('session_notes', { id: 'single', content: notes });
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

  async removeRosterEntity(id: string): Promise<void> {
      await this.localDB.remove("roster", id);
      await this.saveImage(`roster/${id}`, null);
  }
}

export const persistenceService = new PersistenceService();
