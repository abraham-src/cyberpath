"""Genera el material de análisis defensivo del módulo CP-WAP.

- terminal/ejercicios/registros/tienda-access.log: registro de acceso de la tienda (formato combinado)
  con tráfico normal y varios intentos de ataque que el alumno debe detectar.
- terminal/ejercicios/revision/: fragmentos de código para revisión de seguridad.

Determinista: la misma semilla produce siempre los mismos archivos.
Uso: python generar_ejercicios_web.py
"""

from __future__ import annotations

import random
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import quote

BASE = Path(__file__).resolve().parent / "terminal" / "ejercicios"
rnd = random.Random(2026_11_14)

INICIO = datetime(2026, 11, 14, 8, 0, 0)
NAVEGADORES = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
    "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
]
RUTAS_NORMALES = [
    ("GET", "/", 200, 2140),
    ("GET", "/static/estilo.css", 200, 1180),
    ("GET", "/static/app.js", 200, 1630),
    ("GET", "/api/v1/productos", 200, 1420),
    ("GET", "/buscar?q=router", 200, 880),
    ("GET", "/buscar?q=switch", 200, 860),
    ("GET", "/buscar?q=camara", 200, 640),
    ("GET", "/perfil", 200, 310),
    ("GET", "/favicon.ico", 404, 0),
]

lineas: list[tuple[datetime, str]] = []


def registrar(cuando: datetime, ip: str, metodo: str, ruta: str, estado: int, tam: int, ua: str) -> None:
    fecha = cuando.strftime("%d/Nov/%Y:%H:%M:%S -0600")
    lineas.append((cuando, f'{ip} - - [{fecha}] "{metodo} {ruta} HTTP/1.1" {estado} {tam} "-" "{ua}"'))


# Tráfico normal: 640 peticiones de 60 clientes a lo largo del día
clientes = [f"10.20.{rnd.randint(0, 3)}.{rnd.randint(2, 254)}" for _ in range(60)]
for _ in range(640):
    metodo, ruta, estado, tam = rnd.choice(RUTAS_NORMALES)
    pid = rnd.randint(1, 10)
    if rnd.random() < 0.15:
        ruta, estado, tam = f"/api/v1/productos/{pid}", 200, 160
    cuando = INICIO + timedelta(seconds=rnd.randint(0, 11 * 3600))
    registrar(cuando, rnd.choice(clientes), metodo, ruta, estado, tam, rnd.choice(NAVEGADORES))

# Intentos de inyección SQL en el buscador (198.51.100.23, herramienta automática)
SQLI = [
    "' OR '1'='1",
    "' OR 1=1-- -",
    "router' UNION SELECT NULL-- -",
    "router' UNION SELECT NULL,NULL-- -",
    "router' UNION SELECT usuario,hash_clave FROM usuarios-- -",
    "1' AND SLEEP(5)-- -",
    "router' AND '1'='2",
    "router'",
    "router\"",
]
t = INICIO + timedelta(hours=3, minutes=12)
for i in range(37):
    carga = SQLI[i % len(SQLI)]
    t += timedelta(seconds=rnd.randint(1, 4))
    registrar(t, "198.51.100.23", "GET", "/buscar?q=" + quote(carga, safe=""), 400 if i % 3 else 200, 120, "sqlmap/1.8.11#stable (https://sqlmap.org)")

# Intentos de XSS reflejado (203.0.113.77)
XSS = [
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    "<svg onload=alert(document.domain)>",
    "\"><script>alert(1)</script>",
    "javascript:alert(1)",
]
t = INICIO + timedelta(hours=5, minutes=40)
for i in range(22):
    t += timedelta(seconds=rnd.randint(5, 30))
    registrar(t, "203.0.113.77", "GET", "/buscar?q=" + quote(XSS[i % len(XSS)], safe=""), 200, 900, NAVEGADORES[2])

# SSRF: el mismo atacante prueba la función de vista previa contra la red interna y la nube
SSRF = [
    "http://127.0.0.1:8080/admin",
    "http://localhost:22",
    "http://169.254.169.254/latest/meta-data/",
    "http://169.254.169.254/latest/meta-data/iam/security-credentials/",
    "http://10.20.0.1/",
]
t = INICIO + timedelta(hours=6, minutes=5)
for url in SSRF:
    t += timedelta(seconds=rnd.randint(20, 60))
    registrar(t, "203.0.113.77", "GET", "/api/v1/vista-previa?url=" + quote(url, safe=""), 403, 60, NAVEGADORES[2])

