import { useCallback, useEffect, useRef, useState } from 'react';
import { agent, AgentError, getAgentToken, setAgentToken, type Health, type LabApp } from '../../lib/agent';

type Phase =
  | { name: 'checking' }
  | { name: 'no-agent' }
  | { name: 'no-docker'; health: Health }
  | { name: 'pairing'; error?: string }
  | {
      name: 'ready';
      running: boolean;
      terminal?: boolean;
      apps?: LabApp[];
      busy?: 'start' | 'stop';
      error?: string;
    };

interface Props {
  labId: string;
  title: string;
}

const btn =
  'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50';

/** Panel del laboratorio: detecta el agente, empareja, inicia/detiene y abre la terminal. */
export default function LabPanel({ labId, title }: Props) {
  const [phase, setPhase] = useState<Phase>({ name: 'checking' });

  const refresh = useCallback(async () => {
    setPhase({ name: 'checking' });
    let health: Health;
    try {
      health = await agent.health();
    } catch {
      return setPhase({ name: 'no-agent' });
    }
    if (!health.docker) return setPhase({ name: 'no-docker', health });
    if (!getAgentToken()) return setPhase({ name: 'pairing' });
    try {
      const { running, terminal, apps } = await agent.status(labId);
      setPhase({ name: 'ready', running, terminal, apps });
    } catch (e) {
      if (e instanceof AgentError && e.status === 401) {
        setAgentToken(null);
        setPhase({ name: 'pairing', error: 'El token guardado ya no es válido. Vuelve a emparejar.' });
      } else if (e instanceof AgentError && e.status === 404) {
        setPhase({
          name: 'ready',
          running: false,
          error: 'Tu agente no tiene este laboratorio. Actualiza el repositorio.',
        });
      } else setPhase({ name: 'no-agent' });
    }
  }, [labId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function run(action: 'start' | 'stop') {
    setPhase({ name: 'ready', running: action === 'stop', busy: action });
    try {
      const { running, terminal, apps } = await agent[action](labId);
      setPhase({ name: 'ready', running, terminal, apps });
    } catch (e) {
      setPhase({ name: 'ready', running: action === 'stop', error: e instanceof Error ? e.message : String(e) });
    }
  }

  return (
    <section
      className="not-prose my-8 overflow-hidden rounded-lg border border-brand-800 bg-brand-950 text-slate-200 shadow-sm"
      aria-label={`Laboratorio ${title}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-800 bg-brand-900 px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-500">Laboratorio en vivo</p>
          <p className="text-sm font-semibold text-white">{title}</p>
        </div>
        {phase.name === 'ready' && (
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <span
                className={`h-2 w-2 rounded-full ${phase.running ? 'bg-green-500' : 'bg-slate-500'}`}
                aria-hidden="true"
              />
              {phase.busy === 'start'
                ? 'Iniciando…'
                : phase.busy === 'stop'
                  ? 'Deteniendo…'
                  : phase.running
                    ? 'En marcha'
                    : 'Detenido'}
            </span>
            {phase.running ? (
              <button
                type="button"
                className={`${btn} border border-red-800 text-red-300 hover:bg-red-950`}
                disabled={Boolean(phase.busy)}
                onClick={() => void run('stop')}
              >
                Destruir laboratorio
              </button>
            ) : (
              <button
                type="button"
                className={`${btn} bg-accent-500 text-white hover:bg-accent-600`}
                disabled={Boolean(phase.busy)}
                onClick={() => void run('start')}
              >
                Iniciar laboratorio
              </button>
            )}
          </div>
        )}
      </header>

      <div className="p-4 text-sm">
        {phase.name === 'checking' && <p className="text-slate-400">Buscando el agente local…</p>}

        {phase.name === 'no-agent' && <AgentInstructions onRetry={() => void refresh()} />}

        {phase.name === 'no-docker' && (
          <div className="space-y-3">
            <p>
              El agente está activo (v{phase.health.version}), pero <strong>Docker no responde</strong>. Inicia Docker
              Desktop (Windows o macOS) o el servicio <code className="font-mono">docker</code> en Linux.
            </p>
            <button
              type="button"
              className={`${btn} border border-brand-600 hover:bg-brand-800`}
              onClick={() => void refresh()}
            >
              Reintentar
            </button>
          </div>
        )}

        {phase.name === 'pairing' && <Pairing error={phase.error} onPaired={() => void refresh()} />}

        {phase.name === 'ready' && (
          <>
            {phase.error && (
              <p className="mb-3 text-red-400" role="alert">
                {phase.error}
              </p>
            )}
            {phase.busy === 'start' && (
              <p className="text-slate-400">
                Preparando el contenedor. La primera vez se descarga y construye la imagen, y puede tardar unos minutos.
              </p>
            )}
            {phase.running && !phase.busy ? (
              <>
                {phase.apps && phase.apps.length > 0 && <AppLinks apps={phase.apps} />}
                {phase.terminal !== false && <Terminal labId={labId} />}
              </>
            ) : (
              !phase.busy && (
                <p className="text-slate-400">
                  Pulsa <strong className="text-slate-200">Iniciar laboratorio</strong> para levantar los contenedores
                  en tu equipo. Las aplicaciones solo serán accesibles desde tu propio equipo (127.0.0.1).
                </p>
              )
            )}
          </>
        )}
      </div>
    </section>
  );
}

function AppLinks({ apps }: { apps: LabApp[] }) {
  return (
    <div className="mb-4 space-y-2">
      <p className="text-slate-300">Aplicaciones del laboratorio (solo en tu equipo):</p>
      <div className="flex flex-wrap gap-2">
        {apps.map((app) => (
          <a
            key={app.url}
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${btn} bg-accent-500 text-white hover:bg-accent-600`}
          >
            Abrir {app.label} ↗
          </a>
        ))}
      </div>
      <p className="text-xs text-slate-400">
        Si la página no carga aún, espera unos segundos: algunas aplicaciones tardan en arrancar la primera vez.
      </p>
    </div>
  );
}

