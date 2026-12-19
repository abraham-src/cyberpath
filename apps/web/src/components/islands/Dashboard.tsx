import { useEffect, useMemo, useState } from 'react';
import { loadCatalog, type Catalog } from '../../lib/catalog';
import { badgeDefinitions, type BadgeTier } from '../../lib/progress/badges';
import { toDayKey, type Progress } from '../../lib/progress/schema';
import { computeStats, type Stats } from '../../lib/progress/stats';
import { useProgress } from '../../lib/progress/useProgress';

const card = 'rounded-lg border border-slate-200 bg-white dark:border-brand-800 dark:bg-brand-900/40';
const label = 'text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400';

export default function Dashboard() {
  const progress = useProgress();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch(() => setError(true));
  }, []);

  const stats = useMemo(
    () => (catalog ? computeStats(progress, catalog, toDayKey(new Date())) : null),
    [progress, catalog],
  );

  if (error) {
    return <p className="text-sm text-red-700 dark:text-red-400">No se pudo cargar el catálogo del programa.</p>;
  }
  if (!catalog || !stats) {
    return <p className="text-sm text-slate-500">Cargando tu progreso…</p>;
  }

  return (
    <div className="space-y-8">
      <Kpis stats={stats} badges={Object.keys(progress.badges).length} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <LevelProgress stats={stats} catalog={catalog} />
        <div className="space-y-6">
          <Continue stats={stats} />
          <Activity progress={progress} />
        </div>
      </div>
      <Badges progress={progress} catalog={catalog} />
    </div>
  );
}

function Kpis({ stats, badges }: { stats: Stats; badges: number }) {
  const items = [
    { label: 'Puntos', value: stats.points.toLocaleString('es-MX'), hint: `${stats.flags} flags capturadas` },
    {
      label: 'Salas completadas',
      value: `${stats.roomsDone} / ${stats.roomsTotal}`,
      hint: `${stats.questionsDone} preguntas`,
    },
    {
      label: 'Racha actual',
      value: `${stats.streak.current} ${stats.streak.current === 1 ? 'día' : 'días'}`,
      hint: stats.streak.activeToday ? 'Ya practicaste hoy' : `Mejor racha: ${stats.streak.best}`,
    },
    { label: 'Insignias', value: String(badges), hint: 'Ver abajo' },
  ];
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className={`${card} px-5 py-4`}>
          <dt className={label}>{i.label}</dt>
          <dd className="mt-1 text-2xl font-semibold text-brand-900 dark:text-white">{i.value}</dd>
          <dd className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{i.hint}</dd>
        </div>
      ))}
    </dl>
  );
}

function Bar({ value, total }: { value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-brand-950" aria-hidden="true">
      <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

function LevelProgress({ stats, catalog }: { stats: Stats; catalog: Catalog }) {
  return (
    <section className={`${card} p-6`} aria-labelledby="progreso-niveles">
      <h2 id="progreso-niveles" className="text-lg font-semibold text-brand-900 dark:text-white">
        Progreso por nivel
      </h2>
      <ul className="mt-5 space-y-5">
        {catalog.levels.map((l) => {
          const b = stats.byLevel[l.id]!;
          const pct = b.questionsTotal ? Math.round((b.questionsDone / b.questionsTotal) * 100) : 0;
          return (
            <li key={l.id}>
              <a href={`/programa/${l.id}`} className="group block">
                <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
                  <span className="font-medium text-slate-800 group-hover:text-brand-600 dark:text-slate-100 dark:group-hover:text-brand-200">
                    <span className="mr-2 font-mono text-xs font-semibold text-accent-600 dark:text-accent-500">
                      {l.code}
                    </span>
                    {l.title}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {b.roomsTotal ? `${b.roomsDone}/${b.roomsTotal} salas · ${pct}%` : 'Próximamente'}
                  </span>
                </div>
                <Bar value={b.questionsDone} total={b.questionsTotal} />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Continue({ stats }: { stats: Stats }) {
  const room = stats.nextRoom;
  return (
    <section className={`${card} p-6`}>
      <h2 className={label}>Continúa donde lo dejaste</h2>
      {room ? (
        <a href={`/salas/${room.id}`} className="group mt-3 block">
          <span className="font-mono text-xs font-semibold text-accent-600 dark:text-accent-500">{room.code}</span>
          <span className="mt-0.5 block font-semibold text-brand-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-200">
            {room.title} →
          </span>
        </a>
      ) : (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          ¡Completaste todas las salas publicadas! Pronto habrá contenido nuevo.
        </p>
      )}
    </section>
  );
}

const WEEKS = 16;

function Activity({ progress }: { progress: Progress }) {
  const days = useMemo(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    // Empieza en el lunes de hace WEEKS-1 semanas.
    const start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7);
    const out: { key: string; count: number; future: boolean }[] = [];
    for (let d = new Date(start); out.length < WEEKS * 7; d.setDate(d.getDate() + 1)) {
      const key = toDayKey(d);
      out.push({ key, count: progress.activity[key] ?? 0, future: d > today });
    }
    return out;
  }, [progress.activity]);

  const total = days.reduce((s, d) => s + d.count, 0);
  const level = (n: number) =>
    n === 0
      ? 'bg-slate-100 dark:bg-brand-950'
      : n < 3
        ? 'bg-teal-200 dark:bg-teal-900'
        : n < 6
          ? 'bg-teal-400 dark:bg-teal-700'
          : 'bg-teal-600 dark:bg-teal-500';

  return (
    <section className={`${card} p-6`}>
      <h2 className={label}>Actividad · últimas {WEEKS} semanas</h2>
      <div
        className="mt-4 grid grid-flow-col grid-rows-7 gap-1"
        role="img"
        aria-label={`${total} respuestas correctas en las últimas ${WEEKS} semanas`}
      >
        {days.map((d) => (
          <span
            key={d.key}
            title={d.future ? undefined : `${d.key}: ${d.count} respuestas`}
            className={`aspect-square rounded-sm ${d.future ? 'invisible' : level(d.count)}`}
          />
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{total} respuestas correctas en este periodo.</p>
    </section>
  );
}

const tierStyle: Record<BadgeTier, string> = {
  bronce: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  plata: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-100',
  oro: 'bg-amber-100 text-amber-700 dark:bg-amber-900/70 dark:text-amber-300',
};

function Badges({ progress, catalog }: { progress: Progress; catalog: Catalog }) {
  const defs = badgeDefinitions(catalog);
  return (
    <section className={`${card} p-6`} aria-labelledby="insignias">
      <h2 id="insignias" className="text-lg font-semibold text-brand-900 dark:text-white">
        Insignias
      </h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {defs.map((b) => {
          const at = progress.badges[b.id];
          return (
            <li
              key={b.id}
              className={`flex items-start gap-3 rounded-md border p-3 ${
                at
                  ? 'border-slate-200 dark:border-brand-700'
                  : 'border-dashed border-slate-200 opacity-60 dark:border-brand-800'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${at ? tierStyle[b.tier] : 'bg-slate-100 text-slate-400 dark:bg-brand-950'}`}
              >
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
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {b.title}
                  <span className="sr-only">{at ? ' (obtenida)' : ' (bloqueada)'}</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{b.description}</p>
                {at && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Obtenida el {new Date(at).toLocaleDateString('es-MX', { dateStyle: 'medium' })}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
