import { useMemo, useState } from 'react';
import { questionKey } from '../../lib/progress/schema';
import { useProgress } from '../../lib/progress/useProgress';
import { QuestionItem, type QuestionData } from './QuestionPanel';

export interface CtfChallenge {
  taskId: string;
  question: QuestionData;
}

export interface CtfRoom {
  id: string;
  title: string;
  url: string;
  module: string;
  lab: string;
  difficulty: string;
  roomQuestionKeys: string[];
  challenges: CtfChallenge[];
}

interface Props {
  levelCode: string;
  rooms: CtfRoom[];
}

type Filter = 'todos' | 'pendientes' | 'flags';

/** Tablero de retos de un nivel: marcador, filtros y envío de respuestas sin salir de la página. */
export default function CtfBoard({ levelCode, rooms }: Props) {
  const progress = useProgress();
  const [filter, setFilter] = useState<Filter>('todos');

  const totals = useMemo(() => {
    let total = 0;
    let solved = 0;
    let points = 0;
    let maxPoints = 0;
    for (const r of rooms) {
      for (const c of r.challenges) {
        const answer = progress.answers[questionKey(r.id, c.taskId, c.question.id)];
        total += 1;
        maxPoints += c.question.points;
        if (answer) {
          solved += 1;
          points += answer.points;
        }
      }
    }
    return { total, solved, points, maxPoints };
  }, [progress, rooms]);

  const pct = totals.total ? Math.round((100 * totals.solved) / totals.total) : 0;

  return (
    <div>
      <section
        aria-label={`Marcador del CTF ${levelCode}`}
        className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-3 dark:border-brand-800 dark:bg-brand-900/40"
      >
        <Stat label="Retos resueltos" value={`${totals.solved} / ${totals.total}`} />
        <Stat label="Puntos" value={`${totals.points} / ${totals.maxPoints}`} />
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Avance</p>
          <div
            className="mt-2 h-2.5 w-full rounded-full bg-slate-200 dark:bg-brand-800"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-2.5 rounded-full bg-accent-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 font-mono text-sm text-slate-700 dark:text-slate-200">{pct} %</p>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrar retos">
        {(
          [
            ['todos', 'Todos'],
            ['pendientes', 'Pendientes'],
            ['flags', 'Solo flags'],
          ] as [Filter, string][]
        ).map(([f, label]) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium transition ${
              filter === f
                ? 'border-brand-700 bg-brand-700 text-white dark:border-brand-500 dark:bg-brand-600'
                : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-brand-700 dark:text-slate-200 dark:hover:bg-brand-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-8">
        {rooms.map((r) => {
          const visible = r.challenges.filter((c) => {
            if (filter === 'flags') return c.question.kind === 'flag';
            if (filter === 'pendientes') return !progress.answers[questionKey(r.id, c.taskId, c.question.id)];
            return true;
          });
          if (visible.length === 0) return null;
          return (
            <section key={r.id} aria-labelledby={`ctf-${r.id}`} className="space-y-3">
              <header className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {r.module} · {r.difficulty} · laboratorio {r.lab}
                  </p>
                  <h2 id={`ctf-${r.id}`} className="text-lg font-semibold text-brand-900 dark:text-white">
                    {r.title}
                  </h2>
                </div>
                <a href={r.url} className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-300">
                  Abrir la sala y su laboratorio →
                </a>
              </header>
              {visible.map((c, i) => (
                <QuestionItem
                  key={`${c.taskId}/${c.question.id}`}
                  index={i}
                  roomId={r.id}
                  taskId={c.taskId}
                  question={c.question}
                  roomQuestionKeys={r.roomQuestionKeys}
                />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-brand-900 dark:text-white">{value}</p>
    </div>
  );
}
