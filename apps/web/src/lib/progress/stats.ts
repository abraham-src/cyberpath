import type { Catalog, CatalogRoom } from '../catalog';
import type { Progress } from './schema';
import { computeStreak, type Streak } from './streak';

export interface Bucket {
  id: string;
  roomsDone: number;
  roomsTotal: number;
  questionsDone: number;
  questionsTotal: number;
}

export interface Stats {
  points: number;
  questionsDone: number;
  questionsTotal: number;
  roomsDone: number;
  roomsTotal: number;
  flags: number;
  streak: Streak;
  byLevel: Record<string, Bucket>;
  byModule: Record<string, Bucket>;
  /** Sala sugerida para continuar (la primera no completada en orden, o la última trabajada). */
  nextRoom: CatalogRoom | null;
  /** Salas completadas sin usar ninguna pista. */
  roomsWithoutHints: number;
}

function bucket(id: string): Bucket {
  return { id, roomsDone: 0, roomsTotal: 0, questionsDone: 0, questionsTotal: 0 };
}

export function computeStats(progress: Progress, catalog: Catalog, today: string): Stats {
  const byLevel: Record<string, Bucket> = Object.fromEntries(catalog.levels.map((l) => [l.id, bucket(l.id)]));
  const byModule: Record<string, Bucket> = Object.fromEntries(catalog.modules.map((m) => [m.id, bucket(m.id)]));

  let questionsDone = 0;
  let questionsTotal = 0;
  let roomsDone = 0;
  let flags = 0;
  let roomsWithoutHints = 0;
  let nextRoom: CatalogRoom | null = null;
  let inProgress: { room: CatalogRoom; at: string } | null = null;

  for (const room of catalog.rooms) {
    const done = room.questionKeys.filter((k) => progress.answers[k]).length;
    const complete = Boolean(progress.rooms[room.id]);
    const targets = [byLevel[room.level], byModule[room.module]].filter(Boolean) as Bucket[];
    for (const b of targets) {
      b.roomsTotal++;
      b.questionsTotal += room.questionKeys.length;
      b.questionsDone += done;
      if (complete) b.roomsDone++;
    }
    questionsDone += done;
    questionsTotal += room.questionKeys.length;
    flags += room.flagKeys.filter((k) => progress.answers[k]).length;

    if (complete) {
      roomsDone++;
      if (room.questionKeys.every((k) => !progress.hints[k]?.length)) roomsWithoutHints++;
    } else {
      nextRoom ??= room;
      if (done > 0) {
        const last = room.questionKeys
          .map((k) => progress.answers[k]?.at)
          .filter((x): x is string => Boolean(x))
          .sort()
          .at(-1)!;
        if (!inProgress || last > inProgress.at) inProgress = { room, at: last };
      }
    }
  }

  const points = Object.values(progress.answers).reduce((s, a) => s + a.points, 0);

  return {
    points,
    questionsDone,
    questionsTotal,
    roomsDone,
    roomsTotal: catalog.rooms.length,
    flags,
    streak: computeStreak(Object.keys(progress.activity), today),
    byLevel,
    byModule,
    nextRoom: inProgress?.room ?? nextRoom,
    roomsWithoutHints,
  };
}
