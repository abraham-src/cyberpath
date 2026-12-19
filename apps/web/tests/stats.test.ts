import { describe, expect, it } from 'vitest';
import type { Catalog } from '../src/lib/catalog';
import { earnedBadgeIds } from '../src/lib/progress/badges';
import { emptyProgress } from '../src/lib/progress/schema';
import { computeStats } from '../src/lib/progress/stats';

const catalog: Catalog = {
  levels: [
    { id: 'n0', code: 'N0', title: 'Fundamentos' },
    { id: 'n1', code: 'N1', title: 'Programación' },
  ],
  modules: [
    { id: 'm1', code: 'CP-AAA', title: 'M1', level: 'n0' },
    { id: 'm2', code: 'CP-BBB', title: 'M2', level: 'n1' },
  ],
  rooms: [
    {
      id: 'r1',
      code: 'CP-AAA-101',
      title: 'R1',
      module: 'm1',
      level: 'n0',
      points: 20,
      questionKeys: ['r1::t1/q1', 'r1::t1/q2'],
      flagKeys: [],
    },
    {
      id: 'r2',
      code: 'CP-AAA-102',
      title: 'R2',
      module: 'm1',
      level: 'n0',
      points: 50,
      questionKeys: ['r2::t1/q1'],
      flagKeys: ['r2::t1/q1'],
    },
    {
      id: 'r3',
      code: 'CP-BBB-101',
      title: 'R3',
      module: 'm2',
      level: 'n1',
      points: 10,
      questionKeys: ['r3::t1/q1'],
      flagKeys: [],
    },
  ],
};

const at = '2026-12-19T10:00:00.000Z';

describe('computeStats', () => {
  it('con progreso vacío sugiere la primera sala', () => {
    const s = computeStats(emptyProgress(), catalog, '2026-12-19');
    expect(s.points).toBe(0);
    expect(s.roomsTotal).toBe(3);
    expect(s.nextRoom?.id).toBe('r1');
    expect(earnedBadgeIds(s, catalog)).toEqual([]);
  });

  it('agrega puntos, salas, flags y progreso por nivel', () => {
    const p = emptyProgress();
    p.answers['r1::t1/q1'] = { at, points: 10 };
    p.answers['r1::t1/q2'] = { at, points: 10 };
    p.rooms['r1'] = { completedAt: at };
    p.answers['r2::t1/q1'] = { at, points: 50 };
    p.rooms['r2'] = { completedAt: at };
    p.activity['2026-12-19'] = 3;

    const s = computeStats(p, catalog, '2026-12-19');
    expect(s.points).toBe(70);
    expect(s.roomsDone).toBe(2);
    expect(s.flags).toBe(1);
    expect(s.byLevel['n0']).toMatchObject({ roomsDone: 2, roomsTotal: 2 });
    expect(s.nextRoom?.id).toBe('r3');

    const badges = earnedBadgeIds(s, catalog);
    expect(badges).toEqual(
      expect.arrayContaining(['primer-paso', 'primera-sala', 'sin-ayuda', 'cazador-de-flags', 'nivel-n0']),
    );
    expect(badges).not.toContain('nivel-n1');
  });

  it('una sala con pistas usadas no cuenta para "sin ayuda"', () => {
    const p = emptyProgress();
    p.answers['r3::t1/q1'] = { at, points: 8 };
    p.hints['r3::t1/q1'] = [0];
    p.rooms['r3'] = { completedAt: at };
    const s = computeStats(p, catalog, '2026-12-19');
    expect(s.roomsWithoutHints).toBe(0);
    expect(earnedBadgeIds(s, catalog)).not.toContain('sin-ayuda');
  });

  it('prioriza continuar una sala empezada', () => {
    const p = emptyProgress();
    p.answers['r1::t1/q1'] = { at, points: 10 };
    expect(computeStats(p, catalog, '2026-12-19').nextRoom?.id).toBe('r1');
  });
});
