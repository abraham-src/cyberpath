// Genera de forma determinista los archivos de práctica del laboratorio linux-basics.
// Uso: node labs/linux-basics/generar-ejercicios.mjs
// Los datos son ficticios. Las IP usan los rangos reservados para documentación (RFC 5737).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';

const base = join(import.meta.dirname, 'ejercicios');
const out = (rel, data) => {
  const p = join(base, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, data);
};

// Generador pseudoaleatorio con semilla fija: mismos archivos en cada ejecución.
let seed = 20261219;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const int = (min, max) => min + Math.floor(rnd() * (max - min + 1));
const pad = (n, w = 2) => String(n).padStart(w, '0');

// ── organiza/: carpeta desordenada (CP-LNX-102) ───────────────────────────────
const organiza = [
  'vacaciones_playa.jpg',
  'informe_trimestral.pdf',
  'servidor-web.log',
  'lista_compras.txt',
  'foto_perfil.jpg',
  'contrato_proveedor.pdf',
  'backup.log',
  'ideas.txt',
  'firewall.log',
  'presentacion.pdf',
  'captura_error.jpg',
  'pendientes.txt',
  'sistema.log',
  'factura_marzo.pdf',
  'cumpleanos.jpg',
  'vpn.log',
  'recetas.txt',
];
for (const f of organiza) out(`organiza/${f}`, `Archivo de práctica: ${f}\n`);

// ── permisos/ (CP-LNX-103) ───────────────────────────────────────────────────
out('permisos/informe.txt', 'Informe interno. Revisa sus permisos con: ls -l informe.txt\n');
out(
  'permisos/bloqueado.txt',
  'Lo lograste: como propietario puedes cambiar los permisos de tus archivos.\n\nBandera: CP{chm0d_d4_y_qu1t4_p3rm1s0s}\n',
);
out('permisos/LEEME.txt', 'bloqueado.txt tiene permisos 000: nadie puede leerlo... ¿o sí puede su propietario?\n');

// ── registros/access.log (CP-LNX-104) ────────────────────────────────────────
const paths = [
  '/',
  '/index.html',
  '/productos',
  '/contacto',
  '/login',
  '/api/productos',
  '/img/logo.png',
  '/css/main.css',
];
const uas = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) Safari/605.1.15',
  'Mozilla/5.0 (X11; Linux x86_64) Firefox/141.0',
];
const clients = ['192.0.2.10', '192.0.2.24', '198.51.100.7', '198.51.100.33', '203.0.113.15'];
const access = [];
for (let i = 0; i < 400; i++) {
  const ip = pick(clients);
  let path = pick(paths);
  let status = rnd() < 0.9 ? 200 : 304;
  if (rnd() < 0.05) [path, status] = ['/pagina-antigua', 404];
  const t = `19/Dec/2026:${pad(8 + Math.floor(i / 60))}:${pad(i % 60)}:${pad(int(0, 59))} -0600`;
  access.push(`${ip} - - [${t}] "GET ${path} HTTP/1.1" ${status} ${int(300, 9000)} "-" "${pick(uas)}"`);
}
// Un escáner automatizado busca archivos sensibles desde una sola IP.
const probes = [
  '/.env',
  '/.git/config',
  '/backup.zip',
  '/wp-login.php',
  '/admin',
  '/phpmyadmin',
  '/config.php',
  '/server-status',
];
for (let i = 0; i < 48; i++) {
  const t = `19/Dec/2026:11:${pad(10 + Math.floor(i / 4))}:${pad((i * 7) % 60)} -0600`;
  access.splice(
    260 + i * 2,
    0,
    `203.0.113.66 - - [${t}] "GET ${probes[i % probes.length]} HTTP/1.1" 404 153 "-" "EscanerMasivo/2.1"`,
  );
}
out('registros/access.log', access.join('\n') + '\n');

// ── datos/empleados.csv (CP-LNX-104) ─────────────────────────────────────────
const nombres = [
  'Ana',
  'Luis',
  'María',
  'Jorge',
  'Sofía',
  'Carlos',
  'Lucía',
  'Pedro',
  'Elena',
  'Diego',
  'Paula',
  'Andrés',
];
const apellidos = [
  'García',
  'López',
  'Martínez',
  'Hernández',
  'Pérez',
  'Sánchez',
  'Ramírez',
  'Torres',
  'Flores',
  'Rivera',
];
const deptos = ['Ventas', 'TI', 'Finanzas', 'Recursos Humanos', 'Operaciones', 'TI', 'Ventas', 'TI'];
const emp = ['id,nombre,apellido,departamento,ciudad,antiguedad'];
for (let i = 1; i <= 60; i++)
  emp.push(
    [
      i,
      pick(nombres),
      pick(apellidos),
      pick(deptos),
      pick(['CDMX', 'Monterrey', 'Guadalajara', 'Puebla']),
      int(0, 15),
    ].join(','),
  );
out('datos/empleados.csv', emp.join('\n') + '\n');

