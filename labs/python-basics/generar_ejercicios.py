"""Genera de forma determinista los ejercicios del laboratorio de Python.

Uso: python labs/python-basics/generar_ejercicios.py
"""

import csv
import hashlib
import json
import random
from pathlib import Path

base = Path(__file__).parent / "terminal" / "ejercicios"
rnd = random.Random(20261219)


def escribir(ruta: str, contenido: str | bytes) -> None:
    p = base / ruta
    p.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(contenido, bytes):
        p.write_bytes(contenido)
    else:
        p.write_text(contenido, encoding="utf-8", newline="\n")


# 01 · Primeros pasos ─────────────────────────────────────────────────────────
escribir(
    "01-primeros-pasos/hola.py",
    '''nombre = "alumno"
nivel = 1
print(f"Hola, {nombre}. Estás en el nivel {nivel} de Python.")
''',
)
escribir(
    "01-primeros-pasos/misterio.py",
    '''# ¿Qué imprime este programa? Piénsalo antes de ejecutarlo.
a = 17
b = 5
c = a // b + a % b * 2
print(c)
''',
)

# 02 · Control de flujo ───────────────────────────────────────────────────────
palabras = ["sol", "luna", "tigre", "dragon", "verano", "admin", "qwerty", "monterrey", "cafe", "futbol"]
contrasenas = []
for _ in range(200):
    p = rnd.choice(palabras)
    if rnd.random() < 0.6:
        p += str(rnd.randint(0, 2026))
    if rnd.random() < 0.3:
        p = p.capitalize()
    if rnd.random() < 0.25:
        p += rnd.choice("!@#$%&*")
    contrasenas.append(p)
escribir("02-control/contrasenas.txt", "\n".join(contrasenas) + "\n")
escribir(
    "02-control/LEEME.txt",
    """contrasenas.txt contiene 200 contraseñas filtradas de un sistema ficticio.
Escribe un programa que cuente cuántas cumplen esta política:
  - al menos 10 caracteres
  - al menos una mayúscula
  - al menos un dígito
  - al menos un símbolo de !@#$%&*
""",
)

# 03 · Estructuras de datos ───────────────────────────────────────────────────
redes = ["10.10.1.", "10.10.2.", "192.168.0."]
ips = [rnd.choice(redes) + str(rnd.randint(1, 40)) for _ in range(500)]
escribir("03-funciones/ips.txt", "\n".join(ips) + "\n")

# 04 · Archivos y JSON ────────────────────────────────────────────────────────
productos = ["laptop", "monitor", "router", "switch", "firewall", "licencia-edr", "disco-ssd", "camara-ip"]
filas = [["producto", "cantidad", "precio_unitario", "proveedor"]]
for p in productos:
    filas.append([p, rnd.randint(1, 40), rnd.choice([450, 1200, 3800, 9500, 15000, 22000]), rnd.choice(["Acme", "Norte", "TecnoSur"])])
lineas = []
for f in filas:
    lineas.append(",".join(str(x) for x in f))
escribir("04-archivos/inventario.csv", "\n".join(lineas) + "\n")
escribir(
    "04-archivos/config.json",
    json.dumps(
        {
            "aplicacion": "portal-clientes",
            "entorno": "produccion",
            "base_de_datos": {"host": "10.10.2.20", "puerto": 5432, "usuario": "portal_app"},
            "registro": {"nivel": "INFO", "retencion_dias": 90},
            "funciones": {"mfa_obligatorio": True, "modo_mantenimiento": False},
        },
        ensure_ascii=False,
        indent=2,
    )
    + "\n",
)

# 05 · Hashing ────────────────────────────────────────────────────────────────
diccionario = sorted({rnd.choice(palabras) + str(rnd.randint(0, 999)) for _ in range(3000)})
secreta = diccionario[1234]
escribir("05-hashing/diccionario.txt", "\n".join(diccionario) + "\n")
escribir("05-hashing/objetivo.txt", hashlib.sha256(secreta.encode()).hexdigest() + "\n")
escribir(
    "05-hashing/LEEME.txt",
    """objetivo.txt contiene el hash SHA-256 de una contraseña de un sistema de laboratorio.
La contraseña está en diccionario.txt. Escribe un programa que la encuentre.
Pregunta para pensar: ¿por qué esto funciona tan rápido y cómo lo impide bcrypt o Argon2?
""",
)

# 06 · Logs del firewall ──────────────────────────────────────────────────────
log = []
origenes = ["203.0.113.9", "198.51.100.23", "192.0.2.200", "203.0.113.77"]
for i in range(600):
    h = 8 + i // 100
    accion = "DROP" if rnd.random() < 0.7 else "ACCEPT"
    src = rnd.choice(origenes) if rnd.random() < 0.85 else f"10.10.5.{rnd.randint(2, 60)}"
    dpt = rnd.choice([22, 23, 80, 443, 445, 3389, 3389, 3389, 8080])
    log.append(f"2026-12-18T{h:02d}:{rnd.randint(0, 59):02d}:{rnd.randint(0, 59):02d} fw01 {accion} TCP SRC={src} DST=10.10.0.1 DPT={dpt}")
log.sort()
escribir("06-logs/firewall.log", "\n".join(log) + "\n")

# 08 · Monitor de integridad ──────────────────────────────────────────────────
vigilado = {
    "config/app.conf": "puerto=8080\nlog=info\n",
    "config/usuarios.conf": "admin=ana\nlectura=luis,maria\n",
    "web/index.html": "<h1>Portal</h1>\n",
    "web/login.php": "<?php // formulario de acceso ?>\n",
    "scripts/respaldo.sh": "#!/bin/bash\ntar czf /respaldos/web.tgz /var/www\n",
}
linea_base = {ruta: hashlib.sha256(c.encode()).hexdigest() for ruta, c in vigilado.items()}
vigilado["web/login.php"] = "<?php // formulario de acceso ?>\n<?php if(isset($_GET['k'])) { /* puerta trasera */ } ?>\n"
for ruta, c in vigilado.items():
    escribir(f"08-integridad/vigilado/{ruta}", c)
escribir("08-integridad/linea_base.json", json.dumps(linea_base, indent=2) + "\n")

print("Ejercicios generados en", base)
