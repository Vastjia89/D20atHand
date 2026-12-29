import type { StorageAdapter } from "../storage.types";

export class LocalStorageAdapter implements StorageAdapter {
  async init(): Promise<void> {
    // LocalStorage is always initialized
    return Promise.resolve();
  }

  // --- Entity Methods ---
  // Store an array of objects under a single localStorage key
  async get<T>(storeName: string, id: string): Promise<T | null> {
    const list = await this.getAll<T & { id?: string }>(storeName);
    const item = list.find((x) => x.id === id);
    return item ? (item as T) : null;
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    const raw = localStorage.getItem(`d20_store_${storeName}`);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  async save<T>(storeName: string, item: T & { id?: string }): Promise<void> {
    const list = await this.getAll<T & { id?: string }>(storeName);
    
    // Se ha un ID, cerchiamo di aggiornarlo, altrimenti lo aggiungiamo
    if (item.id) {
      const idx = list.findIndex((x) => x.id === item.id);
      if (idx >= 0) {
        list[idx] = item;
      } else {
        list.push(item);
      }
    } else {
      list.push(item);
    }

    localStorage.setItem(`d20_store_${storeName}`, JSON.stringify(list));
  }

  async remove(storeName: string, id: string): Promise<void> {
    let list = await this.getAll<{ id?: string }>(storeName);
    list = list.filter((x) => x.id !== id);
    localStorage.setItem(`d20_store_${storeName}`, JSON.stringify(list));
  }

  // --- Key-Value Methods ---
  async getKey<T>(key: string): Promise<T | null> {
    const raw = localStorage.getItem(`d20_kv_${key}`);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  async setKey<T>(key: string, val: T): Promise<void> {
    localStorage.setItem(`d20_kv_${key}`, JSON.stringify(val));
  }

  async removeKey(key: string): Promise<void> {
    localStorage.removeItem(`d20_kv_${key}`);
  }
}
