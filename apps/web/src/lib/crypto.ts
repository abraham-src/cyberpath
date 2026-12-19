/**
 * Verificación de respuestas en el cliente.
 *
 * Las respuestas NUNCA se guardan en texto plano: solo su hash SHA-256 con una
 * "sal" derivada de la sala y la pregunta, para que la misma respuesta produzca
 * hashes distintos en preguntas distintas.
 *
 * Nota: en un sitio estático esto evita spoilers, no es seguridad fuerte.
 * Respuestas cortas pueden adivinarse por fuerza bruta inspeccionando el código.
 */

export interface NormalizeOptions {
  caseSensitive?: boolean;
}

export function normalizeAnswer(raw: string, { caseSensitive = false }: NormalizeOptions = {}): string {
  const collapsed = raw.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (caseSensitive) return collapsed;
  // Sin distinguir mayúsculas tampoco se distinguen acentos: «autorización» = «autorizacion».
  return collapsed.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC').toLowerCase();
}

export function saltFor(roomId: string, questionId: string): string {
  return `cyberpath:${roomId}:${questionId}:`;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashAnswer(
  roomId: string,
  questionId: string,
  answer: string,
  options?: NormalizeOptions,
): Promise<string> {
  return sha256Hex(saltFor(roomId, questionId) + normalizeAnswer(answer, options));
}

export async function verifyAnswer(
  roomId: string,
  questionId: string,
  answer: string,
  expectedHash: string,
  options?: NormalizeOptions,
): Promise<boolean> {
  const actual = await hashAnswer(roomId, questionId, answer, options);
  return actual === expectedHash.toLowerCase();
}
