import Dexie, { Table } from 'dexie';

export interface OfflineWeakness {
  id?: number;
  studentIds: number[];
  kpId: number;
  subjectId: number;
  masteryLevel: string;
  remark: string;
  createdAt: string;
  synced: number; // 0=false, 1=true (Dexie doesn't support boolean indexing)
}

class OfflineDatabase extends Dexie {
  weaknesses!: Table<OfflineWeakness, number>;

  constructor() {
    super('SmallClassOfflineDB');
    this.version(1).stores({
      weaknesses: '++id, synced, createdAt',
    });
  }
}

export const offlineDB = new OfflineDatabase();

export async function saveOfflineWeakness(data: Omit<OfflineWeakness, 'id' | 'synced' | 'createdAt'>) {
  return offlineDB.weaknesses.add({
    ...data,
    synced: 0,
    createdAt: new Date().toISOString(),
  });
}

export async function getUnsyncedWeaknesses(): Promise<OfflineWeakness[]> {
  return offlineDB.weaknesses.where('synced').equals(0).toArray();
}

export async function getUnsyncedCount(): Promise<number> {
  return offlineDB.weaknesses.where('synced').equals(0).count();
}

export async function markWeaknessSynced(id: number) {
  return offlineDB.weaknesses.update(id, { synced: 1 });
}

// Sync state
interface SyncState {
  isOnline: boolean;
  unsyncedCount: number;
  syncing: boolean;
  lastSyncTime: string | null;
  listeners: Set<() => void>;
}

const syncState: SyncState = {
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  unsyncedCount: 0,
  syncing: false,
  lastSyncTime: null,
  listeners: new Set(),
};

export function subscribeSyncState(listener: () => void) {
  syncState.listeners.add(listener);
  return () => { syncState.listeners.delete(listener); };
}

function notify() { syncState.listeners.forEach((fn) => fn()); }

export function getSyncState() {
  return {
    isOnline: syncState.isOnline,
    unsyncedCount: syncState.unsyncedCount,
    syncing: syncState.syncing,
    lastSyncTime: syncState.lastSyncTime,
  };
}

export async function refreshUnsyncedCount() {
  syncState.unsyncedCount = await getUnsyncedCount();
  notify();
}

export async function syncOfflineData() {
  if (!syncState.isOnline || syncState.syncing) return;
  syncState.syncing = true;
  notify();
  try {
    const { default: api } = await import('@/lib/api');
    const weaknesses = await getUnsyncedWeaknesses();
    for (const w of weaknesses) {
      try {
        await api.post('/analysis/weakness-record', {
          studentIds: w.studentIds, kpId: w.kpId,
          subjectId: w.subjectId, masteryLevel: w.masteryLevel,
        });
        await markWeaknessSynced(w.id!);
      } catch { /* retry next time */ }
    }
    syncState.lastSyncTime = new Date().toISOString();
    await refreshUnsyncedCount();
  } finally {
    syncState.syncing = false;
    notify();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { syncState.isOnline = true; notify(); syncOfflineData(); });
  window.addEventListener('offline', () => { syncState.isOnline = false; notify(); });
}
