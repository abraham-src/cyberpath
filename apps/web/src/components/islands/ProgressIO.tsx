import { useRef, useState } from 'react';
import { mergeProgress, parseProgressExport, serializeProgress } from '../../lib/progress/io';
import type { Progress } from '../../lib/progress/schema';
import { getProgress, replaceProgress, resetProgress } from '../../lib/progress/store';

type Message = { kind: 'ok' | 'error'; text: string } | null;

const button =
  'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50';
const primary = `${button} bg-brand-700 text-white hover:bg-brand-800 dark:bg-brand-600 dark:hover:bg-brand-500`;
const secondary = `${button} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-brand-700 dark:bg-brand-900 dark:text-slate-200 dark:hover:bg-brand-800`;
const danger = `${button} border border-red-300 bg-white text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-transparent dark:text-red-400 dark:hover:bg-red-950/40`;

/** Exportar, importar (fusionar o reemplazar) y reiniciar el progreso guardado en el navegador. */
export default function ProgressIO() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Progress | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  function exportJson() {
    const blob = new Blob([serializeProgress(getProgress())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyberpath-progreso-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ kind: 'ok', text: 'Progreso exportado. Guarda el archivo en un lugar seguro.' });
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ kind: 'error', text: 'El archivo es demasiado grande (máximo 5 MB).' });
      return;
    }
    const result = parseProgressExport(await file.text());
    if (!result.ok) {
      setPending(null);
      setMessage({ kind: 'error', text: result.error });
      return;
    }
    setPending(result.progress);
    setMessage(null);
  }

  function applyImport(mode: 'merge' | 'replace') {
    if (!pending) return;
    replaceProgress(mode === 'merge' ? mergeProgress(getProgress(), pending) : pending);
    setPending(null);
    setMessage({
      kind: 'ok',
      text: mode === 'merge' ? 'Progreso fusionado correctamente.' : 'Progreso reemplazado correctamente.',
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={exportJson}>
          Exportar progreso
        </button>
        <button type="button" className={secondary} onClick={() => fileRef.current?.click()}>
          Importar progreso
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={onFile}
          aria-label="Archivo de progreso"
        />
        {confirmReset ? (
          <span className="inline-flex items-center gap-2">
            <button
              type="button"
              className={danger}
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
                setMessage({ kind: 'ok', text: 'Progreso reiniciado.' });
              }}
            >
              Sí, borrar todo
            </button>
            <button type="button" className={secondary} onClick={() => setConfirmReset(false)}>
              Cancelar
            </button>
          </span>
        ) : (
          <button type="button" className={danger} onClick={() => setConfirmReset(true)}>
            Reiniciar progreso
          </button>
        )}
      </div>

      {confirmReset && (
        <p className="text-sm text-red-700 dark:text-red-400">
          Se borrarán todas tus respuestas, pistas e insignias de este navegador. Exporta antes si quieres conservarlas.
        </p>
      )}

      {pending && (
        <div className="rounded-md border border-brand-200 bg-brand-50 p-4 text-sm dark:border-brand-700 dark:bg-brand-900/60">
          <p className="font-medium text-brand-900 dark:text-white">
            Archivo válido: {Object.keys(pending.answers).length} respuestas y {Object.keys(pending.rooms).length} salas
            completadas.
          </p>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            <strong>Fusionar</strong> conserva lo mejor de ambos. <strong>Reemplazar</strong> sustituye tu progreso
            actual.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={() => applyImport('merge')}>
              Fusionar
            </button>
            <button type="button" className={secondary} onClick={() => applyImport('replace')}>
              Reemplazar
            </button>
            <button type="button" className={secondary} onClick={() => setPending(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <p
        aria-live="polite"
        className={`text-sm ${message?.kind === 'error' ? 'text-red-700 dark:text-red-400' : 'text-green-800 dark:text-green-300'}`}
      >
        {message?.text ?? ''}
      </p>
    </div>
  );
}