// ── registros/auth.log (CP-LNX-106) ──────────────────────────────────────────
const auth = [];
let sec = 0;
const stamp = () => {
  sec += int(1, 40);
  const h = 2 + Math.floor(sec / 3600);
  return `Dec 19 ${pad(h)}:${pad(Math.floor((sec % 3600) / 60))}:${pad(sec % 60)}`;
};
const legit = [
  ['ana', '192.0.2.24'],
  ['luis', '198.51.100.7'],
];
let pid = 4100;
for (let i = 0; i < 30; i++) {
  const [u, ip] = pick(legit);
  auth.push(
    `${stamp()} servidor sshd[${pid++}]: Accepted publickey for ${u} from ${ip} port ${int(40000, 60000)} ssh2`,
  );
  if (rnd() < 0.3)
    auth.push(
      `${stamp()} servidor sudo:    ${u} : TTY=pts/0 ; PWD=/home/${u} ; USER=root ; COMMAND=/usr/bin/apt update`,
    );
}
// Ruido: algunos fallos aislados de varias IP.
for (const ip of ['198.51.100.90', '192.0.2.77', '198.51.100.90', '192.0.2.150']) {
  auth.push(
    `${stamp()} servidor sshd[${pid++}]: Failed password for invalid user test from ${ip} port ${int(40000, 60000)} ssh2`,
  );
}
// Ataque de fuerza bruta: 37 fallos y después un acceso con éxito de la misma IP.
const users = ['root', 'admin', 'oracle', 'soporte', 'backup'];
for (let i = 0; i < 37; i++) {
  const u = i < 30 ? pick(users) : 'soporte';
  const inv = u === 'soporte' ? '' : 'invalid user ';
  auth.push(
    `${stamp()} servidor sshd[${pid++}]: Failed password for ${inv}${u} from 203.0.113.45 port ${int(40000, 60000)} ssh2`,
  );
}
auth.push(`${stamp()} servidor sshd[${pid++}]: Accepted password for soporte from 203.0.113.45 port 51234 ssh2`);
auth.push(
  `${stamp()} servidor sudo:  soporte : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/soporte ; USER=root ; COMMAND=/bin/bash`,
);
auth.push(
  `${stamp()} servidor useradd[${pid++}]: new user: name=sistema2, UID=1005, GID=1005, home=/home/sistema2, shell=/bin/bash`,
);
for (let i = 0; i < 10; i++) {
  const [u, ip] = pick(legit);
  auth.push(
    `${stamp()} servidor sshd[${pid++}]: Accepted publickey for ${u} from ${ip} port ${int(40000, 60000)} ssh2`,
  );
}
out('registros/auth.log', auth.join('\n') + '\n');

// ── ventas/ (CP-SCR-101/102) ─────────────────────────────────────────────────
const productos = ['laptop', 'monitor', 'teclado', 'mouse', 'licencia-antivirus', 'switch'];
for (let m = 1; m <= 12; m++) {
  const rows = ['fecha,producto,cantidad,precio_unitario'];
  const n = int(8, 20);
  for (let i = 0; i < n; i++)
    rows.push(
      `2026-${pad(m)}-${pad(int(1, 28))},${pick(productos)},${int(1, 10)},${pick([250, 400, 1200, 3500, 15000])}`,
    );
  out(`ventas/2026-${pad(m)}.csv`, rows.join('\n') + '\n');
}

// ── codificado/ (CP-SYS-102) ─────────────────────────────────────────────────
out(
  'codificado/mensaje.b64',
  Buffer.from('La codificacion no es cifrado: cualquiera puede revertirla.\n').toString('base64') + '\n',
);
out('codificado/mensaje.hex', Buffer.from('CP{h3x_y_b4s364_n0_s0n_c1fr4d0}').toString('hex') + '\n');
out('codificado/binario.txt', '01001000 01101111 01101100 01100001\n');

// ── binarios/ (CP-SYS-104) ───────────────────────────────────────────────────
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const zip = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), Buffer.alloc(60, 0)]);
const elf = Buffer.concat([Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01, 0x01]), Buffer.alloc(57, 0)]);
const pdf = Buffer.from('%PDF-1.7\n% Documento de práctica\n');
out('binarios/foto_vacaciones.jpg', png);
out('binarios/factura.pdf', zip);
out('binarios/manual.pdf', pdf);
out('binarios/actualizacion.txt', elf);
const iso = Buffer.from(Array.from({ length: 4096 }, (_, i) => (i * 31 + 7) % 256));
const isoHash = createHash('sha256').update(iso).digest('hex');
// Hash "oficial" publicado por el proveedor: corresponde al archivo original, no al modificado.
iso[100] ^= 0xff;
out('binarios/instalador.iso', iso);
out('binarios/instalador.iso.sha256', `${isoHash}  instalador.iso\n`);

// ── procesos/ (CP-LNX-105) ───────────────────────────────────────────────────
out(
  'procesos/servicio-falso.sh',
  `#!/bin/bash
# Simula un servicio que se queda en segundo plano.
# Ejecútalo con: ./servicio-falso.sh &
# Cuando reciba la señal de terminación (SIGTERM) mostrará un mensaje.
trap 'echo; echo "$(echo ${Buffer.from('CP{s1gt3rm_3s_l4_s3n4l_p0r_d3f3ct0}').toString('base64')} | base64 -d)"; exit 0' TERM
echo "servicio-falso iniciado con PID $$"
while true; do sleep 1; done
`,
);

console.log('Ejercicios generados en', base);
