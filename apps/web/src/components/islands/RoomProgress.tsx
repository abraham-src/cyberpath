import { useProgress } from '../../lib/progress/useProgress';

interface Props {
  roomId: string;
  questionKeys: string[];
  totalPoints: number;
}

/** Barra de progreso de la sala: preguntas respondidas y puntos obtenidos. */
export default function RoomProgress({ roomId, questionKeys, totalPoints }: Props) {
  const progress = useProgress();
  const done = questionKeys.filter((k) => progress.answers[k]).length;
  const points = questionKeys.reduce((sum, k) => sum + (progress.answers[k]?.points ?? 0), 0);
  const pct = questionKeys.length ? Math.round((done / questionKeys.length) * 100) : 0;
  const completed = Boolean(progress.rooms[roomId]);

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-brand-800 dark:bg-brand-900/40">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        <span>Tu progreso</span>
        <span className="font-mono normal-case tracking-normal">{pct}%</span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-brand-950"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Progreso de la sala"
      >
        <div
          className={`h-full rounded-full transition-all ${completed ? 'bg-green-600' : 'bg-accent-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">Preguntas</dt>
          <dd className="font-medium text-slate-800 dark:text-slate-100">
            {done} / {questionKeys.length}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">Puntos</dt>
          <dd className="font-medium text-slate-800 dark:text-slate-100">
            {points} / {totalPoints}
          </dd>
        </div>
      </dl>
      {completed && (
        <p className="mt-3 rounded bg-green-50 px-2 py-1.5 text-center text-xs font-semibold text-green-800 dark:bg-green-950/50 dark:text-green-300">
          Sala completada
        </p>
      )}
    </div>
  );
}
