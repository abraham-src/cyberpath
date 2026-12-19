"""Tienda de laboratorio de CyberPath: una aplicación web pequeña y correcta para aprender cómo funciona la web.

Solo usa la biblioteca estándar. Escucha en el puerto 8080 de la red interna del laboratorio.
Las consultas SQL son parametrizadas y las contraseñas se guardan con PBKDF2 y sal.
"""

import base64
import hashlib
import hmac
import json
import secrets
import sqlite3
import time
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

BASE = Path(__file__).parent
SECRETO_JWT = secrets.token_bytes(32)
SESIONES: dict[str, str] = {}
CREADOS: list[dict] = []

CABECERAS_SEGURIDAD = {
    "Content-Security-Policy": "default-src 'self'; script-src 'self'; frame-ancestors 'none'",
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
}

INICIO = """<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>Tienda CyberPath Lab</title>
    <link rel="stylesheet" href="/static/estilo.css" />
  </head>
  <body>
    <h1>Tienda CyberPath Lab</h1>
    <p id="saludo">Bienvenido. Inicia sesión para ver tu perfil.</p>
    <!-- TODO: retirar antes de producción. Bandera de revisión: CP{l33_3l_c0d1g0_fu3nt3} -->
    <form method="post" action="/login">
      <input name="usuario" placeholder="usuario" />
      <input name="clave" type="password" placeholder="contraseña" />
      <button>Entrar</button>
    </form>
    <ul id="productos"></ul>
    <script src="/static/app.js"></script>
  </body>
</html>
"""


