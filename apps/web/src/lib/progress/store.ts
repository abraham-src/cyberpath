/**
 * Almacén de progreso en localStorage, independiente del framework.
 * Notifica a los suscriptores (islas React) y se sincroniza entre pestañas.
 */
import { emptyProgress, progressSchema, questionKey, STORAGE_KEY, toDayKey, type Progress } from './schema';

type Listener = () => void;

const listeners = new Set<Listener>();
let cache: Progress | null = null;

const hasStorage = () => typeof window !== 'undefined' && 'localStorage' in window;

function read(): Progress {
  if (!hasStorage()) return emptyProgress(new Date(0));
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = progressSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
      // Datos corruptos o de otra versión: se guarda copia de seguridad y se empieza de cero.
      window.localStorage.setItem(`${STORAGE_KEY}:backup:${Date.now()}`, raw);
    }
  } catch {
    /* almacenamiento no disponible o JSON inválido */
  }
  return emptyProgress();
}

function write(next: Progress) {
  cache = next;
  if (hasStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* cuota excedida o modo privado: el progreso sigue en memoria */
    }
  }
  listeners.forEach((l) => l());
}

export function getProgress(): Progress {
  if (!cache) cache = read();
  return cache;
}

/** Instantánea estable para el renderizado en el servidor (sin progreso). */
const serverSnapshot = emptyProgress(new Date(0));
export const getServerProgress = () => serverSnapshot;

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

if (hasStorage()) {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      cache = read();
      listeners.forEach((l) => l());
    }
  });
}

export function update(mutator: (draft: Progress) => Progress): void {
  write(mutator(structuredClone(getProgress())));
}

export interface AnswerInput {
  roomId: string;
  taskId: string;
  questionId: string;
  points: number;
  /** Todas las claves de pregunta de la sala, para detectar cuándo se completa. */
  roomQuestionKeys: string[];
}

export function recordCorrectAnswer(input: AnswerInput, now = new Date()): void {
  const key = questionKey(input.roomId, input.taskId, input.questionId);
  update((p) => {
    if (p.answers[key]) return p;
    p.answers[key] = { at: now.toISOString(), points: input.points };
    const day = toDayKey(now);
    p.activity[day] = (p.activity[day] ?? 0) + 1;
    if (!p.rooms[input.roomId] && input.roomQuestionKeys.every((k) => p.answers[k])) {
      p.rooms[input.roomId] = { completedAt: now.toISOString() };
    }
    return p;
  });
}

export function unlockHint(key: string, index: number): void {
  update((p) => {
    const current = p.hints[key] ?? [];
    if (!current.includes(index)) p.hints[key] = [...current, index].sort((a, b) => a - b);
    return p;
  });
}

/** Registra insignias nuevas con su fecha. Devuelve las que no se tenían. */
export function awardBadges(ids: string[], now = new Date()): string[] {
  const fresh = ids.filter((id) => !getProgress().badges[id]);
  if (fresh.length === 0) return [];
  update((p) => {
    for (const id of fresh) p.badges[id] = now.toISOString();
    return p;
  });
  return fresh;
}

export function replaceProgress(next: Progress): void {
  write(next);
}

export function resetProgress(): void {
  write(emptyProgress());
}
