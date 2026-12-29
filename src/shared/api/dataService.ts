import { supabase, isBackendActive } from "../lib/supabase";
import type { AppState } from "../../app/state/app.types";
import type { EncounterTemplate, HomebrewMonster } from "../../features/encounter/types";
import type { RosterEntity } from "../../features/roster/types";
import { initialDashboardState } from "../../features/dashboard/state/dashboard.reducer";
import { initialRosterState } from "../../features/roster/state/roster.reducer";

/**
 * Servizio per la gestione della persistenza dei dati (SaaS Layer).
 * Gestisce il caricamento e il salvataggio su Supabase con fallback locale.
 */

export async function saveSessionNotes(content: string) {
  if (!isBackendActive()) return;

  try {
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return;

    const { error } = await supabase!
      .from('session_notes')
      .upsert({ 
        user_id: user.id, 
        content: content,
        last_updated: new Date().toISOString()
      }, { onConflict: 'user_id' });

    if (error) throw error;
  } catch (err) {
    console.error("Error saving notes to Supabase:", err);
  }
}

export async function saveEncounterTemplate(template: EncounterTemplate) {
  if (!isBackendActive()) return;
  try {
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return;
    const { error } = await supabase!
      .from('encounter_templates')
      .upsert({
        id: template.id,
        user_id: user.id,
        name: template.name,
        entities: template.entities,
        difficulty: template.difficulty,
        total_xp: template.totalXp,
      });
    if (error) throw error;
  } catch (err) {
    console.error("Error saving encounter template:", err);
  }
}

export async function saveHomebrewMonster(monster: HomebrewMonster) {
  if (!isBackendActive()) return;
  try {
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return;
    const { error } = await supabase!
      .from('homebrew_monsters')
      .upsert({
        id: monster.id,
        user_id: user.id,
        name: monster.name,
        type: monster.type,
        cr: monster.cr,
        xp: monster.xp,
        ac: monster.ac,
        hp_max: monster.hpMax,
        abilities: monster.abilities,
        actions: monster.actions,
        notes: monster.notes
      });
    if (error) throw error;
  } catch (err) {
    console.error("Error saving homebrew monster:", err);
  }
}

export async function fetchAllData(): Promise<Partial<AppState> | null> {
  if (!isBackendActive()) return null;

  try {
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return null;

    const [notesRes, rosterRes] = await Promise.all([
      supabase!.from('session_notes').select('content').eq('user_id', user.id).single(),
      supabase!.from('roster').select('*').eq('user_id', user.id),
      // Manteniamo le chiamate per gli altri ma senza assegnazione se non necessari per lo stato orbitale
      supabase!.from('encounter_templates').select('*').eq('user_id', user.id),
      supabase!.from('homebrew_monsters').select('*').eq('user_id', user.id)
    ]);

    const result: Partial<AppState> = {
      dashboard: {
        ...initialDashboardState,
        sessionNotes: notesRes.data?.content || ""
      },
      roster: {
        ...initialRosterState,
        entities: rosterRes.data?.map(d => ({
          id: d.id,
          name: d.name,
          type: d.type as "pc" | "npc" | "mob",
          level: d.level,
          hpMax: d.hp_max,
          hpCurrent: d.hp_current,
          ac: d.ac,
          abilities: d.abilities,
          notes: d.notes
        })) || []
      }
    };
    return result;
  } catch (err) {
    console.error("Error fetching data from Supabase:", err);
    return null;
  }
}

/**
 * Sincronizza un'entità del roster
 */
export async function syncRosterEntity(entity: RosterEntity) {
    if (!isBackendActive()) return;
    
    try {
        const { data: { user } } = await supabase!.auth.getUser();
        if (!user) return;

        const { error } = await supabase!
            .from('roster')
            .upsert({
                id: entity.id,
                user_id: user.id,
                name: entity.name,
                type: entity.type,
                level: entity.level,
                hp_max: entity.hpMax,
                hp_current: entity.hpCurrent,
                ac: entity.ac,
                abilities: entity.abilities,
                notes: entity.notes,
                updated_at: new Date().toISOString()
            });

        if (error) throw error;
    } catch (err) {
        console.error("Error syncing roster entity:", err);
    }
}
