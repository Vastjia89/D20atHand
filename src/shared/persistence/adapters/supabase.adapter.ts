import { supabase, isBackendActive } from "../../../shared/lib/supabase";
import type { StorageAdapter } from "../storage.types";

export class SupabaseAdapter implements StorageAdapter {
  async init(): Promise<void> {
    // Supabase client is already initialized
    return Promise.resolve();
  }

  // --- Entity Methods ---
  async get<T>(storeName: string, id: string): Promise<T | null> {
    if (!isBackendActive()) return null;
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase!
      .from(storeName)
      .select("*")
      .eq("user_id", user.id)
      .eq("id", id)
      .single();

    if (error || !data) return null;
    return data as T;
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    if (!isBackendActive()) return [];
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase!
      .from(storeName)
      .select("*")
      .eq("user_id", user.id);

    if (error || !data) return [];
    return data as T[];
  }

  async save<T>(storeName: string, item: T & { id?: string }): Promise<void> {
    if (!isBackendActive()) return;
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return;

    // We assume the item is already mapped to Supabase columns or Supabase parses JSON 
    // Usually we have specific formats like hp_max, etc. 
    // We will handle exact mapping at the service level before sending to StorageAdapter, 
    // or keep Supabase specific mapping out of this generic DB interface.
    // For now we persist it directly as object keys mapping to columns
    const payload = { ...item, user_id: user.id };
    
    // session_notes uses an explicit upsert avoiding "id" requirement
    if (storeName === 'session_notes' && !item.id) {
       await supabase!.from('session_notes').upsert(payload, { onConflict: 'user_id' });
       return;
    }

    await supabase!.from(storeName).upsert(payload);
  }

  async remove(storeName: string, id: string): Promise<void> {
    if (!isBackendActive()) return;
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return;

    await supabase!
      .from(storeName)
      .delete()
      .eq("user_id", user.id)
      .eq("id", id);
  }

  // --- Key-Value Methods ---
  // Key-Value mapping is tricky in Supabase unless we have a specific 'preferences' table.
  // We'll leave it as a no-op for now unless explicitly needed.
  async getKey<T>(): Promise<T | null> {
    return null; 
  }

  async setKey(): Promise<void> {
    return; 
  }

  async removeKey(): Promise<void> {
    return;
  }
}
