import { progressSchema, type Progress } from './schema';

export const EXPORT_FORMAT = 'cyberpath-progress';

export interface ProgressExport {
  format: typeof EXPORT_FORMAT;
  exportedAt: string;
  progress: Progress;
}

export function serializeProgress(progress: Progress, now = new Date()): string {
  const payload: ProgressExport = { format: EXPORT_FORMAT, exportedAt: now.toISOString(), progress };
  return JSON.stringify(payload, null, 2);
}

export type ParseResult = { ok: true; progress: Progress } | { ok: false; error: string };

/** Valida un JSON exportado. Nunca confía en el archivo: todo pasa por el esquema. */
export function parseProgressExport(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' };
  }
  if (typeof raw !== 'object' || raw === null || (raw as { format?: unknown }).format !== EXPORT_FORMAT) {
    return { ok: false, error: 'El archivo no es una exportación de progreso de CyberPath.' };
  }
  const result = progressSchema.safeParse((raw as { progress?: unknown }).progress);
  if (!result.success) {
    return { ok: false, error: 'El archivo tiene un formato de progreso no compatible o está dañado.' };
  }
  return { ok: true, progress: result.data };
}

const earliest = (a: string, b: string) => (a <= b ? a : b);

/** Fusiona dos progresos conservando lo mejor de cada uno. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const answers = { ...a.answers };
  for (const [k, v] of Object.entries(b.answers)) {
    const prev = answers[k];
    answers[k] = prev ? { at: earliest(prev.at, v.at), points: Math.max(prev.points, v.points) } : v;
  }

  const hints = { ...a.hints };
  for (const [k, v] of Object.entries(b.hints)) {
    hints[k] = [...new Set([...(hints[k] ?? []), ...v])].sort((x, y) => x - y);
  }

  const rooms = { ...a.rooms };
  for (const [k, v] of Object.entries(b.rooms)) {
    const prev = rooms[k];
    rooms[k] = prev ? { completedAt: earliest(prev.completedAt, v.completedAt) } : v;
  }

  const activity = { ...a.activity };
  for (const [k, v] of Object.entries(b.activity)) activity[k] = Math.max(activity[k] ?? 0, v);

  const badges = { ...a.badges };
  for (const [k, v] of Object.entries(b.badges)) badges[k] = badges[k] ? earliest(badges[k], v) : v;

  return {
    version: a.version,
    createdAt: earliest(a.createdAt, b.createdAt),
    answers,
    hints,
    rooms,
    activity,
    badges,
  };
}
