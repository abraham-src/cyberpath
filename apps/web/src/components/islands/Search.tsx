import { useEffect, useRef, useState } from 'react';

interface PagefindResult {
  id: string;
  data: () => Promise<{ url: string; excerpt: string; meta: { title?: string } }>;
}

interface Pagefind {
  search: (q: string) => Promise<{ results: PagefindResult[] }>;
}

interface Hit {
  url: string;
  title: string;
  excerpt: string;
}

/** Buscador de texto completo con Pagefind (índice estático generado en el build). */
export default function Search() {
  const [query, setQuery] = useState(() =>
    typeof window === 'undefined' ? '' : (new URLSearchParams(window.location.search).get('q') ?? ''),
  );
  const [hits, setHits] = useState<Hit[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'unavailable'>('idle');
  const pagefind = useRef<Pagefind | null>(null);

  useEffect(() => {
    const url = '/pagefind/pagefind.js';
    import(/* @vite-ignore */ url)
      .then((mod: Pagefind) => {
        pagefind.current = mod;
        setStatus('idle');
        if (query) void run(query);
      })
      .catch(() => setStatus('unavailable'));
  }, []);

  async function run(q: string) {
    const pf = pagefind.current;
    if (!pf) return;
    if (!q.trim()) {
      setHits([]);
      return;
    }
    setStatus('loading');
    const { results } = await pf.search(q);
    const data = await Promise.all(results.slice(0, 20).map((r) => r.data()));
    setHits(data.map((d) => ({ url: d.url, title: d.meta.title ?? d.url, excerpt: d.excerpt })));
    setStatus('idle');
  }

  function onChange(value: string) {
    setQuery(value);
    const params = new URLSearchParams(window.location.search);
    if (value) params.set('q', value);
    else params.delete('q');
    history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`);
    void run(value);
  }

  return (
    <div>
      <label htmlFor="buscador" className="sr-only">
        Buscar en la plataforma
      </label>
      <input
        id="buscador"
        type="search"
        autoFocus
        value={query}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Busca salas, herramientas, términos…"
        className="w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-accent-500 dark:border-brand-700 dark:bg-brand-950"
      />

      {status === 'unavailable' && (
        <p className="mt-4 text-sm text-amber-700 dark:text-amber-400">
          El índice de búsqueda se genera al compilar el sitio (`npm run build`). No está disponible en modo desarrollo.
        </p>
      )}

      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
        {status === 'loading'
          ? 'Buscando…'
          : query.trim() && status !== 'unavailable'
            ? `${hits.length} resultados`
            : ''}
      </p>

      <ul className="mt-2 divide-y divide-slate-200 dark:divide-brand-800">
        {hits.map((h) => (
          <li key={h.url} className="py-4">
            <a href={h.url} className="font-semibold text-brand-700 hover:underline dark:text-brand-200">
              {h.title}
            </a>
            {/* Pagefind devuelve el extracto ya escapado, con <mark> en las coincidencias. */}
            <p
              className="mt-1 text-sm text-slate-600 dark:text-slate-300 [&_mark]:bg-amber-100 [&_mark]:text-inherit dark:[&_mark]:bg-amber-900/60"
              dangerouslySetInnerHTML={{ __html: h.excerpt }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
