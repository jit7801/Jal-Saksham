import { useCallback, useEffect, useState } from "react";
import {
  getCachedDistricts,
  getLastSyncedTimestamp,
  removeCachedDistrict,
  type CachedDistrictMeta,
} from "../services/offlineDb";
import { syncDistrictToOffline } from "../services/apiClient";

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);
  const [cachedDistricts, setCachedDistricts] = useState<CachedDistrictMeta[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const refreshCacheState = useCallback(async () => {
    const [districts, synced] = await Promise.all([
      getCachedDistricts(),
      getLastSyncedTimestamp(),
    ]);
    setCachedDistricts(districts);
    setLastSyncedAt(synced);
  }, []);

  useEffect(() => {
    refreshCacheState();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshCacheState]);

  const syncDistrict = useCallback(
    async (districtName: string) => {
      setIsSyncing(true);
      try {
        const meta = await syncDistrictToOffline(districtName);
        await refreshCacheState();
        return meta;
      } finally {
        setIsSyncing(false);
      }
    },
    [refreshCacheState]
  );

  const deleteDistrictCache = useCallback(
    async (districtEn: string) => {
      await removeCachedDistrict(districtEn);
      await refreshCacheState();
    },
    [refreshCacheState]
  );

  return {
    isOnline,
    cachedDistricts,
    lastSyncedAt,
    isSyncing,
    syncDistrict,
    deleteDistrictCache,
    refreshCacheState,
  };
}
