import { Product, Sale, Customer, Expense, Transfer, ServiceRecord } from '../types';

const DB_NAME = 'ChronosVault_Production_v1';
const DB_VERSION = 6;

export const STORES = {
  products: 'products',
  sales: 'sales',
  customers: 'customers',
  expenses: 'expenses',
  settings: 'settings',
  users: 'users',
  sync_queue: 'sync_queue',
  transfers: 'transfers',
  services: 'services'
};

class DBService {
  private db: IDBDatabase | null = null;

  // 🔹 INIT DATABASE
  async init(): Promise<void> {
    if (this.db) return;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;

        Object.values(STORES).forEach(storeName => {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        });
      };

      request.onsuccess = (event: any) => {
        this.db = event.target.result;
        resolve();
      };

      request.onerror = () => reject(request.error);
    });
  }

  // 🔹 GET STORE
  private async getStore(
    name: string,
    mode: IDBTransactionMode = 'readonly'
  ): Promise<IDBObjectStore> {
    await this.init();
    if (!this.db) throw new Error('Database not connected');
    return this.db.transaction(name, mode).objectStore(name);
  }

  // 🔹 GET ALL
  async getAll<T>(storeName: string): Promise<T[]> {
    try {
      const store = await this.getStore(storeName);
      return new Promise((resolve, reject) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  }

  // 🔹 GET BY ID
  async getById<T>(storeName: string, id: string): Promise<T | null> {
    try {
      const store = await this.getStore(storeName);
      return new Promise((resolve, reject) => {
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  // 🔹 SAVE ONE
  async save<T extends { id: string }>(
    storeName: string,
    item: T
  ): Promise<void> {
    const store = await this.getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // 🔹 SAVE MANY
  async saveAll<T extends { id: string }>(
    storeName: string,
    items: T[]
  ): Promise<void> {
    if (items.length === 0) return;
    const store = await this.getStore(storeName, 'readwrite');

    return new Promise((resolve, reject) => {
      let done = 0;
      items.forEach(item => {
        const req = store.put(item);
        req.onsuccess = () => {
          done++;
          if (done === items.length) resolve();
        };
        req.onerror = () => reject(req.error);
      });
    });
  }

  // 🔹 DELETE
  async delete(storeName: string, id: string): Promise<void> {
    const store = await this.getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // 🔹 CLEAR STORE
  async clear(storeName: string): Promise<void> {
    const store = await this.getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }
}

export const db = new DBService();