/**
 * Genera el hash de una respuesta para pegarlo en el frontmatter de una sala.
 *
 * Uso:
 *   npm run hash -- <salaId> <tareaId>/<preguntaId> "<respuesta>" [--case-sensitive]
 *
 * Ejemplo:
 *   npm run hash -- 03-linux/101-terminal t1/q1 "pwd"
 *
 * La respuesta en claro nunca se guarda en el repositorio.
 */
import { hashAnswer } from '../src/lib/crypto.ts';

const args = process.argv.slice(2);
const caseSensitive = args.includes('--case-sensitive');
const [roomId, questionKey, answer] = args.filter((a) => a !== '--case-sensitive');

if (!roomId || !questionKey || answer === undefined) {
  console.error('Uso: npm run hash -- <salaId> <tareaId>/<preguntaId> "<respuesta>" [--case-sensitive]');
  process.exit(1);
}

if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(questionKey)) {
  console.error('El segundo argumento debe tener la forma tareaId/preguntaId, por ejemplo t1/q1');
  process.exit(1);
}

console.log(await hashAnswer(roomId, questionKey, answer, { caseSensitive }));
