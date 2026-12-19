import type { APIRoute } from 'astro';
import type { Catalog } from '../lib/catalog';
import { getLevels, getModules, getRooms, roomPoints, roomQuestionKeys } from '../lib/content';
import { questionKey } from '../lib/progress/schema';

export const GET: APIRoute = async () => {
  const [levels, modules, rooms] = await Promise.all([getLevels(), getModules(), getRooms()]);
  const moduleOrder = new Map(modules.map((m) => [m.id, m.data.number]));
  const moduleLevel = new Map(modules.map((m) => [m.id, m.data.level.id]));

  const sortedRooms = [...rooms].sort(
    (a, b) =>
      (moduleOrder.get(a.data.module.id) ?? 0) - (moduleOrder.get(b.data.module.id) ?? 0) ||
      a.data.order - b.data.order,
  );

  const catalog: Catalog = {
    levels: levels.map((l) => ({ id: l.id, code: l.data.code, title: l.data.title })),
    modules: modules.map((m) => ({ id: m.id, code: m.data.code, title: m.data.title, level: m.data.level.id })),
    rooms: sortedRooms.map((r) => ({
      id: r.id,
      code: r.data.code,
      title: r.data.title,
      module: r.data.module.id,
      level: moduleLevel.get(r.data.module.id) ?? '',
      points: roomPoints(r),
      questionKeys: roomQuestionKeys(r),
      flagKeys: r.data.tasks.flatMap((t) =>
        t.questions.filter((q) => q.kind === 'flag').map((q) => questionKey(r.id, t.id, q.id)),
      ),
    })),
  };

  return new Response(JSON.stringify(catalog), { headers: { 'Content-Type': 'application/json' } });
};
