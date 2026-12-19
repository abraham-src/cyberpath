export interface HintCost {
  cost: number;
}

/** Puntos obtenidos al acertar: los de la pregunta menos el coste de las pistas usadas (mínimo 0). */
export function pointsAwarded(questionPoints: number, hints: HintCost[], unlocked: number[]): number {
  const spent = unlocked.reduce((sum, i) => sum + (hints[i]?.cost ?? 0), 0);
  return Math.max(0, questionPoints - spent);
}
