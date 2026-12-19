import type { Catalog } from '../catalog';
import type { Stats } from './stats';

export type BadgeTier = 'bronce' | 'plata' | 'oro';

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  tier: BadgeTier;
  /** Devuelve true si la insignia se ha ganado. */
  earned: (s: Stats) => boolean;
}

const fixed: BadgeDefinition[] = [
  {
    id: 'primer-paso',
    title: 'Primer paso',
    description: 'Responde correctamente tu primera pregunta.',
    tier: 'bronce',
    earned: (s) => s.questionsDone >= 1,
  },
  {
    id: 'primera-sala',
    title: 'Sala superada',
    description: 'Completa tu primera sala.',
    tier: 'bronce',
    earned: (s) => s.roomsDone >= 1,
  },
  {
    id: 'sin-ayuda',
    title: 'Sin ayuda',
    description: 'Completa una sala sin desbloquear ninguna pista.',
    tier: 'plata',
    earned: (s) => s.roomsWithoutHints >= 1,
  },
  {
    id: 'cazador-de-flags',
    title: 'Cazador de flags',
    description: 'Captura tu primera flag.',
    tier: 'plata',
    earned: (s) => s.flags >= 1,
  },
  {
    id: 'diez-salas',
    title: 'Constancia',
    description: 'Completa 10 salas.',
    tier: 'plata',
    earned: (s) => s.roomsDone >= 10,
  },
  {
    id: 'racha-3',
    title: 'Racha de 3 días',
    description: 'Practica tres días seguidos.',
    tier: 'bronce',
    earned: (s) => s.streak.best >= 3,
  },
  {
    id: 'racha-7',
    title: 'Racha semanal',
    description: 'Practica siete días seguidos.',
    tier: 'plata',
    earned: (s) => s.streak.best >= 7,
  },
  {
    id: 'racha-30',
    title: 'Disciplina',
    description: 'Practica treinta días seguidos.',
    tier: 'oro',
    earned: (s) => s.streak.best >= 30,
  },
  {
    id: 'puntos-100',
    title: '100 puntos',
    description: 'Acumula 100 puntos.',
    tier: 'bronce',
    earned: (s) => s.points >= 100,
  },
  {
    id: 'puntos-1000',
    title: '1.000 puntos',
    description: 'Acumula 1.000 puntos.',
    tier: 'plata',
    earned: (s) => s.points >= 1000,
  },
  {
    id: 'puntos-5000',
    title: '5.000 puntos',
    description: 'Acumula 5.000 puntos.',
    tier: 'oro',
    earned: (s) => s.points >= 5000,
  },
];

/** Insignias fijas más una por nivel completado (solo niveles con salas publicadas). */
export function badgeDefinitions(catalog: Catalog): BadgeDefinition[] {
  const levelBadges: BadgeDefinition[] = catalog.levels.map((l) => ({
    id: `nivel-${l.id}`,
    title: `Nivel ${l.code} completado`,
    description: `Completa todas las salas publicadas de «${l.title}».`,
    tier: 'oro',
    earned: (s) => {
      const b = s.byLevel[l.id];
      return Boolean(b && b.roomsTotal > 0 && b.roomsDone === b.roomsTotal);
    },
  }));
  return [...fixed, ...levelBadges];
}

export function earnedBadgeIds(stats: Stats, catalog: Catalog): string[] {
  return badgeDefinitions(catalog)
    .filter((b) => b.earned(stats))
    .map((b) => b.id);
}
