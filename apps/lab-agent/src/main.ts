import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from './catalog.ts';
import { dockerAvailable } from './docker.ts';
import { AGENT_VERSION, createAgentServer } from './server.ts';
import { generateToken, parseOrigins } from './security.ts';

const HOST = '127.0.0.1'; // Nunca 0.0.0.0: el agente solo es accesible desde este equipo.
const PORT = Number(process.env.CYBERPATH_AGENT_PORT ?? 7777);
const here = dirname(fileURLToPath(import.meta.url));
const labsDir = resolve(process.env.CYBERPATH_LABS_DIR ?? join(here, '..', '..', '..', 'labs'));

/** El token se guarda en el perfil del usuario para no tener que emparejar en cada arranque. */
function loadOrCreateToken(): string {
  const dir = join(homedir(), '.cyberpath');
  const file = join(dir, 'agent-token');
  if (process.env.CYBERPATH_AGENT_TOKEN) return process.env.CYBERPATH_AGENT_TOKEN;
  if (existsSync(file)) {
    const saved = readFileSync(file, 'utf8').trim();
    if (saved.length >= 32) return saved;
  }
  mkdirSync(dir, { recursive: true });
  const token = generateToken();
  writeFileSync(file, token, { mode: 0o600 });
  return token;
}

const token = loadOrCreateToken();
/** Orígenes extra: variable CYBERPATH_ORIGINS y archivo ~/.cyberpath/origins (uno por línea). */
function loadOrigins(): string[] {
  const file = join(homedir(), '.cyberpath', 'origins');
  const fromFile = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/) : [];
  return parseOrigins([process.env.CYBERPATH_ORIGINS ?? '', ...fromFile].join(','));
}

const origins = loadOrigins();
const labs = loadCatalog(labsDir);

const server = createAgentServer({ port: PORT, token, origins, labs });
server.listen(PORT, HOST, async () => {
  const dockerOk = await dockerAvailable();
  console.log(`
  CyberPath Lab Agent v${AGENT_VERSION}
  ─────────────────────────────────────────────
  Escuchando en   http://${HOST}:${PORT}  (solo este equipo)
  Laboratorios    ${labs.size} (${[...labs.keys()].join(', ') || 'ninguno'})
  Docker          ${dockerOk ? 'disponible' : 'NO disponible: inicia Docker Desktop o el servicio docker'}
  Orígenes        ${origins.join(', ')}

  Token de emparejamiento (pégalo una vez en la plataforma):

      ${token}

  No compartas este token. Pulsa Ctrl+C para detener el agente.
`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.log('\nDeteniendo el agente. Los laboratorios en marcha siguen activos; detenlos desde la plataforma.');
    server.close(() => process.exit(0));
  });
}
