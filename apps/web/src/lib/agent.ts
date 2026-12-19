/**
 * Cliente del agente local de laboratorios (apps/lab-agent).
 * El agente solo escucha en 127.0.0.1 y exige un token de emparejamiento.
 */
export const AGENT_URL = 'http://127.0.0.1:7777';
const TOKEN_KEY = 'cyberpath:agent-token';

export function getAgentToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAgentToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token.trim());
  else localStorage.removeItem(TOKEN_KEY);
}

export interface Health {
  ok: boolean;
  version: string;
  docker: boolean;
}

export interface LabApp {
  label: string;
  url: string;
}

export interface LabStatus {
  running: boolean;
  terminal?: boolean;
  apps?: LabApp[];
}

export class AgentError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}, token = getAgentToken()): Promise<T> {
  const res = await fetch(`${AGENT_URL}${path}`, {
    ...init,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal: AbortSignal.timeout(path.endsWith('/start') ? 600_000 : 8_000),
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new AgentError(body.error ?? `Error ${res.status}`, res.status);
  return body;
}

export const agent = {
  health: () => call<Health>('/health', {}, null),
  verifyToken: (token: string) => call<{ labs: unknown[] }>('/labs', {}, token),
  status: (id: string) => call<LabStatus>(`/labs/${id}/status`),
  start: (id: string) => call<LabStatus>(`/labs/${id}/start`, { method: 'POST' }),
  stop: (id: string) => call<LabStatus>(`/labs/${id}/stop`, { method: 'POST' }),
  terminalUrl: (id: string) => `${AGENT_URL.replace(/^http/, 'ws')}/labs/${id}/terminal`,
};
