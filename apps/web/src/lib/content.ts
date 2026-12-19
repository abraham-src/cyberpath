import { getCollection, type CollectionEntry } from 'astro:content';
import { questionKey } from './progress/schema';

export type Level = CollectionEntry<'levels'>;
export type Module = CollectionEntry<'modules'>;
export type Room = CollectionEntry<'rooms'>;

export const urls = {
  home: () => '/',
  program: () => '/programa',
  panel: () => '/panel',
  level: (id: string) => `/programa/${id}`,
  module: (id: string) => `/modulos/${id}`,
  room: (id: string) => `/salas/${id}`,
};

const byOrder = <T extends { data: { order: number } }>(a: T, b: T) => a.data.order - b.data.order;

export async function getLevels(): Promise<Level[]> {
  return (await getCollection('levels')).sort(byOrder);
}

export async function getModules(): Promise<Module[]> {
  return (await getCollection('modules')).sort((a, b) => a.data.number - b.data.number);
}

/** Salas publicadas (excluye borradores en producción). */
export async function getRooms(): Promise<Room[]> {
  return (await getCollection('rooms', ({ data }) => import.meta.env.DEV || !data.draft)).sort(byOrder);
}

export async function getModulesByLevel(levelId: string): Promise<Module[]> {
  return (await getModules()).filter((m) => m.data.level.id === levelId);
}

export async function getRoomsByModule(moduleId: string): Promise<Room[]> {
  return (await getRooms()).filter((r) => r.data.module.id === moduleId);
}

/** Claves de progreso de todas las preguntas de una sala (`salaId::tarea/pregunta`). */
export function roomQuestionKeys(room: Room): string[] {
  return room.data.tasks.flatMap((t) => t.questions.map((q) => questionKey(room.id, t.id, q.id)));
}

export function roomQuestionCount(room: Room): number {
  return room.data.tasks.reduce((n, t) => n + t.questions.length, 0);
}

export function roomPoints(room: Room): number {
  return room.data.tasks.reduce((n, t) => n + t.questions.reduce((m, q) => m + q.points, 0), 0);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const difficultyLabel: Record<Room['data']['difficulty'], string> = {
  fundamental: 'Fundamental',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
  experto: 'Experto',
};

export const statusLabel: Record<Module['data']['status'], string> = {
  disponible: 'Disponible',
  'en-desarrollo': 'En desarrollo',
  planificado: 'Planificado',
};
