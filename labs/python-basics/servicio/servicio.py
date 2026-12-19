"""Servicio de práctica del laboratorio de Python (solo red interna del laboratorio).

Puertos:
  2222  imita el saludo de un servidor SSH y cierra
  8000  API HTTP de inventario (JSON)
  9000  servicio de texto: saluda, responde a comandos y repite en mayúsculas
"""

import asyncio
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

EQUIPOS = [
    {"hostname": "srv-web-01", "ip": "10.10.1.10", "so": "Ubuntu 24.04", "parcheado": True},
    {"hostname": "srv-web-02", "ip": "10.10.1.11", "so": "Ubuntu 22.04", "parcheado": False},
    {"hostname": "srv-bd-01", "ip": "10.10.2.20", "so": "Debian 12", "parcheado": True},
    {"hostname": "dc-01", "ip": "10.10.0.5", "so": "Windows Server 2022", "parcheado": False},
    {"hostname": "pc-ventas-07", "ip": "10.10.5.37", "so": "Windows 11", "parcheado": True},
    {"hostname": "pc-rrhh-02", "ip": "10.10.6.12", "so": "Windows 10", "parcheado": False},
    {"hostname": "fw-perimetral", "ip": "10.10.0.1", "so": "FortiOS 7.4", "parcheado": True},
    {"hostname": "nas-respaldos", "ip": "10.10.3.40", "so": "TrueNAS 24", "parcheado": False},
]


class Api(BaseHTTPRequestHandler):
    server_version = "InventarioAPI/1.3"
    sys_version = ""

    def _json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):  # noqa: N802 (nombre impuesto por http.server)
        if self.path == "/api/estado":
            self._json(200, {"servicio": "inventario", "version": "1.3.0", "equipos": len(EQUIPOS)})
        elif self.path == "/api/equipos":
            self._json(200, EQUIPOS)
        else:
            self._json(404, {"error": "no encontrado"})

    def log_message(self, *args):
        pass


async def texto(reader, writer):
    writer.write(b"CyberPath-Servicio v1.3 listo. Comandos: HOLA, HORA, SALIR\n")
    await writer.drain()
    while line := await reader.readline():
        cmd = line.decode(errors="replace").strip()
        if cmd.upper() == "SALIR":
            break
        if cmd.upper() == "HOLA":
            respuesta = "HOLA, ALUMNO. Tu bandera: CP{s0ck3ts_d3sd3_c3r0}"
        elif cmd.upper() == "HORA":
            respuesta = "Esta es una red de laboratorio: aquí siempre son las 09:00."
        else:
            respuesta = cmd.upper()
        writer.write(respuesta.encode() + b"\n")
        await writer.drain()
    writer.close()


async def ssh_falso(reader, writer):
    writer.write(b"SSH-2.0-OpenSSH_9.2p1 Debian-2+deb12u3\r\n")
    await writer.drain()
    writer.close()


async def main():
    Thread(target=ThreadingHTTPServer(("0.0.0.0", 8000), Api).serve_forever, daemon=True).start()
    servidores = [await asyncio.start_server(texto, "0.0.0.0", 9000), await asyncio.start_server(ssh_falso, "0.0.0.0", 2222)]
    print("servicio listo en 2222, 8000 y 9000")
    await asyncio.gather(*(s.serve_forever() for s in servidores))


if __name__ == "__main__":
    asyncio.run(main())
