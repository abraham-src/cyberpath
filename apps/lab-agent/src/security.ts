import { randomBytes, timingSafeEqual } from 'node:crypto';

/** Orígenes que siempre pueden hablar con el agente (desarrollo local). */
export const DEFAULT_ORIGINS = [
  'http://localhost:4321',
  'http://127.0.0.1:4321',
  'http://localhost:4322',
  'http://localhost:4323',
];

export function parseOrigins(env: string | undefined): string[] {
  const extra = (env ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter((o) => /^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(o));
  return [...new Set([...DEFAULT_ORIGINS, ...extra])];
}

export function isOriginAllowed(origin: string | undefined, allowed: string[]): boolean {
  return Boolean(origin) && allowed.includes(origin!.replace(/\/$/, ''));
}

/**
 * Protección contra DNS rebinding: solo se aceptan peticiones dirigidas
 * explícitamente a la interfaz local, nunca a otro nombre de host.
 */
export function isHostAllowed(host: string | undefined, port: number): boolean {
  return host === `127.0.0.1:${port}` || host === `localhost:${port}`;
}

export function generateToken(): string {
  return randomBytes(24).toString('base64url');
}

/** Comparación en tiempo constante para no filtrar el token por tiempos de respuesta. */
export function tokensMatch(expected: string, received: string | undefined | null): boolean {
  if (!received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function bearerToken(header: string | undefined): string | null {
  const m = /^Bearer\s+(\S+)$/.exec(header ?? '');
  return m ? m[1]! : null;
}

export const LAB_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isValidLabId(id: string): boolean {
  return id.length <= 64 && LAB_ID.test(id);
}
