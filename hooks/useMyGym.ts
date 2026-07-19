import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { apiListMyGyms } from '../api/gyms';
import { Gym } from '../data/mockData';
import { useAuth } from '../context/AuthContext';

// Resolves the signed-in owner's gym via GET /api/gyms/mine — an authenticated,
// JWT-scoped endpoint that returns the owner's own gyms whether active or not.
// (Older versions of this hook scanned the public gym list and filtered by
// ownerId client-side, which also hid a deactivated gym from its own owner
// since the public list only ever returns active gyms.)
export function useMyGym() {
  const { user } = useAuth();
  const [gym, setGym] = useState<Gym | null | undefined>(undefined); // undefined = loading
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        setError(null);
        try {
          const myGyms = await apiListMyGyms();
          if (!cancelled) {
            setGym(myGyms[0] ?? null);
          }
        } catch (err) {
          if (!cancelled) {
            setGym(null);
            setError(err instanceof Error ? err.message : 'Could not reach the gym service.');
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [user?.id, reloadToken])
  );

  const retry = useCallback(() => setReloadToken((n) => n + 1), []);

  return { gym, isLoading: gym === undefined, error, retry };
}
