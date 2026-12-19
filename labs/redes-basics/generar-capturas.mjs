// Genera de forma determinista las capturas .pcap del laboratorio de redes.
// Uso: node labs/redes-basics/generar-capturas.mjs
// Todo el tráfico es ficticio y usa direcciones privadas de laboratorio.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(import.meta.dirname, 'terminal', 'ejercicios', 'capturas');
mkdirSync(dir, { recursive: true });

const mac = (s) => Buffer.from(s.split(':').map((h) => parseInt(h, 16)));
const ip4 = (s) => Buffer.from(s.split('.').map(Number));
const u16 = (n) => Buffer.from([(n >> 8) & 0xff, n & 0xff]);
const u32 = (n) => Buffer.from([(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]);

function checksum(buf) {
  let sum = 0;
  for (let i = 0; i < buf.length; i += 2) sum += (buf[i] << 8) + (i + 1 < buf.length ? buf[i + 1] : 0);
  while (sum >> 16) sum = (sum & 0xffff) + (sum >> 16);
  return ~sum & 0xffff;
}

const hosts = {};
const host = (name, ip, m) => (hosts[name] = { ip, mac: m });
let ipId = 1000;

function ipPacket(src, dst, proto, payload) {
  const hdr = Buffer.concat([
    Buffer.from([0x45, 0]),
    u16(20 + payload.length),
    u16(ipId++),
    u16(0x4000),
    Buffer.from([64, proto]),
    u16(0),
    ip4(src.ip),
    ip4(dst.ip),
  ]);
  hdr.writeUInt16BE(checksum(hdr), 10);
  return Buffer.concat([dst.mac, src.mac, u16(0x0800), hdr, payload]);
}

function l4checksum(src, dst, proto, seg) {
  return checksum(Buffer.concat([ip4(src.ip), ip4(dst.ip), Buffer.from([0, proto]), u16(seg.length), seg]));
}

function udp(src, dst, sport, dport, data) {
  const seg = Buffer.concat([u16(sport), u16(dport), u16(8 + data.length), u16(0), data]);
  seg.writeUInt16BE(l4checksum(src, dst, 17, seg), 6);
  return ipPacket(src, dst, 17, seg);
}

const F = { FIN: 1, SYN: 2, RST: 4, PSH: 8, ACK: 16 };
function tcp(src, dst, sport, dport, seq, ack, flags, data = Buffer.alloc(0)) {
  const seg = Buffer.concat([
    u16(sport),
    u16(dport),
    u32(seq),
    u32(ack),
    Buffer.from([0x50, flags]),
    u16(64240),
    u16(0),
    u16(0),
    data,
  ]);
  seg.writeUInt16BE(l4checksum(src, dst, 6, seg), 16);
  return ipPacket(src, dst, 6, seg);
}

function dnsName(name) {
  return Buffer.concat([
    ...name.split('.').map((l) => Buffer.concat([Buffer.from([l.length]), Buffer.from(l)])),
    Buffer.from([0]),
  ]);
}
function dnsQuery(id, name) {
  return Buffer.concat([u16(id), u16(0x0100), u16(1), u16(0), u16(0), u16(0), dnsName(name), u16(1), u16(1)]);
}
function dnsAnswer(id, name, ip) {
  return Buffer.concat([
    u16(id),
    u16(0x8180),
    u16(1),
    u16(1),
    u16(0),
    u16(0),
    dnsName(name),
    u16(1),
    u16(1),
    u16(0xc00c),
    u16(1),
    u16(1),
    u32(300),
    u16(4),
    ip4(ip),
  ]);
}

function writePcap(file, packets) {
  const header = Buffer.alloc(24);
  header.writeUInt32LE(0xa1b2c3d4, 0);
  header.writeUInt16LE(2, 4);
  header.writeUInt16LE(4, 6);
  header.writeUInt32LE(65535, 16);
  header.writeUInt32LE(1, 20); // Ethernet
  const parts = [header];
  for (const { t, data } of packets) {
    const rec = Buffer.alloc(16);
    rec.writeUInt32LE(Math.floor(t), 0);
    rec.writeUInt32LE(Math.round((t % 1) * 1e6), 4);
    rec.writeUInt32LE(data.length, 8);
    rec.writeUInt32LE(data.length, 12);
    parts.push(rec, data);
  }
  writeFileSync(join(dir, file), Buffer.concat(parts));
}

// ── Captura 1: inicio de sesión en una web sin cifrar ────────────────────────
const t0 = Date.UTC(2026, 11, 18, 15, 42, 7) / 1000; // 18 dic 2026 09:42:07 (UTC-6)
const pc = host('pc', '10.0.0.15', mac('02:00:00:00:00:15'));
const dns = host('dns', '10.0.0.53', mac('02:00:00:00:00:53'));
const srv = host('srv', '10.0.0.80', mac('02:00:00:00:00:80'));
const p1 = [];
let t = t0;
const add = (list, data, dt = 0.004) => list.push({ t: (t += dt), data });

add(p1, udp(pc, dns, 53124, 53, dnsQuery(0x2a1f, 'intranet.empresa.lab')));
add(p1, udp(dns, pc, 53, 53124, dnsAnswer(0x2a1f, 'intranet.empresa.lab', '10.0.0.80')), 0.002);
let cs = 1000,
  ss = 5000;
const cp = 51515;
add(p1, tcp(pc, srv, cp, 80, cs, 0, F.SYN));
add(p1, tcp(srv, pc, 80, cp, ss, cs + 1, F.SYN | F.ACK), 0.001);
add(p1, tcp(pc, srv, cp, 80, cs + 1, ss + 1, F.ACK), 0.001);
const body = 'usuario=jlopez&clave=Verano2026%21';
const req = Buffer.from(
  'POST /login HTTP/1.1\r\nHost: intranet.empresa.lab\r\nUser-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)\r\n' +
    `Content-Type: application/x-www-form-urlencoded\r\nContent-Length: ${body.length}\r\n\r\n${body}`,
);
add(p1, tcp(pc, srv, cp, 80, cs + 1, ss + 1, F.PSH | F.ACK, req), 0.01);
const res = Buffer.from(
  'HTTP/1.1 302 Found\r\nServer: Apache/2.4.41 (Ubuntu)\r\nLocation: /panel\r\n' +
    'Set-Cookie: sesion=8f2c1e9a7b; Path=/\r\nContent-Length: 0\r\n\r\n',
);
add(p1, tcp(srv, pc, 80, cp, ss + 1, cs + 1 + req.length, F.PSH | F.ACK, res), 0.02);
add(p1, tcp(pc, srv, cp, 80, cs + 1 + req.length, ss + 1 + res.length, F.ACK), 0.001);
add(p1, tcp(pc, srv, cp, 80, cs + 1 + req.length, ss + 1 + res.length, F.FIN | F.ACK), 0.3);
add(p1, tcp(srv, pc, 80, cp, ss + 1 + res.length, cs + 2 + req.length, F.FIN | F.ACK), 0.001);
add(p1, tcp(pc, srv, cp, 80, cs + 2 + req.length, ss + 2 + res.length, F.ACK), 0.001);
writePcap('login-http.pcap', p1);

// ── Captura 2: un escaneo de puertos contra un servidor ──────────────────────
const atk = host('atk', '10.0.0.66', mac('02:00:00:00:00:66'));
const target = host('target', '10.0.0.80', mac('02:00:00:00:00:80'));
const open = new Set([22, 80, 443, 3306]);
const ports = [21, 22, 23, 25, 53, 80, 110, 135, 139, 143, 443, 445, 993, 995, 1433, 3306, 3389, 5432, 5900, 8080];
const p2 = [];
t = t0 + 3600;
for (const [i, port] of ports.entries()) {
  const sp = 40000 + i;
  add(p2, tcp(atk, target, sp, port, 7000 + i, 0, F.SYN), 0.003);
  if (open.has(port)) {
    add(p2, tcp(target, atk, port, sp, 9000 + i, 7001 + i, F.SYN | F.ACK), 0.0005);
    add(p2, tcp(atk, target, sp, port, 7001 + i, 0, F.RST), 0.0003);
  } else {
    add(p2, tcp(target, atk, port, sp, 0, 7001 + i, F.RST | F.ACK), 0.0005);
  }
}
writePcap('escaneo.pcap', p2);

console.log('Capturas generadas en', dir);
