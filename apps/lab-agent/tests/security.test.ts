import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../src/catalog.ts';
import {
  bearerToken,
  generateToken,
  isHostAllowed,
  isOriginAllowed,
  isValidLabId,
  parseOrigins,
  tokensMatch,
} from '../src/security.ts';

describe('orígenes', () => {
  it('incluye localhost por defecto y añade orígenes válidos del entorno', () => {
    const o = parseOrigins('https://cyberpath.pages.dev, javascript:alert(1), https://academia.ejemplo.com/');
    expect(o).toContain('http://localhost:4321');
    expect(o).toContain('https://cyberpath.pages.dev');
    expect(o).toContain('https://academia.ejemplo.com');
    expect(o.some((x) => x.startsWith('javascript'))).toBe(false);
  });

  it('rechaza orígenes ausentes o no listados', () => {
    const o = parseOrigins(undefined);
    expect(isOriginAllowed(undefined, o)).toBe(false);
    expect(isOriginAllowed('https://sitio-malicioso.com', o)).toBe(false);
    expect(isOriginAllowed('http://localhost:4321', o)).toBe(true);
  });
});

describe('host (DNS rebinding)', () => {
  it('solo acepta 127.0.0.1 y localhost con el puerto exacto', () => {
    expect(isHostAllowed('127.0.0.1:7777', 7777)).toBe(true);
    expect(isHostAllowed('localhost:7777', 7777)).toBe(true);
    expect(isHostAllowed('atacante.com:7777', 7777)).toBe(false);
    expect(isHostAllowed('127.0.0.1:8080', 7777)).toBe(false);
    expect(isHostAllowed(undefined, 7777)).toBe(false);
  });
});

describe('token', () => {
  it('genera tokens largos y distintos', () => {
    const a = generateToken();
    expect(a.length).toBeGreaterThanOrEqual(32);
    expect(a).not.toBe(generateToken());
  });

  it('compara en tiempo constante y rechaza valores vacíos o distintos', () => {
    const t = generateToken();
    expect(tokensMatch(t, t)).toBe(true);
    expect(tokensMatch(t, `${t}x`)).toBe(false);
    expect(tokensMatch(t, null)).toBe(false);
    expect(tokensMatch(t, '')).toBe(false);
  });

  it('extrae el token de la cabecera Authorization', () => {
    expect(bearerToken('Bearer abc123')).toBe('abc123');
    expect(bearerToken('Basic abc')).toBeNull();
    expect(bearerToken(undefined)).toBeNull();
  });
});

describe('ids de laboratorio', () => {
  it('solo admite minúsculas, números y guiones', () => {
    expect(isValidLabId('linux-basics')).toBe(true);
    expect(isValidLabId('../etc')).toBe(false);
    expect(isValidLabId('Lab')).toBe(false);
    expect(isValidLabId('a;rm -rf')).toBe(false);
  });
});

describe('catálogo', () => {
  it('carga solo laboratorios válidos cuyo id coincide con su carpeta', () => {
    const root = mkdtempSync(join(tmpdir(), 'labs-'));
    const make = (dir: string, manifest: string) => {
      mkdirSync(join(root, dir));
      writeFileSync(join(root, dir, 'lab.yml'), manifest);
      writeFileSync(join(root, dir, 'compose.yml'), 'services: {}\n');
    };
    make('bueno', 'id: bueno\ntitle: Bueno\nshellService: terminal\n');
    make('otro-nombre', 'id: distinto\ntitle: X\nshellService: terminal\n');
    make('invalido', 'id: invalido\ntitle: X\nshellService: terminal\nprivileged: true\n');

    const labs = loadCatalog(root);
    expect([...labs.keys()]).toEqual(['bueno']);
    expect(labs.get('bueno')).toMatchObject({ user: 'alumno', ttlMinutes: 60, shell: ['/bin/bash', '-l'] });
  });

  it('acepta apps web solo en 127.0.0.1 y laboratorios sin terminal', () => {
    const root = mkdtempSync(join(tmpdir(), 'labs-'));
    const make = (dir: string, manifest: string) => {
      mkdirSync(join(root, dir));
      writeFileSync(join(root, dir, 'lab.yml'), manifest);
      writeFileSync(join(root, dir, 'compose.yml'), 'services: {}\n');
    };
    make('web', 'id: web\ntitle: Web\napps:\n  - label: App\n    url: http://127.0.0.1:3000/\n');
    make('expuesto', 'id: expuesto\ntitle: X\napps:\n  - label: App\n    url: http://0.0.0.0:3000/\n');
    make('remoto', 'id: remoto\ntitle: X\napps:\n  - label: App\n    url: https://ejemplo.com/\n');

    const labs = loadCatalog(root);
    expect([...labs.keys()]).toEqual(['web']);
    expect(labs.get('web')?.shellService).toBeUndefined();
    expect(labs.get('web')?.apps).toEqual([{ label: 'App', url: 'http://127.0.0.1:3000/' }]);
  });
});
