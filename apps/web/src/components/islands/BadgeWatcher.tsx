import { useEffect, useRef, useState } from 'react';
import { loadCatalog, type Catalog } from '../../lib/catalog';
import { badgeDefinitions, earnedBadgeIds } from '../../lib/progress/badges';
import { toDayKey } from '../../lib/progress/schema';
import { computeStats } from '../../lib/progress/stats';
import { awardBadges } from '../../lib/progress/store';
import { useProgress } from '../../lib/progress/useProgress';

interface Toast {
  id: string;
  title: string;
}

/**
 * Isla global: cuando cambia el progreso, comprueba si se ganó alguna insignia,
 * la registra y muestra una notificación discreta.
 */
export default function BadgeWatcher() {
  const progress = useProgress();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const firstRun = useRef(true);

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, []);

  useEffect(() => {
    if (!catalog) return;
    const stats = computeStats(progress, catalog, toDayKey(new Date()));
    const fresh = awardBadges(earnedBadgeIds(stats, catalog));
    // En la primera comprobación de la página no se notifica (evita avisos repetidos al recargar o importar).
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (fresh.length) {
      const defs = badgeDefinitions(catalog);
      setToasts((t) => [...t, ...fresh.map((id) => ({ id, title: defs.find((d) => d.id === id)?.title ?? id }))]);
    }
  }, [progress, catalog]);

  useEffect(() => {
    if (!toasts.length) return;
    const timer = setTimeout(() => setToasts((t) => t.slice(1)), 5000);
    return () => clearTimeout(timer);
  }, [toasts]);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-lg dark:border-brand-700 dark:bg-brand-900"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14 7 22l5-3 5 3-1.5-8" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Insignia obtenida
            </p>
            <p className="text-sm font-semibold text-brand-900 dark:text-white">{t.title}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
