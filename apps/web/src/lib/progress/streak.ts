/**
 * Racha diaria calculada a partir de los días con actividad.
 * Se deriva de los datos (no se guarda), así que importar o fusionar progreso
 * nunca deja una racha incoherente.
 */

const DAY_MS = 86_400_000;

function dayIndex(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y!, m! - 1, d!) / DAY_MS);
}

export interface Streak {
  /** Días consecutivos hasta hoy (o hasta ayer, si hoy aún no hay actividad). */
  current: number;
  /** Racha más larga registrada. */
  best: number;
  /** Indica si ya hubo actividad hoy. */
  activeToday: boolean;
}

export function computeStreak(activeDays: Iterable<string>, today: string): Streak {
  const days = [...new Set(activeDays)].map(dayIndex).sort((a, b) => a - b);
  if (days.length === 0) return { current: 0, best: 0, activeToday: false };

  let best = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    run = days[i] === days[i - 1]! + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }

  const t = dayIndex(today);
  const last = days[days.length - 1]!;
  const activeToday = last === t;
  // `run` es la racha que termina en el último día activo.
  const current = last === t || last === t - 1 ? run : 0;

  return { current, best, activeToday };
}
