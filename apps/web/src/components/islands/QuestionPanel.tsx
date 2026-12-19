import { useId, useState } from 'react';
import { verifyAnswer } from '../../lib/crypto';
import { questionKey } from '../../lib/progress/schema';
import { pointsAwarded } from '../../lib/progress/scoring';
import { recordCorrectAnswer, unlockHint } from '../../lib/progress/store';
import { useProgress } from '../../lib/progress/useProgress';

export interface QuestionData {
  id: string;
  prompt: string;
  answerHash: string;
  format?: string;
  caseSensitive: boolean;
  points: number;
  kind: 'pregunta' | 'flag';
  hints: { text: string; cost: number }[];
  explanation?: string;
}

interface Props {
  roomId: string;
  taskId: string;
  questions: QuestionData[];
  roomQuestionKeys: string[];
}

export default function QuestionPanel({ roomId, taskId, questions, roomQuestionKeys }: Props) {
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Preguntas</p>
      {questions.map((q, i) => (
        <QuestionItem
          key={q.id}
          index={i}
          roomId={roomId}
          taskId={taskId}
          question={q}
          roomQuestionKeys={roomQuestionKeys}
        />
      ))}
    </div>
  );
}

type Status = 'idle' | 'checking' | 'wrong';

interface ItemProps {
  index: number;
  roomId: string;
  taskId: string;
  question: QuestionData;
  roomQuestionKeys: string[];
}

function QuestionItem({ index, roomId, taskId, question: q, roomQuestionKeys }: ItemProps) {
  const progress = useProgress();
  const key = questionKey(roomId, `${taskId}`, q.id);
  // La sal del hash usa "tarea/pregunta" (igual que `npm run hash`).
  const saltQuestionId = `${taskId}/${q.id}`;
  const answered = progress.answers[key];
  const unlocked = progress.hints[key] ?? [];

  const [value, setValue] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [attempts, setAttempts] = useState(0);
  const inputId = useId();
  const feedbackId = useId();

  const isFlag = q.kind === 'flag';
  const potential = pointsAwarded(q.points, q.hints, unlocked);

  async function submit() {
    if (!value.trim() || status === 'checking') return;
    setStatus('checking');
    const ok = await verifyAnswer(roomId, saltQuestionId, value, q.answerHash, { caseSensitive: q.caseSensitive });
    if (ok) {
      recordCorrectAnswer({ roomId, taskId, questionId: q.id, points: potential, roomQuestionKeys });
      setStatus('idle');
    } else {
      setAttempts((n) => n + 1);
      setStatus('wrong');
    }
  }

  return (
    <div
      className={`rounded-md border p-4 transition-colors ${
        answered
          ? 'border-green-300 bg-green-50/60 dark:border-green-900 dark:bg-green-950/30'
          : 'border-slate-200 dark:border-brand-800'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <label htmlFor={inputId} className="text-sm font-medium text-slate-800 dark:text-slate-100">
          <span className="mr-1 font-mono text-slate-400">{index + 1}.</span>
          {isFlag && (
            <span className="mr-2 rounded bg-brand-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
              Flag
            </span>
          )}
          {q.prompt}
        </label>
        <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
          {answered ? `+${answered.points}` : potential} pts
        </span>
      </div>

      {answered ? (
        <div className="mt-3" role="status">
          <p className="flex items-center gap-2 text-sm font-medium text-green-800 dark:text-green-300">
            <CheckIcon />
            Respuesta correcta
          </p>
          {q.explanation && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{q.explanation}</p>}
        </div>
      ) : (
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          noValidate
        >
          <input
            id={inputId}
            type="text"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (status === 'wrong') setStatus('idle');
            }}
            placeholder={q.format ? `Formato: ${q.format}` : 'Tu respuesta'}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={status === 'wrong'}
            aria-describedby={feedbackId}
            className={`w-full rounded-md border bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent-500 dark:bg-brand-950 dark:text-slate-100 ${
              status === 'wrong' ? 'border-red-400 dark:border-red-700' : 'border-slate-300 dark:border-brand-700'
            }`}
          />
          <button
            type="submit"
            disabled={!value.trim() || status === 'checking'}
            className="shrink-0 rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-brand-600 dark:hover:bg-brand-500"
          >
            {status === 'checking' ? 'Comprobando…' : 'Enviar'}
          </button>
        </form>
      )}

      <p id={feedbackId} aria-live="polite" className="mt-2 text-sm text-red-700 dark:text-red-400">
        {!answered && status === 'wrong'
          ? `Respuesta incorrecta${attempts > 1 ? ` (${attempts} intentos)` : ''}. Revisa el formato e inténtalo de nuevo.`
          : ''}
      </p>

      {q.hints.length > 0 && (
        <div className="mt-2 space-y-2">
          {q.hints.map((hint, i) => {
            const open = unlocked.includes(i);
            return open ? (
              <p
                key={i}
                className="rounded border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
              >
                <span className="font-semibold">Pista {i + 1}:</span> {hint.text}
              </p>
            ) : (
              <button
                key={i}
                type="button"
                disabled={Boolean(answered)}
                onClick={() => unlockHint(key, i)}
                className="text-sm font-medium text-amber-700 underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-amber-400"
              >
                Ver pista {i + 1}
                {hint.cost > 0 ? ` (−${hint.cost} pts)` : ' (gratis)'}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M5 12l5 5 9-11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