# Recorrido de directorios (203.0.113.9)
TRAVERSAL = ["../../etc/passwd", "..%2f..%2fetc%2fpasswd", "....//....//etc/passwd", "../../../../windows/win.ini"]
t = INICIO + timedelta(hours=2, minutes=30)
for i in range(12):
    t += timedelta(seconds=rnd.randint(2, 8))
    registrar(t, "203.0.113.9", "GET", "/static/" + TRAVERSAL[i % len(TRAVERSAL)], 404, 0, "curl/8.5.0")

# IDOR / BOLA: un cliente autenticado recorre pedidos ajenos (192.0.2.150)
t = INICIO + timedelta(hours=7, minutes=20)
for pedido in range(1001, 1181):
    t += timedelta(seconds=1)
    registrar(t, "192.0.2.150", "GET", f"/api/v1/pedidos/{pedido}", 200, 210, "python-requests/2.32.3")

# Fuerza bruta contra /login (192.0.2.201): 250 fallos y un acierto
t = INICIO + timedelta(hours=9, minutes=2)
for _ in range(250):
    t += timedelta(seconds=rnd.randint(1, 2))
    registrar(t, "192.0.2.201", "POST", "/login", 401, 52, "python-requests/2.32.3")
t += timedelta(seconds=1)
registrar(t, "192.0.2.201", "POST", "/login", 302, 0, "python-requests/2.32.3")
EXITO = t
t += timedelta(seconds=2)
registrar(t, "192.0.2.201", "GET", "/perfil", 200, 310, "python-requests/2.32.3")

lineas.sort(key=lambda par: par[0])
(BASE / "registros").mkdir(parents=True, exist_ok=True)
(BASE / "registros" / "tienda-access.log").write_text("\n".join(l for _, l in lineas) + "\n", encoding="utf-8")

# ── Código para revisión ─────────────────────────────────────────────────────
REVISION = {
    "modulo1.py": '''\
# Devuelve un producto por su identificador
def obtener_producto(con, ident):
    return con.execute("SELECT * FROM productos WHERE id = ?", (int(ident),)).fetchone()
''',
    "modulo2.py": '''\
# Búsqueda de productos por nombre
def buscar(con, texto):
    consulta = f"SELECT * FROM productos WHERE nombre LIKE '%{texto}%'"
    return con.execute(consulta).fetchall()
''',
    "modulo3.py": '''\
import os

# Diagnóstico: comprueba si un equipo responde
def diagnostico(equipo):
    return os.system("ping -c 1 " + equipo)
''',
    "modulo4.js": '''\
// Muestra los comentarios de un producto
function mostrarComentarios(comentarios) {
  const lista = document.getElementById('comentarios');
  for (const c of comentarios) {
    lista.innerHTML += '<li>' + c.autor + ': ' + c.texto + '</li>';
  }
}
''',
    "modulo5.py": '''\
# Devuelve un pedido; el usuario ya está autenticado
def ver_pedido(con, usuario_actual, pedido_id):
    return con.execute("SELECT * FROM pedidos WHERE id = ?", (pedido_id,)).fetchone()
''',
    "modulo6.py": '''\
import urllib.request

# Vista previa de un enlace que pega el usuario
def vista_previa(url):
    with urllib.request.urlopen(url, timeout=5) as r:
        return r.read(2048)
''',
    "modulo7.py": '''\
import hashlib

# Guarda la contraseña de un usuario nuevo
def guardar_clave(con, usuario, clave):
    resumen = hashlib.md5(clave.encode()).hexdigest()
    con.execute("UPDATE usuarios SET hash_clave = ? WHERE usuario = ?", (resumen, usuario))
''',
}
(BASE / "revision").mkdir(parents=True, exist_ok=True)
for nombre, codigo in REVISION.items():
    (BASE / "revision" / nombre).write_text(codigo, encoding="utf-8")

print(f"{len(lineas)} líneas de registro; inicio de sesión forzado a las {EXITO:%H:%M:%S}")
