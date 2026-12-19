/**
 * Sella las respuestas de las salas: lee las respuestas en claro de `content-answers/` (carpeta
 * ignorada por git, solo existe en el equipo del autor) y escribe su hash en el `answerHash` de
 * cada pregunta.
 *
 * Formato de `content-answers/<modulo>/<sala>.txt` (una línea por pregunta):
 *   t1/q1 = respuesta
 *   t3/q2 = CP{bandera}
 *
 * Si la pregunta tiene `caseSensitive: true` en la sala, el hash respeta mayúsculas.
 *
 * Uso: npm run seal            (sella todas las salas)
 *      npm run seal -- --check (solo comprueba, sin escribir; falla si algo no cuadra)
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { hashAnswer } from '../src/lib/crypto.ts';

const root = join(import.meta.dirname, '..', '..', '..');
const answersDir = join(root, 'content-answers');
const roomsDir = join(import.meta.dirname, '..', 'src', 'content', 'rooms');
const checkOnly = process.argv.includes('--check');

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (entry.name.endsWith('.txt')) yield p;
  }
}

function parseAnswers(text: string, file: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^(t[\w-]*\/q[\w-]*)\s*=\s*(.+)$/.exec(line);
    if (!m) throw new Error(`${file}:${i + 1}: línea no válida`);
    map.set(m[1], m[2]);
  }
  return map;
}

/** Cada `*` del formato es un carácter cualquiera; el resto debe coincidir literalmente. */
function formatMatches(format: string, answer: string): boolean {
  const pattern = [...format].map((c) => (c === '*' ? '.' : c.replace(/[.+?^${}()|[\]\\]/, '\\$&'))).join('');
  return new RegExp(`^${pattern}$`, 'u').test(answer.trim());
}

let errors = 0;
let sealed = 0;

for await (const file of walk(answersDir)) {
  const roomId = relative(answersDir, file)
    .replace(/\\/g, '/')
    .replace(/\.txt$/, '');
  const mdxPath = join(roomsDir, `${roomId}.mdx`);
  const answers = parseAnswers(await readFile(file, 'utf8'), file);
  let mdx: string;
  try {
    mdx = await readFile(mdxPath, 'utf8');
  } catch {
    console.error(`✗ ${roomId}: no existe la sala`);
    errors++;
    continue;
  }

  const fmEnd = mdx.indexOf('\n---', 4);
  const lines = mdx.slice(0, fmEnd).split('\n');

  // Primera pasada: localizar cada pregunta, su línea answerHash y si distingue mayúsculas.
  type Q = { key: string; hashLine: number; caseSensitive: boolean; format?: string };
  const questions: Q[] = [];
  let task = '';
  for (const [i, line] of lines.entries()) {
    const t = /^ {2}- id: ([\w-]+)/.exec(line);
    if (t) task = t[1];
    const q = /^ {6}- id: ([\w-]+)/.exec(line);
    if (q) questions.push({ key: `${task}/${q[1]}`, hashLine: -1, caseSensitive: false });
    const cur = questions.at(-1);
    if (cur && /^ {8}answerHash:/.test(line)) cur.hashLine = i;
    if (cur && /^ {8}caseSensitive: true/.test(line)) cur.caseSensitive = true;
    const format = /^ {8}format: (['"]?)(.*)\1$/.exec(line);
    if (cur && format) cur.format = format[2];
  }

  for (const q of questions) {
    const answer = answers.get(q.key);
    if (answer === undefined) {
      console.error(`✗ ${roomId} ${q.key}: falta la respuesta`);
      errors++;
      continue;
    }
    if (q.hashLine < 0) {
      console.error(`✗ ${roomId} ${q.key}: la pregunta no tiene answerHash`);
      errors++;
      continue;
    }
    if (q.format && !q.format.includes('...') && !formatMatches(q.format, answer)) {
      console.error(`✗ ${roomId} ${q.key}: «${answer}» no encaja con el formato ${q.format}`);
      errors++;
    }
    const hash = await hashAnswer(roomId, q.key, answer, { caseSensitive: q.caseSensitive });
    const next = `        answerHash: ${hash}`;
    if (lines[q.hashLine] !== next) {
      if (checkOnly) {
        console.error(`✗ ${roomId} ${q.key}: el hash no coincide`);
        errors++;
      }
      lines[q.hashLine] = next;
    }
    answers.delete(q.key);
  }
  for (const key of answers.keys()) {
    console.error(`✗ ${roomId} ${key}: respuesta sin pregunta`);
    errors++;
  }

  if (!checkOnly) await writeFile(mdxPath, lines.join('\n') + mdx.slice(fmEnd));
  sealed++;
}

console.log(`${checkOnly ? 'Comprobadas' : 'Selladas'} ${sealed} salas${errors ? `, ${errors} errores` : ''}.`);
process.exit(errors ? 1 : 0);
