import { useEffect, useMemo, useState } from 'react';
import { loadCatalog, type Catalog } from '../../lib/catalog';
import { toDayKey } from '../../lib/progress/schema';
import { computeStats } from '../../lib/progress/stats';
import { useProgress } from '../../lib/progress/useProgress';

const NAME_KEY = 'cyberpath:cert-name';

export default function Certificate() {
  const progress = useProgress();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [nombre, setNombre] = useState('');

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch(() => setCatalog(null));
    try {
      setNombre(localStorage.getItem(NAME_KEY) ?? '');
    } catch {
      /* almacenamiento no disponible */
    }
  }, []);

  const stats = useMemo(
    () => (catalog ? computeStats(progress, catalog, toDayKey(new Date())) : null),
    [progress, catalog],
  );

  const guardarNombre = (v: string) => {
    setNombre(v);
    try {
      localStorage.setItem(NAME_KEY, v);
    } catch {
      /* almacenamiento no disponible */
    }
  };

  if (!stats) {
    return <p className="text-sm text-slate-500">Cargando tu progreso…</p>;
  }

  const completo = stats.roomsTotal > 0 && stats.roomsDone >= stats.roomsTotal;
  const faltan = Math.max(0, stats.roomsTotal - stats.roomsDone);
  const pct = stats.roomsTotal ? Math.round((stats.roomsDone / stats.roomsTotal) * 100) : 0;
  const fecha = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  const nombreMostrado = nombre.trim() || 'Nombre del alumno';

  return (
    <div className="space-y-6">
      {/* Controles: no se imprimen */}
      <div className="cert-no-print rounded-lg border border-slate-200 bg-white p-5 dark:border-brand-800 dark:bg-brand-900/40">
        <label htmlFor="cert-nombre" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          Tu nombre completo (aparecerá en el certificado)
        </label>
        <input
          id="cert-nombre"
          type="text"
          value={nombre}
          onChange={(e) => guardarNombre(e.target.value)}
          placeholder="Ej.: Ana García Pérez"
          className="mt-2 w-full max-w-md rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent-500 dark:border-brand-700 dark:bg-brand-900 dark:focus:bg-brand-950"
        />

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700 dark:text-slate-200">Progreso del programa</span>
            <span className="text-slate-500 dark:text-slate-400">
              {stats.roomsDone} / {stats.roomsTotal} salas ({pct}%)
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-brand-800">
            <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          {completo ? (
            <p className="mt-3 text-sm font-medium text-accent-700 dark:text-accent-300">
              ¡Programa completado! Ya puedes imprimir tu certificado.
            </p>
          ) : (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              Te {faltan === 1 ? 'falta' : 'faltan'} {faltan} {faltan === 1 ? 'sala' : 'salas'} para completar el
              programa y desbloquear el certificado oficial. Abajo ves una vista previa.
            </p>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!completo}
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Imprimir o guardar como PDF
          </button>
        </div>
      </div>

      {/* El certificado: lo único que se imprime */}
      <div className="cert-print">
        <div
          className={`relative mx-auto max-w-3xl overflow-hidden rounded-xl border-4 border-brand-800 bg-white px-8 py-12 text-center shadow-sm ${
            completo ? '' : 'opacity-80'
          }`}
        >
          {!completo && (
            <span className="cert-no-print pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 text-6xl font-black uppercase tracking-widest text-slate-200 select-none">
              Borrador
            </span>
          )}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.04] [background-image:radial-gradient(circle,#142c4f_1px,transparent_1px)] [background-size:18px_18px]"
            aria-hidden="true"
          />
          <div className="relative">
            <svg viewBox="0 0 32 32" className="mx-auto h-14 w-14" aria-hidden="true">
              <rect width="32" height="32" rx="6" fill="#142c4f" />
              <path
                d="M16 6l8 3v6c0 5-3.4 9.2-8 11-4.6-1.8-8-6-8-11V9z"
                fill="none"
                stroke="#0e9f8f"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M12.5 16l2.5 2.5 4.5-5"
                fill="none"
                stroke="#142c4f"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.3em] text-accent-600">CyberPath Academy</p>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-brand-900">Certificado de finalización</h2>
            <p className="mt-6 text-sm text-slate-500">Se otorga a</p>
            <p className="mt-1 text-3xl font-semibold text-brand-900">{nombreMostrado}</p>
            <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-slate-600">
              por completar el programa de formación en ciberseguridad y hacking ético, que abarca los fundamentos, la
              seguridad ofensiva y defensiva, la inteligencia de amenazas, la seguridad de la IA y la práctica en
              laboratorios reales.
            </p>
            <div className="mt-8 flex items-center justify-center gap-8 text-sm">
              <div>
                <p className="text-xl font-semibold text-brand-900">{stats.roomsDone}</p>
                <p className="text-xs uppercase tracking-wider text-slate-500">Salas</p>
              </div>
              <div>
                <p className="text-xl font-semibold text-brand-900">{stats.points.toLocaleString('es-MX')}</p>
                <p className="text-xs uppercase tracking-wider text-slate-500">Puntos</p>
              </div>
              <div>
                <p className="text-xl font-semibold text-brand-900">{stats.flags}</p>
                <p className="text-xs uppercase tracking-wider text-slate-500">Flags</p>
              </div>
            </div>
            <p className="mt-8 text-xs text-slate-500">Expedido el {fecha}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
