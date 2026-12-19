import { spawn } from 'node:child_process';
import Docker from 'dockerode';
import type { LabDefinition } from './catalog.ts';

export const docker = new Docker();

/** Nombre de proyecto de compose: aísla cada laboratorio y permite encontrar sus contenedores. */
export const projectName = (lab: LabDefinition) => `cyberpath-${lab.id}`;

/** Ejecuta `docker compose` con argumentos fijos (sin shell, sin interpolar entrada del usuario). */
function compose(lab: LabDefinition, args: string[]): Promise<{ code: number; output: string }> {
  return new Promise((resolve) => {
    const child = spawn('docker', ['compose', '-p', projectName(lab), '-f', lab.composeFile, ...args], {
      cwd: lab.dir,
      shell: false,
      windowsHide: true,
    });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('error', (e) => resolve({ code: 1, output: String(e) }));
    child.on('close', (code) => resolve({ code: code ?? 1, output }));
  });
}

export async function dockerAvailable(): Promise<boolean> {
  try {
    await docker.ping();
    return true;
  } catch {
    return false;
  }
}

export const startLab = (lab: LabDefinition) => compose(lab, ['up', '-d', '--build', '--wait']);
export const stopLab = (lab: LabDefinition) => compose(lab, ['down', '-v', '--remove-orphans']);

export async function findShellContainer(lab: LabDefinition) {
  if (!lab.shellService) return null;
  const [info] = await docker.listContainers({
    filters: {
      label: [`com.docker.compose.project=${projectName(lab)}`, `com.docker.compose.service=${lab.shellService}`],
      status: ['running'],
    },
  });
  return info ? docker.getContainer(info.Id) : null;
}

export async function labRunning(lab: LabDefinition): Promise<boolean> {
  if (lab.shellService) return (await findShellContainer(lab)) !== null;
  const running = await docker.listContainers({
    filters: { label: [`com.docker.compose.project=${projectName(lab)}`], status: ['running'] },
  });
  return running.length > 0;
}
