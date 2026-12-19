import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type WebSocket } from 'ws';
import type { LabDefinition } from './catalog.ts';
import { dockerAvailable, findShellContainer, labRunning, startLab, stopLab } from './docker.ts';
import { bearerToken, isHostAllowed, isOriginAllowed, isValidLabId, tokensMatch } from './security.ts';

export const AGENT_VERSION = '0.1.0';

export interface ServerOptions {
  port: number;
  token: string;
  origins: string[];
  labs: Map<string, LabDefinition>;
}

const MAX_BODY = 0; // La API no acepta cuerpos: todo va en la ruta.

export function createAgentServer(opts: ServerOptions) {
  const timers = new Map<string, NodeJS.Timeout>();
  const busy = new Set<string>();

  /** Reinicia el temporizador de apagado automático de un laboratorio. */
  function touch(lab: LabDefinition) {
    clearTimeout(timers.get(lab.id));
    timers.set(
      lab.id,
      setTimeout(() => {
        console.log(`[ttl] ${lab.id}: sin actividad durante ${lab.ttlMinutes} min, se detiene.`);
        void stopLab(lab);
        timers.delete(lab.id);
      }, lab.ttlMinutes * 60_000),
    );
  }

  function send(res: ServerResponse, status: number, body: unknown, origin?: string) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin',
    };
    if (origin && isOriginAllowed(origin, opts.origins)) headers['Access-Control-Allow-Origin'] = origin;
    res.writeHead(status, headers).end(JSON.stringify(body));
  }

  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const origin = req.headers.origin;

    if (!isHostAllowed(req.headers.host, opts.port)) return send(res, 421, { error: 'host no permitido' });
    // Si la petición viene de un navegador, el origen debe estar en la lista blanca.
    if (origin && !isOriginAllowed(origin, opts.origins)) return send(res, 403, { error: 'origen no permitido' });

    if (req.method === 'OPTIONS') {
      res
        .writeHead(204, {
          'Access-Control-Allow-Origin': origin ?? '',
          'Access-Control-Allow-Methods': 'GET, POST',
          'Access-Control-Allow-Headers': 'Authorization',
          // Acceso desde un sitio público a la red local (Private Network Access / Local Network Access).
          'Access-Control-Allow-Private-Network': 'true',
          'Access-Control-Max-Age': '600',
          Vary: 'Origin',
        })
        .end();
      return;
    }

    if (Number(req.headers['content-length'] ?? 0) > MAX_BODY) return send(res, 413, { error: 'sin cuerpo' }, origin);

    const url = new URL(req.url ?? '/', `http://${req.headers.host}`);

    if (req.method === 'GET' && url.pathname === '/health') {
      return send(res, 200, { ok: true, version: AGENT_VERSION, docker: await dockerAvailable() }, origin);
    }

    if (!tokensMatch(opts.token, bearerToken(req.headers.authorization))) {
      return send(res, 401, { error: 'token inválido' }, origin);
    }

    if (req.method === 'GET' && url.pathname === '/labs') {
      const list = await Promise.all(
        [...opts.labs.values()].map(async (l) => ({
          id: l.id,
          title: l.title,
          terminal: Boolean(l.shellService),
          apps: l.apps,
          running: await labRunning(l).catch(() => false),
        })),
      );
      return send(res, 200, { labs: list }, origin);
    }

    const m = /^\/labs\/([^/]+)\/(start|stop|status)$/.exec(url.pathname);
    if (m) {
      const [, id, action] = m as unknown as [string, string, 'start' | 'stop' | 'status'];
      const lab = isValidLabId(id) ? opts.labs.get(id) : undefined;
      if (!lab) return send(res, 404, { error: 'laboratorio desconocido' }, origin);

      if (action === 'status' && req.method === 'GET') {
        return send(
          res,
          200,
          {
            id,
            running: await labRunning(lab).catch(() => false),
            terminal: Boolean(lab.shellService),
            apps: lab.apps,
          },
          origin,
        );
      }
      if (req.method !== 'POST') return send(res, 405, { error: 'método no permitido' }, origin);
      if (busy.has(id)) return send(res, 409, { error: 'operación en curso' }, origin);

      busy.add(id);
      try {
        const result = action === 'start' ? await startLab(lab) : await stopLab(lab);
        if (result.code !== 0) {
          console.error(`[${id}] docker compose ${action} falló:\n${result.output}`);
          return send(
            res,
            500,
            { error: `No se pudo ${action === 'start' ? 'iniciar' : 'detener'} el laboratorio.` },
            origin,
          );
        }
        if (action === 'start') touch(lab);
        else {
          clearTimeout(timers.get(id));
          timers.delete(id);
        }
        return send(
          res,
          200,
          { id, running: action === 'start', terminal: Boolean(lab.shellService), apps: lab.apps },
          origin,
        );
      } finally {
        busy.delete(id);
      }
    }

    return send(res, 404, { error: 'no encontrado' }, origin);
  });

  // ---------- Terminal por WebSocket ----------
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const reject = (code: number) => {
      socket.write(`HTTP/1.1 ${code} Rechazado\r\nConnection: close\r\n\r\n`);
      socket.destroy();
    };
    if (!isHostAllowed(req.headers.host, opts.port)) return reject(421);
    // Los navegadores siempre envían Origin en WebSocket: se exige que esté permitido.
    if (!isOriginAllowed(req.headers.origin, opts.origins)) return reject(403);

    const m = /^\/labs\/([^/?]+)\/terminal$/.exec(new URL(req.url ?? '/', 'http://x').pathname);
    const lab = m && isValidLabId(m[1]!) ? opts.labs.get(m[1]!) : undefined;
    if (!lab) return reject(404);

    wss.handleUpgrade(req, socket, head, (ws) => void handleTerminal(ws, lab));
  });

  async function handleTerminal(ws: WebSocket, lab: LabDefinition) {
    // El primer mensaje debe ser {type:"auth", token}; así el token no viaja en la URL.
    const authTimeout = setTimeout(() => ws.close(4401, 'sin autenticación'), 5000);
    const first = await new Promise<string>((resolve) => ws.once('message', (d) => resolve(String(d))));
    clearTimeout(authTimeout);
    let msg: { type?: string; token?: string; cols?: number; rows?: number };
    try {
      msg = JSON.parse(first);
    } catch {
      return ws.close(4400, 'mensaje inválido');
    }
    if (msg.type !== 'auth' || !tokensMatch(opts.token, msg.token)) return ws.close(4401, 'token inválido');

    const container = await findShellContainer(lab).catch(() => null);
    if (!container) return ws.close(4404, 'el laboratorio no está en marcha');

    const exec = await container.exec({
      Cmd: lab.shell,
      User: lab.user,
      Tty: true,
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      Env: ['TERM=xterm-256color', 'LANG=C.UTF-8'],
    });
    const stream = await exec.start({ hijack: true, stdin: true, Tty: true });
    const resize = (cols?: number, rows?: number) => {
      if (cols && rows) void exec.resize({ w: Math.min(cols, 500), h: Math.min(rows, 200) }).catch(() => {});
    };
    resize(msg.cols, msg.rows);
    touch(lab);
    ws.send(JSON.stringify({ type: 'ready' }));

    stream.on('data', (chunk: Buffer) => {
      if (ws.readyState === ws.OPEN) ws.send(chunk);
    });
    stream.on('end', () => ws.close(1000, 'sesión terminada'));

    ws.on('message', (data, isBinary) => {
      touch(lab);
      if (isBinary) return void stream.write(data as Buffer);
      try {
        const m2 = JSON.parse(String(data)) as { type: string; data?: string; cols?: number; rows?: number };
        if (m2.type === 'input' && typeof m2.data === 'string') stream.write(m2.data);
        else if (m2.type === 'resize') resize(m2.cols, m2.rows);
      } catch {
        /* se ignoran mensajes mal formados */
      }
    });
    ws.on('close', () => stream.end());
  }

  return server;
}
