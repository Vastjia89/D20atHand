export interface StorageAdapter {
  init(): Promise<void>;
  
  // Generic Entity Methods (e.g. for arrays of objects)
  get<T>(storeName: string, id: string): Promise<T | null>;
  getAll<T>(storeName: string): Promise<T[]>;
  save<T>(storeName: string, item: T & { id?: string }): Promise<void>;
  remove(storeName: string, id: string): Promise<void>;
  
  // Key-Value Methods (e.g. for singleton config or raw string values)
  getKey<T>(key: string): Promise<T | null>;
  setKey<T>(key: string, val: T): Promise<void>;
  removeKey(key: string): Promise<void>;
}
