import { openDB, type IDBPDatabase } from "idb";
import type { StorageAdapter } from "../storage.types";

const DB_NAME = "D20_AT_HAND_DB";
const DB_VERSION = 1;

const prefixRange = (prefix: string) => IDBKeyRange.bound(prefix, `${prefix}\uffff`);

export class IndexedDbAdapter implements StorageAdapter {
  private db?: Promise<IDBPDatabase>;

  /** Si apre al primo uso: sul telefono di un giocatore l'archivio del DM non nasce nemmeno. */
  private get dbPromise() {
    return (this.db ??= this.initDB());
  }

  private async initDB() {
    return openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Create object stores for domain entities
        if (!db.objectStoreNames.contains("custom_monsters")) {
          db.createObjectStore("custom_monsters", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("encounter_templates")) {
          db.createObjectStore("encounter_templates", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("roster")) {
          db.createObjectStore("roster", { keyPath: "id" });
        }
        // A generic key-value store for everything else (like session notes)
        if (!db.objectStoreNames.contains("key_values")) {
          db.createObjectStore("key_values");
        }
      },
    });
  }

  async init(): Promise<void> {
    await this.dbPromise;
  }

  /**
   * Sostituisce tutto in un'unica transazione: o riesce per intero, o non cambia nulla.
   * Con `clearPrefix` toglie prima le chiavi che iniziano così.
   */
  async replaceAll(
    stores: Record<string, unknown[]>,
    keyValues: Record<string, unknown>,
    clearPrefix?: string
  ): Promise<void> {
    const db = await this.dbPromise;
    const tx = db.transaction([...Object.keys(stores), "key_values"], "readwrite");
    const writes: Promise<unknown>[] = [];
    for (const [name, items] of Object.entries(stores)) {
      const store = tx.objectStore(name);
      writes.push(store.clear(), ...items.map((item) => store.put(item)));
    }
    if (clearPrefix) writes.push(tx.objectStore("key_values").delete(prefixRange(clearPrefix)));
    for (const [key, value] of Object.entries(keyValues)) writes.push(tx.objectStore("key_values").put(value, key));
    await Promise.all([...writes, tx.done]);
  }

  // --- Entity Methods ---
  async get<T>(storeName: string, id: string): Promise<T | null> {
    const db = await this.dbPromise;
    const val = await db.get(storeName, id);
    return val as T || null;
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    const db = await this.dbPromise;
    return await db.getAll(storeName);
  }

  async save<T>(storeName: string, item: T & { id?: string }): Promise<void> {
    const db = await this.dbPromise;
    // item must have an id for object stores matching `keyPath: "id"`
    await db.put(storeName, item);
  }

  async remove(storeName: string, id: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete(storeName, id);
  }

  // --- Key-Value Methods ---
  async getKey<T>(key: string): Promise<T | null> {
    const db = await this.dbPromise;
    const val = await db.get("key_values", key);
    return val as T || null;
  }

  /** Tutte le voci la cui chiave inizia con `prefix`, che viene tolto dal risultato. */
  async getByPrefix<T>(prefix: string): Promise<Record<string, T>> {
    const db = await this.dbPromise;
    const tx = db.transaction("key_values");
    const [keys, values] = await Promise.all([
      tx.store.getAllKeys(prefixRange(prefix)),
      tx.store.getAll(prefixRange(prefix)),
    ]);
    return Object.fromEntries(keys.map((key, i) => [String(key).slice(prefix.length), values[i] as T]));
  }

  async setKey<T>(key: string, val: T): Promise<void> {
    const db = await this.dbPromise;
    await db.put("key_values", val, key);
  }

  async removeKey(key: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete("key_values", key);
  }
}
