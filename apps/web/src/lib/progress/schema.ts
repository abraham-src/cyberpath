import { z } from 'zod';

/**
 * Progreso del alumno guardado en localStorage.
 * Lleva versión para poder migrar el formato en el futuro sin perder datos.
 */
export const PROGRESS_VERSION = 1;
export const STORAGE_KEY = 'cyberpath:progress';

const isoDate = z.string().min(1);
const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const progressSchema = z.object({
  version: z.literal(PROGRESS_VERSION),
  createdAt: isoDate,
  /** Clave: `${salaId}::${tareaId}/${preguntaId}` */
  answers: z.record(z.string(), z.object({ at: isoDate, points: z.number().int().min(0) })),
  /** Índices de pistas desbloqueadas por pregunta. */
  hints: z.record(z.string(), z.array(z.number().int().min(0))),
  /** Salas completadas: salaId → fecha. */
  rooms: z.record(z.string(), z.object({ completedAt: isoDate })),
  /** Actividad diaria (respuestas correctas por día, en hora local). */
  activity: z.record(dayKey, z.number().int().min(0)),
  /** Insignias obtenidas: id → fecha. */
  badges: z.record(z.string(), isoDate),
});

export type Progress = z.infer<typeof progressSchema>;

export function emptyProgress(now = new Date()): Progress {
  return {
    version: PROGRESS_VERSION,
    createdAt: now.toISOString(),
    answers: {},
    hints: {},
    rooms: {},
    activity: {},
    badges: {},
  };
}

export function questionKey(roomId: string, taskId: string, questionId: string): string {
  return `${roomId}::${taskId}/${questionId}`;
}

/** Fecha local en formato AAAA-MM-DD. */
export function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
