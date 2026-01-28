import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';

import { db as firebaseDB } from '../firebase';
import { db } from './dbService';

/* ==============================
   TYPES
================================ */

export interface SyncItem {
  id: string;
  type: 'SALE' | 'PRODUCT' | 'EXPENSE' | 'CUSTOMER' | 'TRANSFER' | 'SERVICE';
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  payload: any;
  timestamp: number;
}

/* ==============================
   STORE MAP
================================ */

const STORE_MAP: Record<SyncItem['type'], string> = {
  SALE: 'sales',
  PRODUCT: 'products',
  CUSTOMER: 'customers',
  EXPENSE: 'expenses',
  TRANSFER: 'transfers',
  SERVICE: 'services'
};

/* ==============================
   SYNC SERVICE
================================ */

class SyncService {
  private isSyncing = false;

  /* ---------- ADD TO QUEUE ---------- */
  async queueSync(item: Omit<SyncItem, 'id' | 'timestamp'>) {
    const syncItem: SyncItem = {
      ...item,
      id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now()
    };

    await db.save('sync_queue', syncItem);

    if (navigator.onLine) {
      this.syncAll();
    }
  }

  /* ---------- SYNC ALL ---------- */
  async syncAll() {
    if (this.isSyncing || !navigator.onLine) return;

    const queue = await db.getAll<SyncItem>('sync_queue');
    if (queue.length === 0) return;

    // Oldest first (VERY IMPORTANT)
    queue.sort((a, b) => a.timestamp - b.timestamp);

    this.isSyncing = true;
    console.log(`[SyncService] Sync started (${queue.length} items)`);

    try {
      for (const item of queue) {
        const success = await this.syncItem(item);

        if (!success) {
          console.warn('[SyncService] Sync paused due to failure');
          break;
        }

        await db.delete('sync_queue', item.id);
        await this.markAsSynced(item);
      }

      window.dispatchEvent(new CustomEvent('app-sync-complete'));
      console.log('[SyncService] Sync completed');
    } catch (err) {
      console.error('[SyncService] Critical sync error:', err);
    } finally {
      this.isSyncing = false;
    }
  }

  /* ---------- SYNC SINGLE ITEM ---------- */
  private async syncItem(item: SyncItem): Promise<boolean> {
    const collectionName = STORE_MAP[item.type];
    if (!collectionName || !item.payload?.id) return false;

    try {
      const ref = doc(collection(firebaseDB, collectionName), item.payload.id);

      if (item.action === 'DELETE') {
        await deleteDoc(ref);
      } else {
        await setDoc(
          ref,
          {
            ...item.payload,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
      }

      return true;
    } catch (err) {
      console.error('[SyncService] Item sync failed:', item, err);
      return false;
    }
  }

  /* ---------- MARK LOCAL RECORD ---------- */
  private async markAsSynced(item: SyncItem) {
    const storeName = STORE_MAP[item.type];
    if (!storeName || !item.payload?.id) return;

    const records = await db.getAll<any>(storeName);
    const original = records.find(r => r.id === item.payload.id);

    if (original) {
      await db.save(storeName, {
        ...original,
        isSynced: true,
        lastSyncedAt: Date.now()
      });
    }
  }
}

/* ==============================
   EXPORT
================================ */

export const syncService = new SyncService();

/* ==============================
   AUTO SYNC WHEN ONLINE
================================ */

window.addEventListener('online', () => {
  console.log('[SyncService] Internet restored → syncing...');
  syncService.syncAll();
});