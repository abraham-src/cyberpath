import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { isValidLabId } from './security.ts';

/** Definición de un laboratorio: labs/<id>/lab.yml */
export const labSchema = z.strictObject({
  id: z.string().refine(isValidLabId, 'id inválido'),
  title: z.string(),
  description: z.string().optional(),
  /** Servicio de docker compose al que se conecta la terminal. Sin él, el laboratorio solo ofrece apps web. */
  shellService: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  /** Aplicaciones web del laboratorio, publicadas solo en la interfaz local. */
  apps: z
    .array(
      z.strictObject({
        label: z.string().min(1).max(60),
        url: z
          .string()
          .regex(/^http:\/\/127\.0\.0\.1:\d{2,5}\/[\w\-./?=&#%]*$/, 'la URL debe ser http://127.0.0.1:PUERTO/'),
      }),
    )
    .max(4)
    .default([]),
  shell: z.array(z.string()).min(1).default(['/bin/bash', '-l']),
  user: z.string().default('alumno'),
  /** Minutos de inactividad tras los que el laboratorio se apaga solo. */
  ttlMinutes: z.number().int().min(5).max(480).default(60),
});

export type LabDefinition = z.infer<typeof labSchema> & { dir: string; composeFile: string };

export function loadCatalog(labsDir: string): Map<string, LabDefinition> {
  const labs = new Map<string, LabDefinition>();
  if (!existsSync(labsDir)) return labs;

  for (const entry of readdirSync(labsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(labsDir, entry.name);
    const manifest = join(dir, 'lab.yml');
    const composeFile = join(dir, 'compose.yml');
    if (!existsSync(manifest) || !existsSync(composeFile)) continue;

    const parsed = labSchema.safeParse(parse(readFileSync(manifest, 'utf8')));
    if (!parsed.success) {
      console.warn(`[catálogo] ${manifest} no es válido y se ignora: ${parsed.error.issues[0]?.message}`);
      continue;
    }
    if (parsed.data.id !== entry.name) {
      console.warn(`[catálogo] el id de ${manifest} debe coincidir con el nombre de su carpeta; se ignora.`);
      continue;
    }
    labs.set(parsed.data.id, { ...parsed.data, dir, composeFile });
  }
  return labs;
}
