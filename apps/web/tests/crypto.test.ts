import { describe, expect, it } from 'vitest';
import { hashAnswer, normalizeAnswer, sha256Hex, verifyAnswer } from '../src/lib/crypto';

describe('normalizeAnswer', () => {
  it('ignora acentos y diéresis si no distingue mayúsculas', () => {
    expect(normalizeAnswer('Autorización')).toBe(normalizeAnswer('autorizacion'));
    expect(normalizeAnswer('Pingüino')).toBe('pinguino');
    expect(normalizeAnswer('Año')).toBe('ano');
  });

  it('recorta, colapsa espacios y pasa a minúsculas por defecto', () => {
    expect(normalizeAnswer('  Print   Working  Directory ')).toBe('print working directory');
  });

  it('respeta mayúsculas cuando caseSensitive es true', () => {
    expect(normalizeAnswer(' FLAG{Abc} ', { caseSensitive: true })).toBe('FLAG{Abc}');
  });
});

describe('sha256Hex', () => {
  it('coincide con el vector de prueba conocido de "abc"', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('hashAnswer / verifyAnswer', () => {
  it('la misma respuesta produce hashes distintos en preguntas distintas', async () => {
    const a = await hashAnswer('sala-1', 'q1', 'root');
    const b = await hashAnswer('sala-1', 'q2', 'root');
    expect(a).not.toBe(b);
  });

  it('verifica respuestas correctas sin importar mayúsculas ni espacios', async () => {
    const expected = await hashAnswer('linux-101', 't1q1', 'pwd');
    expect(await verifyAnswer('linux-101', 't1q1', '  PWD ', expected)).toBe(true);
    expect(await verifyAnswer('linux-101', 't1q1', 'ls', expected)).toBe(false);
  });
});