function AgentInstructions({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="space-y-3">
      <p>
        Para usar la terminal necesitas el <strong>agente local de CyberPath</strong> en tu equipo, junto con Docker.
        Desde la carpeta del repositorio ejecuta:
      </p>
      <pre className="overflow-x-auto rounded-md bg-black/40 px-3 py-2 font-mono text-xs text-slate-100">
        npm install{'\n'}npm run agent
      </pre>
      <p className="text-slate-400">
        El agente solo escucha en tu propio equipo (127.0.0.1). Si tu navegador pregunta si este sitio puede acceder a
        dispositivos de tu red local, acéptalo.
      </p>
      <button type="button" className={`${btn} border border-brand-600 hover:bg-brand-800`} onClick={onRetry}>
        Ya lo inicié, reintentar
      </button>
    </div>
  );
}

function Pairing({ error, onPaired }: { error?: string; onPaired: () => void }) {
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState(error);
  const [checking, setChecking] = useState(false);

  async function submit() {
    setChecking(true);
    try {
      await agent.verifyToken(value.trim());
      setAgentToken(value.trim());
      onPaired();
    } catch {
      setMsg('El token no es correcto. Cópialo de nuevo desde la consola del agente.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label htmlFor="agent-token" className="block">
        Agente detectado. Pega el <strong>token de emparejamiento</strong> que aparece en la consola del agente. Solo se
        pide una vez y se guarda en este navegador.
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="agent-token"
          type="password"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-full rounded-md border border-brand-700 bg-black/30 px-3 py-2 font-mono text-sm text-white"
        />
        <button
          type="submit"
          disabled={!value.trim() || checking}
          className={`${btn} bg-accent-500 text-white hover:bg-accent-600`}
        >
          {checking ? 'Comprobando…' : 'Emparejar'}
        </button>
      </div>
      {msg && (
        <p className="text-red-400" role="alert">
          {msg}
        </p>
      )}
    </form>
  );
}

function Terminal({ labId }: { labId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'connecting' | 'open' | 'closed'>('connecting');
  const [reason, setReason] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    void (async () => {
      const [{ Terminal: XTerm }, { FitAddon }] = await Promise.all([
        import('@xterm/xterm'),
        import('@xterm/addon-fit'),
      ]);
      await import('@xterm/xterm/css/xterm.css');
      if (disposed || !host.current) return;

      const term = new XTerm({
        cursorBlink: true,
        fontFamily: '"IBM Plex Mono", Consolas, monospace',
        fontSize: 14,
        theme: { background: '#081325', foreground: '#e2e8f0', cursor: '#0e9f8f' },
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(host.current);
      fit.fit();

      const ws = new WebSocket(agent.terminalUrl(labId));
      ws.binaryType = 'arraybuffer';
      ws.onopen = () =>
        ws.send(JSON.stringify({ type: 'auth', token: getAgentToken(), cols: term.cols, rows: term.rows }));
      ws.onmessage = (ev) => {
        if (typeof ev.data === 'string') {
          if (JSON.parse(ev.data).type === 'ready') {
            setState('open');
            term.focus();
          }
        } else term.write(new Uint8Array(ev.data as ArrayBuffer));
      };
      ws.onclose = (ev) => {
        setState('closed');
        setReason(ev.reason || 'Conexión cerrada');
      };

      const input = term.onData(
        (data) => ws.readyState === ws.OPEN && ws.send(JSON.stringify({ type: 'input', data })),
      );
      const observer = new ResizeObserver(() => {
        fit.fit();
        if (ws.readyState === ws.OPEN) ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }));
      });
      observer.observe(host.current);

      cleanup = () => {
        observer.disconnect();
        input.dispose();
        ws.close();
        term.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [labId, attempt]);

  return (
    <div>
      <div ref={host} className="h-[26rem] w-full overflow-hidden rounded-md bg-[#081325] p-2" />
      <p className="mt-2 flex items-center justify-between text-xs text-slate-400" aria-live="polite">
        <span>
          {state === 'connecting' && 'Conectando con el contenedor…'}
          {state === 'open' && 'Conectado. Todo lo que hagas ocurre dentro del contenedor aislado.'}
          {state === 'closed' && `Sesión cerrada: ${reason}.`}
        </span>
        {state === 'closed' && (
          <button
            type="button"
            className="font-medium text-accent-500 hover:underline"
            onClick={() => {
              setState('connecting');
              setAttempt((n) => n + 1);
            }}
          >
            Reconectar
          </button>
        )}
      </p>
    </div>
  );
}
