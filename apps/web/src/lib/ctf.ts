import type { CtfRoom } from '../components/islands/CtfBoard';
import { difficultyLabel, getModules, getRooms, roomQuestionKeys, urls, type Level } from './content';

/**
 * Modo CTF: reúne, por nivel, las preguntas de las salas con laboratorio práctico.
 * Son los retos que se resuelven con evidencias, no con teoría.
 */
export async function getCtfRooms(level: Level): Promise<CtfRoom[]> {
  const modules = (await getModules()).filter((m) => m.data.level.id === level.id);
  const byId = new Map(modules.map((m) => [m.id, m]));
  return (await getRooms())
    .filter((r) => byId.has(r.data.module.id) && r.data.lab && r.data.lab.kind !== 'maquina-real')
    .sort(
      (a, b) =>
        byId.get(a.data.module.id)!.data.number - byId.get(b.data.module.id)!.data.number ||
        a.data.order - b.data.order,
    )
    .map((r) => ({
      id: r.id,
      title: r.data.title,
      url: urls.room(r.id),
      module: byId.get(r.data.module.id)!.data.title,
      lab: r.data.lab!.id,
      difficulty: difficultyLabel[r.data.difficulty],
      roomQuestionKeys: roomQuestionKeys(r),
      challenges: r.data.tasks.flatMap((t) => t.questions.map((question) => ({ taskId: t.id, question }))),
    }))
    .filter((r) => r.challenges.length > 0);
}
