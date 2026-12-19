"""Genera ejercicios/dominio/eventos-dc.csv: eventos de seguridad de un controlador de dominio.

Contiene tráfico Kerberos normal y la huella de un ataque contra el dominio cn.local
(Kerberoasting, AS-REP roasting, DCSync y alta en Domain Admins) para el módulo CP-ADS.
Determinista. Uso: python generar_eventos_ad.py
"""

from __future__ import annotations

import csv
import random
from datetime import datetime, timedelta
from pathlib import Path

rnd = random.Random(16_0088)
SALIDA = Path(__file__).resolve().parent / "ejercicios" / "dominio" / "eventos-dc.csv"

USUARIOS = ["l.mendez", "a.torres", "r.salinas", "m.garza", "p.ochoa", "c.rivera", "s.ramirez", "d.lopez", "j.perez", "e.vargas"]
EQUIPOS = {u: f"10.10.5.{20 + i}" for i, u in enumerate(USUARIOS)}
SERVICIOS = ["cifs/srv-archivos.cn.local", "http/intranet.cn.local", "ldap/dc01.cn.local", "cifs/dc01.cn.local"]
SPN_CUENTAS = [
    ("MSSQLSvc/srv-bd.cn.local:1433", "svc_sql"),
    ("HTTP/intranet.cn.local", "svc_web"),
    ("HTTP/reportes.cn.local", "svc_reportes"),
    ("CIFS/srv-copias.cn.local", "svc_copias"),
    ("TERMSRV/srv-ts01.cn.local", "svc_ts"),
    ("FIMService/srv-identidad.cn.local", "svc_identidad"),
]
GUID_GET_CHANGES = "1131f6aa-9c07-11d1-f79f-00c04fc2dcd2"
GUID_GET_CHANGES_ALL = "1131f6ad-9c07-11d1-f79f-00c04fc2dcd2"

filas: list[dict[str, str]] = []


def evento(cuando: datetime, ident: int, cuenta: str, ip: str, servicio: str = "", cifrado: str = "", preaut: str = "", detalle: str = "") -> None:
    filas.append({
        "hora": cuando.strftime("%Y-%m-%d %H:%M:%S"),
        "evento": str(ident),
        "cuenta": cuenta,
        "ip_origen": ip,
        "servicio": servicio,
        "cifrado": cifrado,
        "preautenticacion": preaut,
        "detalle": detalle,
    })


# Jornada normal: TGT al llegar y tickets de servicio durante el día (AES256 = 0x12)
dia = datetime(2026, 11, 13, 8, 0, 0)
for u in USUARIOS:
    llegada = dia + timedelta(minutes=rnd.randint(0, 60))
    evento(llegada, 4768, u, EQUIPOS[u], "krbtgt", "0x12", "2", "TGT concedido")
    for _ in range(rnd.randint(18, 30)):
        t = llegada + timedelta(minutes=rnd.randint(1, 540))
        evento(t, 4769, u, EQUIPOS[u], rnd.choice(SERVICIOS), "0x12", "", "Ticket de servicio concedido")

# Cuentas de servicio que inician sesión de noche (normal)
for h in range(0, 7):
    evento(datetime(2026, 11, 14, h, 5, 0), 4768, "svc_copias", "10.10.0.60", "krbtgt", "0x12", "2", "TGT concedido")

# Ataque, madrugada del 14: equipo de j.perez comprometido (10.10.5.28)
ip_atacante = EQUIPOS["j.perez"]
t = datetime(2026, 11, 14, 3, 14, 2)
evento(t, 4768, "j.perez", ip_atacante, "krbtgt", "0x12", "2", "TGT concedido")
for spn, _ in SPN_CUENTAS:  # Kerberoasting: tickets de todos los SPN con RC4 (0x17)
    t += timedelta(seconds=rnd.randint(1, 3))
    evento(t, 4769, "j.perez", ip_atacante, spn, "0x17", "", "Ticket de servicio concedido")

t += timedelta(minutes=4)  # AS-REP roasting: cuenta sin preautenticación
evento(t, 4768, "svc_escaner", ip_atacante, "krbtgt", "0x17", "0", "TGT concedido sin preautenticación")

t = datetime(2026, 11, 14, 3, 37, 45)  # DCSync con la cuenta de copias robada
evento(t, 4624, "adm_backup", ip_atacante, "", "", "", "Inicio de sesión de red (tipo 3)")
t += timedelta(seconds=6)
evento(t, 4662, "adm_backup", ip_atacante, "", "", "", f"Operación en objeto DC=cn,DC=local; propiedad {GUID_GET_CHANGES}")
t += timedelta(seconds=1)
evento(t, 4662, "adm_backup", ip_atacante, "", "", "", f"Operación en objeto DC=cn,DC=local; propiedad {GUID_GET_CHANGES_ALL}")

t = datetime(2026, 11, 14, 3, 52, 10)  # Persistencia en el dominio
evento(t, 4720, "Administrador", ip_atacante, "", "", "", "Cuenta creada: soporte.ti")
t += timedelta(seconds=20)
evento(t, 4728, "Administrador", ip_atacante, "", "", "", "Miembro soporte.ti añadido al grupo Domain Admins")

filas.sort(key=lambda f: f["hora"])
SALIDA.parent.mkdir(parents=True, exist_ok=True)
with SALIDA.open("w", newline="", encoding="utf-8") as f:
    escritor = csv.DictWriter(f, fieldnames=list(filas[0]), lineterminator="\n")
    escritor.writeheader()
    escritor.writerows(filas)
print(f"{len(filas)} eventos en {SALIDA.name}")