def bd() -> sqlite3.Connection:
    con = sqlite3.connect(f"file:{BASE / 'tienda.db'}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    return con


def verificar(usuario: str, clave: str) -> sqlite3.Row | None:
    with bd() as con:
        fila = con.execute("SELECT * FROM usuarios WHERE usuario = ?", (usuario,)).fetchone()
    if fila is None:
        return None
    calculado = hashlib.pbkdf2_hmac("sha256", clave.encode(), bytes.fromhex(fila["sal"]), 200_000).hex()
    return fila if hmac.compare_digest(calculado, fila["hash_clave"]) else None


def b64url(datos: bytes) -> str:
    return base64.urlsafe_b64encode(datos).rstrip(b"=").decode()


def crear_jwt(usuario: str, rol: str) -> str:
    cabecera = b64url(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
    carga = b64url(json.dumps({"sub": usuario, "rol": rol, "iat": int(time.time()), "exp": int(time.time()) + 3600}).encode())
    firma = b64url(hmac.new(SECRETO_JWT, f"{cabecera}.{carga}".encode(), hashlib.sha256).digest())
    return f"{cabecera}.{carga}.{firma}"


def validar_jwt(token: str) -> dict | None:
    try:
        cabecera, carga, firma = token.split(".")
        esperada = b64url(hmac.new(SECRETO_JWT, f"{cabecera}.{carga}".encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(firma, esperada):
            return None
        datos = json.loads(base64.urlsafe_b64decode(carga + "=" * (-len(carga) % 4)))
        return datos if datos["exp"] > time.time() else None
    except (ValueError, KeyError):
        return None


class Tienda(BaseHTTPRequestHandler):
    server_version = "TiendaLab/1.0"
    sys_version = ""

    def responder(self, estado: int, cuerpo: bytes | str | dict | list, tipo: str = "application/json", extra: dict | None = None):
        if isinstance(cuerpo, (dict, list)):
            cuerpo = json.dumps(cuerpo, ensure_ascii=False)
        datos = cuerpo.encode() if isinstance(cuerpo, str) else cuerpo
        self.send_response(estado)
        self.send_header("Content-Type", f"{tipo}; charset=utf-8")
        self.send_header("Content-Length", str(len(datos)))
        for k, v in {**CABECERAS_SEGURIDAD, **(extra or {})}.items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(datos)

    def cuerpo(self) -> bytes:
        return self.rfile.read(min(int(self.headers.get("Content-Length", 0)), 10_000))

    def usuario_sesion(self) -> str | None:
        cookie = SimpleCookie(self.headers.get("Cookie", ""))
        return SESIONES.get(cookie["sesion"].value) if "sesion" in cookie else None

    def do_HEAD(self):  # noqa: N802
        self.do_GET()

    def do_GET(self):  # noqa: N802
        ruta = urlparse(self.path).path
        if ruta == "/":
            return self.responder(200, INICIO, "text/html")
        if ruta.startswith("/static/") and (BASE / ruta.lstrip("/")).resolve().parent == (BASE / "static").resolve():
            archivo = BASE / ruta.lstrip("/")
            if archivo.is_file():
                tipo = "text/css" if archivo.suffix == ".css" else "text/javascript"
                return self.responder(200, archivo.read_bytes(), tipo)
        if ruta == "/perfil":
            usuario = self.usuario_sesion()
            if usuario is None:
                return self.responder(401, {"error": "inicia sesión primero"})
            return self.responder(200, {"usuario": usuario, "mensaje": "Sesión válida.", "bandera": "CP{l4s_c00k13s_gu4rd4n_l4_s3s10n}"})
        if ruta == "/api/v1/productos":
            with bd() as con:
                filas = [dict(f) for f in con.execute("SELECT id, nombre, categoria, precio, stock FROM productos ORDER BY id")]
            return self.responder(200, filas + CREADOS)
        if ruta.startswith("/api/v1/productos/"):
            ident = ruta.rsplit("/", 1)[1]
            if not ident.isdigit():
                return self.responder(400, {"error": "el id debe ser numérico"})
            with bd() as con:
                fila = con.execute("SELECT id, nombre, categoria, precio, stock FROM productos WHERE id = ?", (int(ident),)).fetchone()
            return self.responder(200, dict(fila)) if fila else self.responder(404, {"error": "producto no encontrado"})
        if ruta == "/api/v1/yo":
            auth = self.headers.get("Authorization", "")
            datos = validar_jwt(auth.removeprefix("Bearer ")) if auth.startswith("Bearer ") else None
            if datos is None:
                return self.responder(401, {"error": "token ausente, inválido o caducado"}, extra={"WWW-Authenticate": "Bearer"})
            return self.responder(200, {"usuario": datos["sub"], "rol": datos["rol"]})
        return self.responder(404, {"error": "no encontrado"})

    def do_POST(self):  # noqa: N802
        ruta = urlparse(self.path).path
        if ruta == "/login":
            campos = parse_qs(self.cuerpo().decode(errors="replace"))
            fila = verificar(campos.get("usuario", [""])[0], campos.get("clave", [""])[0])
            if fila is None:
                return self.responder(401, {"error": "usuario o contraseña incorrectos"})
            sid = secrets.token_urlsafe(24)
            SESIONES[sid] = fila["usuario"]
            return self.responder(
                302, "", "text/plain", {"Location": "/perfil", "Set-Cookie": f"sesion={sid}; Path=/; HttpOnly; SameSite=Lax"}
            )
        if ruta == "/api/v1/token":
            try:
                datos = json.loads(self.cuerpo())
                fila = verificar(str(datos["usuario"]), str(datos["clave"]))
            except (ValueError, KeyError, TypeError):
                return self.responder(400, {"error": "envía JSON con usuario y clave"})
            if fila is None:
                return self.responder(401, {"error": "usuario o contraseña incorrectos"})
            return self.responder(200, {"token": crear_jwt(fila["usuario"], fila["rol"]), "tipo": "Bearer", "expira_en": 3600})
        if ruta == "/api/v1/productos":
            try:
                datos = json.loads(self.cuerpo())
                nuevo = {"id": 100 + len(CREADOS) + 1, "nombre": str(datos["nombre"]), "categoria": str(datos.get("categoria", "otros")), "precio": int(datos["precio"]), "stock": 0}
            except (ValueError, KeyError, TypeError):
                return self.responder(400, {"error": "faltan nombre o precio"})
            CREADOS.append(nuevo)
            return self.responder(201, nuevo, extra={"Location": f"/api/v1/productos/{nuevo['id']}"})
        return self.responder(405, {"error": "método no permitido"})

    def do_DELETE(self):  # noqa: N802
        return self.responder(405, {"error": "esta API no permite borrar"}, extra={"Allow": "GET, POST"})

    def log_message(self, formato, *args):
        print(f"{self.address_string()} {formato % args}")


if __name__ == "__main__":
    print("Tienda de laboratorio en http://0.0.0.0:8080")
    ThreadingHTTPServer(("0.0.0.0", 8080), Tienda).serve_forever()
