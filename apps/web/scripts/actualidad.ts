/**
 * Descarga las fuentes de la sección «Actualidad» y escribe src/data/actualidad.json.
 *
 *   - Catálogo KEV de CISA (vulnerabilidades explotadas activamente).
 *   - Avisos de CISA (RSS).
 *   - CVE críticas publicadas en NVD durante los últimos 7 días (API 2.0).
 *
 * Si una fuente falla, se conserva su sección del archivo anterior: la compilación nunca se rompe por la red.
 * Uso: npm run actualidad
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'actualidad.json');
const UA = 'CyberPath-Actualidad/1.0 (+https://github.com/abraham-src/cyberpath)';
const KEV_URL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
const CISA_RSS = 'https://www.cisa.gov/cybersecurity-advisories/all.xml';
const NVD_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';

interface KevItem {
  cve: string;
  vendor: string;
  product: string;
  name: string;
  added: string;
  due: string;
  ransomware: boolean;
  cwes: string[];
}
interface Aviso {
  title: string;
  url: string;
  date: string;
}
interface NvdItem {
  cve: string;
  published: string;
  score: number | null;
  description: string;
}
export interface Actualidad {
  generatedAt: string;
  kev: { catalogVersion: string; total: number; items: KevItem[] } | null;
  avisos: Aviso[] | null;
  nvd: { from: string; to: string; total: number; items: NvdItem[] } | null;
}

async function get(url: string, timeoutMs = 30_000): Promise<Response> {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const isCve = (s: unknown): s is string => typeof s === 'string' && /^CVE-\d{4}-\d{4,}$/.test(s);
const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s);

async function kev(): Promise<Actualidad['kev']> {
  const data = (await (await get(KEV_URL)).json()) as {
    catalogVersion: string;
    count: number;
    vulnerabilities: Record<string, unknown>[];
  };
  const items = data.vulnerabilities
    .filter((v) => isCve(v.cveID) && isDate(v.dateAdded))
    .sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded)))
    .slice(0, 30)
    .map((v) => ({
      cve: String(v.cveID),
      vendor: clip(String(v.vendorProject ?? ''), 60),
      product: clip(String(v.product ?? ''), 80),
      name: clip(String(v.vulnerabilityName ?? ''), 160),
      added: String(v.dateAdded).slice(0, 10),
      due: isDate(v.dueDate) ? String(v.dueDate).slice(0, 10) : '',
      ransomware: v.knownRansomwareCampaignUse === 'Known',
      cwes: Array.isArray(v.cwes) ? v.cwes.filter((c) => /^CWE-\d+$/.test(String(c))).map(String) : [],
    }));
  return { catalogVersion: String(data.catalogVersion), total: Number(data.count), items };
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();

async function avisos(): Promise<Actualidad['avisos']> {
  const xml = await (await get(CISA_RSS)).text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const tag = (name: string) => decode(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(m[1]!)?.[1] ?? '');
    const date = new Date(tag('pubDate'));
    return {
      title: clip(tag('title'), 200),
      url: tag('link'),
      date: Number.isNaN(+date) ? '' : date.toISOString().slice(0, 10),
    };
  });
  // Solo enlaces https al propio sitio de CISA.
  return items.filter((a) => a.title && /^https:\/\/www\.cisa\.gov\//.test(a.url)).slice(0, 20);
}

async function nvd(): Promise<Actualidad['nvd']> {
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 86_400_000);
  const fmt = (d: Date) => d.toISOString().replace('Z', '');
  const url = `${NVD_URL}?cvssV3Severity=CRITICAL&pubStartDate=${fmt(from)}&pubEndDate=${fmt(to)}&resultsPerPage=200`;
  const data = (await (await get(url, 60_000)).json()) as {
    totalResults: number;
    vulnerabilities: { cve: Record<string, any> }[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  const items = data.vulnerabilities
    .map(({ cve }) => {
      const metrics = cve.metrics ?? {};
      const score =
        metrics.cvssMetricV31?.[0]?.cvssData?.baseScore ??
        metrics.cvssMetricV30?.[0]?.cvssData?.baseScore ??
        metrics.cvssMetricV40?.[0]?.cvssData?.baseScore ??
        null;
      const desc = (cve.descriptions as { lang: string; value: string }[] | undefined)?.find((d) => d.lang === 'en');
      return {
        cve: String(cve.id),
        published: String(cve.published ?? '').slice(0, 10),
        score: typeof score === 'number' ? score : null,
        description: clip(desc?.value ?? '', 280),
      };
    })
    .filter((i) => isCve(i.cve))
    .sort((a, b) => b.published.localeCompare(a.published) || (b.score ?? 0) - (a.score ?? 0))
    .slice(0, 25);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), total: data.totalResults, items };
}

const previous: Actualidad = existsSync(OUT)
  ? (JSON.parse(readFileSync(OUT, 'utf8')) as Actualidad)
  : { generatedAt: '', kev: null, avisos: null, nvd: null };

async function attempt<T>(name: string, fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    const value = await fn();
    console.log(`✓ ${name}`);
    return value;
  } catch (e) {
    console.warn(`✗ ${name}: ${e instanceof Error ? e.message : e}. Se conserva la copia anterior.`);
    return fallback;
  }
}

const next: Actualidad = {
  generatedAt: new Date().toISOString(),
  kev: await attempt('KEV de CISA', kev, previous.kev),
  avisos: await attempt('Avisos de CISA', avisos, previous.avisos),
  nvd: await attempt('CVE críticas de NVD', nvd, previous.nvd),
};
writeFileSync(OUT, `${JSON.stringify(next, null, 2)}\n`);
console.log(`Actualidad escrita en ${OUT}`);
