import { useSyncExternalStore } from 'react';
import { getProgress, getServerProgress, subscribe } from './store';
import type { Progress } from './schema';

/** Hook de React que devuelve el progreso actual y se actualiza en cada cambio. */
export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, getProgress, getServerProgress);
}
