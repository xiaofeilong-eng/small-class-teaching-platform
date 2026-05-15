import { useState, useEffect, useCallback } from 'react';
import {
  getSyncState, subscribeSyncState, refreshUnsyncedCount, syncOfflineData,
} from '@/stores/offlineStore';

export function useOfflineSync() {
  const [state, setState] = useState(getSyncState());

  useEffect(() => {
    const unsub = subscribeSyncState(() => setState(getSyncState()));
    refreshUnsyncedCount();
    return unsub;
  }, []);

  const sync = useCallback(() => syncOfflineData(), []);

  return { ...state, sync };
}
