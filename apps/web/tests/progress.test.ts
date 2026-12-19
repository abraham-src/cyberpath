import { describe, expect, it } from 'vitest';
import { mergeProgress, parseProgressExport, serializeProgress } from '../src/lib/progress/io';
import { emptyProgress, questionKey, toDayKey } from '../src/lib/progress/schema';
import { pointsAwarded } from '../src/lib/progress/scoring';
import { computeStreak } from '../src/lib/progress/streak';

describe('computeStreak', () => {
  it('sin actividad la racha es 0', () => {
    expect(computeStreak([], '2026-12-19')).toEqual({ current: 0, best: 0, activeToday: false });
  });

  it('cuenta días consecutivos hasta hoy', () => {
    const s = computeStreak(['2026-12-17', '2026-12-18', '2026-12-19'], '2026-12-19');
    expect(s).toEqual({ current: 3, best: 3, activeToday: true });
  });

  it('mantiene la racha si la última actividad fue ayer', () => {
    expect(computeStreak(['2026-12-17', '2026-12-18'], '2026-12-19').current).toBe(2);
  });

  it('se rompe si pasaron dos días sin actividad, pero conserva la mejor', () => {
    const s = computeStreak(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10'], '2026-12-19');
    expect(s).toEqual({ current: 0, best: 3, activeToday: false });
  });

  it('cruza cambios de mes y año', () => {
    expect(computeStreak(['2026-12-31', '2027-01-01'], '2027-01-01').current).toBe(2);
  });
});

describe('pointsAwarded', () => {
  const hints = [{ cost: 2 }, { cost: 5 }];
  it('resta el coste de las pistas usadas', () => {
    expect(pointsAwarded(10, hints, [])).toBe(10);
    expect(pointsAwarded(10, hints, [0])).toBe(8);
    expect(pointsAwarded(10, hints, [0, 1])).toBe(3);
  });
  it('nunca baja de cero', () => {
    expect(pointsAwarded(4, hints, [0, 1])).toBe(0);
  });
});

describe('toDayKey', () => {
  it('formatea la fecha local como AAAA-MM-DD', () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('exportar e importar', () => {
  const base = () => {
    const p = emptyProgress(new Date('2026-12-01T00:00:00Z'));
    p.answers[questionKey('sala', 't1', 'q1')] = { at: '2026-12-02T10:00:00Z', points: 8 };
    p.activity['2026-12-02'] = 1;
    return p;
  };

  it('una exportación se puede volver a importar sin cambios', () => {
    const p = base();
    const result = parseProgressExport(serializeProgress(p));
    expect(result).toEqual({ ok: true, progress: p });
  });

  it('rechaza JSON inválido, archivos ajenos y datos dañados', () => {
    expect(parseProgressExport('{no json').ok).toBe(false);
    expect(parseProgressExport(JSON.stringify({ hola: 1 })).ok).toBe(false);
    expect(parseProgressExport(JSON.stringify({ format: 'cyberpath-progress', progress: { version: 99 } })).ok).toBe(
      false,
    );
  });

  it('fusionar conserva lo mejor de ambos progresos', () => {
    const a = base();
    const b = emptyProgress(new Date('2026-11-01T00:00:00Z'));
    b.answers[questionKey('sala', 't1', 'q1')] = { at: '2026-12-05T10:00:00Z', points: 10 };
    b.answers[questionKey('sala', 't1', 'q2')] = { at: '2026-12-05T10:00:00Z', points: 5 };
    b.hints['x'] = [1];
    b.activity['2026-12-02'] = 3;
    b.activity['2026-12-05'] = 2;

    const m = mergeProgress(a, b);
    expect(m.createdAt).toBe('2026-11-01T00:00:00.000Z');
    expect(m.answers[questionKey('sala', 't1', 'q1')]).toEqual({ at: '2026-12-02T10:00:00Z', points: 10 });
    expect(Object.keys(m.answers)).toHaveLength(2);
    expect(m.hints['x']).toEqual([1]);
    expect(m.activity).toEqual({ '2026-12-02': 3, '2026-12-05': 2 });
  });
});
