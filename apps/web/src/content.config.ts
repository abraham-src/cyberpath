import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Hash SHA-256 en hexadecimal (64 caracteres). Nunca una respuesta en claro. */
const sha256 = z
  .string()
  .regex(/^[a-f0-9]{64}$/, 'Debe ser un hash SHA-256 en hexadecimal. Genera uno con `npm run hash`.');

const slugId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones');

export const difficulties = ['fundamental', 'intermedio', 'avanzado', 'experto'] as const;
export const moduleStatuses = ['disponible', 'en-desarrollo', 'planificado'] as const;

const levels = defineCollection({
  loader: file('src/content/levels.yaml'),
  schema: z.object({
    order: z.number().int().min(0),
    code: z.string(),
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    outcomes: z.array(z.string()).min(1),
  }),
});

const modules = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/modules' }),
  schema: z.object({
    number: z.number().int().min(0),
    level: reference('levels'),
    code: z.string().regex(/^CP-[A-Z]{3}$/, 'Formato: CP-XXX'),
    title: z.string(),
    summary: z.string(),
    objectives: z.array(z.string()).min(1),
    estimatedHours: z.number().positive(),
    status: z.enum(moduleStatuses).default('planificado'),
    tags: z.array(z.string()).default([]),
  }),
});

const hint = z.strictObject({
  text: z.string(),
  /** Puntos que cuesta desbloquear la pista. */
  cost: z.number().int().min(0).default(0),
});

/** strictObject: cualquier campo desconocido (p. ej. `answer:` en claro) hace fallar el build. */
const question = z.strictObject({
  id: slugId,
  prompt: z.string(),
  answerHash: sha256,
  /** Pista de formato al estilo "***" o "FLAG{...}". */
  format: z.string().optional(),
  caseSensitive: z.boolean().default(false),
  /** `flag`: reto final con formato tipo FLAG{...}; se muestra destacado. */
  kind: z.enum(['pregunta', 'flag']).default('pregunta'),
  points: z.number().int().min(0).default(10),
  hints: z.array(hint).default([]),
  /** Explicación que se muestra tras responder correctamente. */
  explanation: z.string().optional(),
});

const task = z.strictObject({
  id: slugId,
  title: z.string(),
  questions: z.array(question).default([]),
});

const rooms = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/rooms' }),
  schema: z
    .object({
      title: z.string(),
      code: z.string().regex(/^CP-[A-Z]{3}-\d{3}$/, 'Formato: CP-XXX-000'),
      module: reference('modules'),
      order: z.number().int().min(0),
      summary: z.string(),
      difficulty: z.enum(difficulties),
      estimatedMinutes: z.number().int().positive(),
      objectives: z.array(z.string()).min(1),
      prerequisites: z.array(z.string()).default([]),
      tags: z.array(z.string()).default([]),
      lab: z
        .object({
          id: z.string(),
          kind: z.enum(['terminal', 'web', 'maquina-real']),
          description: z.string().optional(),
        })
        .optional(),
      tasks: z.array(task).min(1),
      draft: z.boolean().default(false),
    })
    .superRefine((room, ctx) => {
      const taskIds = new Set<string>();
      for (const t of room.tasks) {
        if (taskIds.has(t.id)) ctx.addIssue({ code: 'custom', message: `Tarea duplicada: ${t.id}` });
        taskIds.add(t.id);
        const qIds = new Set<string>();
        for (const q of t.questions) {
          if (qIds.has(q.id)) ctx.addIssue({ code: 'custom', message: `Pregunta duplicada: ${t.id}/${q.id}` });
          qIds.add(q.id);
        }
      }
    }),
});

export const toolCategories = {
  osint: 'OSINT',
  reconocimiento: 'Reconocimiento y escaneo',
  web: 'Aplicaciones web',
  explotacion: 'Explotación',
  'post-explotacion': 'Post-explotación y privesc',
  'active-directory': 'Active Directory',
  contrasenas: 'Contraseñas y criptografía',
  redes: 'Redes y tráfico',
  inalambricas: 'Inalámbricas',
  forense: 'Forense y malware',
  defensa: 'Defensa y detección',
  utilidades: 'Utilidades',
} as const;

export const toolTiers = ['dominio', 'competencia', 'catalogo'] as const;

const tools = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/tools' }),
  schema: z.strictObject({
    name: z.string(),
    category: z.enum(Object.keys(toolCategories) as [keyof typeof toolCategories]),
    tier: z.enum(toolTiers),
    summary: z.string(),
    description: z.string().optional(),
    website: z.url(),
    license: z.string().optional(),
    /** Instalación por plataforma: comandos o una indicación breve. */
    install: z.strictObject({
      kali: z.string().optional(),
      arch: z.string().optional(),
      windows: z.string().optional(),
      macos: z.string().optional(),
      multiplataforma: z.string().optional(),
    }),
    /** Para qué se usa en un trabajo profesional (descriptivo, sin comandos de ataque). */
    useCases: z.array(z.string()).default([]),
    /** Documentación oficial: manual, guía o PDF del proyecto. */
    docs: z
      .array(z.strictObject({ label: z.string(), url: z.url(), kind: z.enum(['manual', 'pdf', 'guia', 'curso']) }))
      .min(1),
    /** Cómo lo detecta o mitiga el Blue Team. */
    detection: z.string().optional(),
    alternatives: z.array(z.string()).default([]),
    modules: z.array(reference('modules')).default([]),
    tags: z.array(z.string()).default([]),
  }),
});

const glossary = defineCollection({
  loader: file('src/content/glossary.yaml'),
  schema: z.object({
    term: z.string(),
    definition: z.string(),
    category: z.string(),
    aliases: z.array(z.string()).default([]),
    related: z.array(z.string()).default([]),
  }),
});

const cheatsheets = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/cheatsheets' }),
  schema: z.strictObject({
    title: z.string(),
    summary: z.string(),
    order: z.number().int(),
    tool: reference('tools').optional(),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { levels, modules, rooms, tools, glossary, cheatsheets };
