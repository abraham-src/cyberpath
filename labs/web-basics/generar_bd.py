"""Genera de forma determinista la base de datos tienda.db del laboratorio web.

Uso: python labs/web-basics/generar_bd.py
Crea app/tienda.db (la usa la tienda) y una copia en terminal/ejercicios/sql/ para practicar SQL.
"""

import hashlib
import random
import shutil
import sqlite3
from pathlib import Path

base = Path(__file__).parent
destino = base / "app" / "tienda.db"
destino.unlink(missing_ok=True)
rnd = random.Random(20261219)

con = sqlite3.connect(destino)
con.executescript(
    """
    CREATE TABLE clientes (
        id INTEGER PRIMARY KEY,
        nombre TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        ciudad TEXT NOT NULL,
        fecha_alta TEXT NOT NULL
    );
    CREATE TABLE productos (
        id INTEGER PRIMARY KEY,
        nombre TEXT NOT NULL,
        categoria TEXT NOT NULL,
        precio INTEGER NOT NULL,
        stock INTEGER NOT NULL
    );
    CREATE TABLE pedidos (
        id INTEGER PRIMARY KEY,
        cliente_id INTEGER NOT NULL REFERENCES clientes(id),
        producto_id INTEGER NOT NULL REFERENCES productos(id),
        cantidad INTEGER NOT NULL,
        fecha TEXT NOT NULL
    );
    CREATE TABLE usuarios (
        id INTEGER PRIMARY KEY,
        usuario TEXT NOT NULL UNIQUE,
        sal TEXT NOT NULL,
        hash_clave TEXT NOT NULL,
        rol TEXT NOT NULL
    );
    """
)

productos = [
    ("Router WiFi 6", "redes", 2400, 35),
    ("Switch 24 puertos", "redes", 6800, 12),
    ("Firewall de próxima generación", "seguridad", 48000, 4),
    ("Licencia EDR (1 año)", "seguridad", 1100, 250),
    ("Llave de seguridad FIDO2", "seguridad", 950, 80),
    ("Laptop empresarial", "equipos", 27500, 18),
    ("Monitor 27 pulgadas", "equipos", 5600, 40),
    ("Disco SSD 2 TB", "almacenamiento", 3200, 60),
    ("NAS 4 bahías", "almacenamiento", 14500, 7),
    ("Cámara IP", "redes", 1800, 0),
]
con.executemany("INSERT INTO productos (nombre, categoria, precio, stock) VALUES (?, ?, ?, ?)", productos)

nombres = ["Ana", "Luis", "María", "Jorge", "Sofía", "Carlos", "Lucía", "Pedro", "Elena", "Diego", "Paula", "Andrés", "Valeria", "Miguel"]
apellidos = ["García", "López", "Martínez", "Hernández", "Pérez", "Sánchez", "Ramírez", "Torres", "Flores", "Rivera"]
ciudades = ["CDMX", "Monterrey", "Guadalajara", "Puebla", "Querétaro", "Mérida"]
vistos = set()
clientes = []
while len(clientes) < 40:
    n, a = rnd.choice(nombres), rnd.choice(apellidos)
    email = f"{n.lower()}.{a.lower()}{rnd.randint(1, 99)}@correo.lab"
    if email in vistos:
        continue
    vistos.add(email)
    clientes.append((f"{n} {a}", email, rnd.choice(ciudades + ["CDMX", "Monterrey"]), f"2025-{rnd.randint(1, 12):02d}-{rnd.randint(1, 28):02d}"))
con.executemany("INSERT INTO clientes (nombre, email, ciudad, fecha_alta) VALUES (?, ?, ?, ?)", clientes)

pedidos = []
for _ in range(120):
    pedidos.append((rnd.randint(1, 40), rnd.randint(1, 10), rnd.randint(1, 5), f"2026-{rnd.randint(1, 11):02d}-{rnd.randint(1, 28):02d}"))
con.executemany("INSERT INTO pedidos (cliente_id, producto_id, cantidad, fecha) VALUES (?, ?, ?, ?)", pedidos)


def hash_clave(clave: str, sal: bytes) -> str:
    return hashlib.pbkdf2_hmac("sha256", clave.encode(), sal, 200_000).hex()


sal_alumno = bytes(range(16))
sal_admin = bytes(range(16, 32))
con.executemany(
    "INSERT INTO usuarios (usuario, sal, hash_clave, rol) VALUES (?, ?, ?, ?)",
    [
        ("alumno", sal_alumno.hex(), hash_clave("laboratorio123", sal_alumno), "estudiante"),
        # La contraseña del administrador es aleatoria y no se usa en ningún ejercicio.
        ("admin", sal_admin.hex(), hash_clave(rnd.randbytes(24).hex(), sal_admin), "administrador"),
    ],
)
con.commit()
con.execute("VACUUM")
con.close()

copia = base / "terminal" / "ejercicios" / "sql" / "tienda.db"
copia.parent.mkdir(parents=True, exist_ok=True)
shutil.copyfile(destino, copia)
print("Base de datos generada:", destino)
