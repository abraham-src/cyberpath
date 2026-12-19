"""Genera terminal/ejercicios/19-purple/: telemetría de 10 escenarios purple team (módulo CP-PUR).

Cada carpeta contiene los registros que dejaría un ataque EMULADO por un equipo rojo autorizado en la red
ficticia de Comercial Norte. No hay malware ni herramientas ofensivas: solo registros para analizar.
Determinista. Uso: python generar_purple.py
"""

from __future__ import annotations

import csv
import json
import random
import string
from datetime import datetime, timedelta
from pathlib import Path

rnd = random.Random(34_3434)
BASE = Path(__file__).resolve().parent / "terminal" / "ejercicios" / "19-purple"
T0 = datetime(2026, 12, 2, 8, 0, 0)


def carpeta(nombre: str, leeme: str) -> Path:
    d = BASE / nombre
    d.mkdir(parents=True, exist_ok=True)
    (d / "LEEME.txt").write_text(leeme.strip() + "\n", encoding="utf-8")
    return d


def escribir_csv(ruta: Path, cabecera: list[str], filas: list[list]) -> None:
    with ruta.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(cabecera)
        w.writerows(filas)


def escribir_jsonl(ruta: Path, eventos: list[dict]) -> None:
    with ruta.open("w", encoding="utf-8", newline="\n") as f:
        for e in eventos:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")


def ts(t: datetime) -> str:
    return t.strftime("%Y-%m-%dT%H:%M:%S")


usuarios = ["a.lopez", "m.ortega", "j.perez", "l.garcia", "r.salinas", "c.ruiz", "p.navarro", "s.molina",
            "d.castro", "e.romero", "f.gil", "g.vidal", "h.serrano", "i.blanco", "k.mendez"]

# E01 · Fuerza bruta contra SSH ---------------------------------------------------------------
d = carpeta("e01-fuerza-bruta-ssh", "auth.log de srv-sftp-01 (servidor SFTP expuesto a Internet).")
lineas, t = [], T0
for _ in range(40):
    t += timedelta(seconds=rnd.randint(30, 400))
    lineas.append((t, f"Accepted publickey for {rnd.choice(['sftp-ventas', 'sftp-logistica'])} from 10.20.0.{rnd.randint(10, 30)} port {rnd.randint(40000, 60000)} ssh2"))
t = T0 + timedelta(hours=2)
for i in range(180):
    t += timedelta(seconds=rnd.randint(1, 4))
    u = rnd.choice(["root", "admin", "test", "deploy", "oracle", "ubuntu"])
    lineas.append((t, f"Failed password for {'invalid user ' if u in ('test', 'oracle') else ''}{u} from 203.0.113.45 port {rnd.randint(40000, 60000)} ssh2"))
lineas.append((t + timedelta(seconds=3), "Accepted password for deploy from 203.0.113.45 port 51522 ssh2"))
for _ in range(12):
    t2 = T0 + timedelta(minutes=rnd.randint(0, 300))
    lineas.append((t2, f"Failed password for root from 198.51.100.{rnd.randint(2, 250)} port {rnd.randint(40000, 60000)} ssh2"))
lineas.sort()
(d / "auth.log").write_text("".join(f"{x.strftime('%b %d %H:%M:%S')} srv-sftp-01 sshd[{rnd.randint(1000, 9999)}]: {m}\n" for x, m in lineas), encoding="utf-8")

# E02 · Password spraying ----------------------------------------------------------------------
d = carpeta("e02-password-spraying", "Eventos de autenticación del controlador de dominio (4624 correcto, 4625 fallido).")
filas, t = [], T0
for _ in range(60):
    t += timedelta(seconds=rnd.randint(20, 200))
    filas.append([ts(t), 4624, rnd.choice(usuarios), f"10.10.5.{rnd.randint(20, 60)}", "", 3])
for _ in range(8):
    t2 = T0 + timedelta(minutes=rnd.randint(0, 200))
    filas.append([ts(t2), 4625, rnd.choice(usuarios), f"10.10.5.{rnd.randint(20, 60)}", "0xC000006A", 3])
spray = T0 + timedelta(hours=1, minutes=30)
objetivos = usuarios + [f"usuario{n}" for n in range(1, 31)]
inexistentes = {"usuario3", "usuario9", "usuario14", "usuario22", "usuario27"}
for i, u in enumerate(objetivos):
    filas.append([ts(spray + timedelta(seconds=i * 7)), 4625, u, "10.10.5.61",
                  "0xC0000064" if u in inexistentes else "0xC000006A", 3])
filas = [f for f in filas if not (f[1] == 4625 and f[3] == "10.10.5.61" and f[2] == "m.ortega")]
filas.append([ts(spray + timedelta(seconds=objetivos.index("m.ortega") * 7)), 4624, "m.ortega", "10.10.5.61", "", 3])
filas.sort()
escribir_csv(d / "autenticaciones-dc.csv", ["hora", "evento", "cuenta", "ip_origen", "subestado", "tipo_logon"], filas)

# E03 · ISO + LNK ------------------------------------------------------------------------------
d = carpeta("e03-iso-lnk", "Sysmon de pc-compras-03 (usuario r.salinas) durante el ejercicio.")
ev = []
t = T0 + timedelta(hours=3)
ev.append({"ts": ts(t), "EventID": 11, "Image": "C:\\Program Files\\Microsoft Office\\root\\Office16\\OUTLOOK.EXE",
           "TargetFilename": "C:\\Users\\r.salinas\\Downloads\\Pedido_2026-118.iso"})
ev.append({"ts": ts(t + timedelta(seconds=40)), "EventID": 1, "Image": "C:\\Windows\\explorer.exe",
           "CommandLine": "explorer.exe \"C:\\Users\\r.salinas\\Downloads\\Pedido_2026-118.iso\"", "ParentImage": "C:\\Windows\\explorer.exe"})
ev.append({"ts": ts(t + timedelta(seconds=52)), "EventID": 1, "Image": "C:\\Windows\\System32\\rundll32.exe",
           "CommandLine": "rundll32.exe E:\\docs\\visor.dll,Iniciar", "ParentImage": "C:\\Windows\\explorer.exe",
           "Note": "lanzado al abrir E:\\Pedido_2026-118.pdf.lnk"})
ev.append({"ts": ts(t + timedelta(seconds=55)), "EventID": 3, "Image": "C:\\Windows\\System32\\rundll32.exe",
           "DestinationIp": "203.0.113.120", "DestinationPort": 443})
for _ in range(30):
    t2 = T0 + timedelta(minutes=rnd.randint(0, 300))
    img = rnd.choice(["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Windows\\System32\\svchost.exe",
                      "C:\\Program Files\\Microsoft Office\\root\\Office16\\EXCEL.EXE"])
    ev.append({"ts": ts(t2), "EventID": 1, "Image": img, "CommandLine": img.split("\\")[-1], "ParentImage": "C:\\Windows\\explorer.exe"})
ev.sort(key=lambda e: e["ts"])
escribir_jsonl(d / "sysmon.jsonl", ev)

# E04 · Persistencia en la clave Run -----------------------------------------------------------
d = carpeta("e04-clave-run", "Sysmon (evento 13, valor del Registro modificado) de varios equipos.")
ev = []
legit = [("OneDrive", "C:\\Program Files\\Microsoft OneDrive\\OneDrive.exe /background"),
         ("Teams", "C:\\Users\\{u}\\AppData\\Local\\Microsoft\\Teams\\Update.exe --processStart Teams.exe"),
         ("SecurityHealth", "C:\\Windows\\System32\\SecurityHealthSystray.exe")]
for i in range(25):
    u = rnd.choice(usuarios)
    n, v = rnd.choice(legit)
    ev.append({"ts": ts(T0 + timedelta(minutes=rnd.randint(0, 400))), "EventID": 13, "Host": f"pc-{rnd.randint(10, 60)}",
               "User": u, "TargetObject": f"HKU\\{u}\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\{n}",
               "Details": v.format(u=u)})
ev.append({"ts": ts(T0 + timedelta(hours=4, minutes=12)), "EventID": 13, "Host": "pc-42", "User": "l.garcia",
           "TargetObject": "HKU\\l.garcia\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\AdobeUpdater",
           "Details": "C:\\Users\\l.garcia\\AppData\\Roaming\\upd\\adobeupd.exe"})
ev.sort(key=lambda e: e["ts"])
escribir_jsonl(d / "sysmon-registro.jsonl", ev)

# E05 · Acceso a LSASS -------------------------------------------------------------------------
d = carpeta("e05-lsass", "Sysmon (evento 10, acceso a un proceso) con destino lsass.exe en srv-app-01.")
ev = []
for _ in range(40):
    src, acc = rnd.choice([("C:\\ProgramData\\Microsoft\\Windows Defender\\Platform\\4.18.24090\\MsMpEng.exe", "0x1000"),
                           ("C:\\Windows\\System32\\svchost.exe", "0x1000"),
                           ("C:\\Windows\\System32\\wininit.exe", "0x1000"),
                           ("C:\\Windows\\System32\\csrss.exe", "0x1400")])
    ev.append({"ts": ts(T0 + timedelta(minutes=rnd.randint(0, 400))), "EventID": 10, "SourceImage": src,
               "TargetImage": "C:\\Windows\\System32\\lsass.exe", "GrantedAccess": acc})
ev.append({"ts": ts(T0 + timedelta(hours=5, minutes=3)), "EventID": 10, "SourceImage": "C:\\Users\\Public\\svcmon.exe",
           "TargetImage": "C:\\Windows\\System32\\lsass.exe", "GrantedAccess": "0x1010", "SourceUser": "CN\\adm_backup"})
ev.sort(key=lambda e: e["ts"])
escribir_jsonl(d / "sysmon-acceso.jsonl", ev)

# E06 · Kerberoasting --------------------------------------------------------------------------
d = carpeta("e06-kerberoasting", "Eventos 4769 (solicitud de ticket de servicio) del controlador de dominio.")
filas = []
spns = ["MSSQLSvc/srv-bd-01:1433", "HTTP/intranet", "HTTP/erp", "CIFS/srv-archivos", "MSSQLSvc/srv-bd-02:1433",
        "HTTP/backup", "ldap/dc-02", "HTTP/wiki"]
for _ in range(120):
    filas.append([ts(T0 + timedelta(minutes=rnd.randint(0, 400))), 4769, rnd.choice(usuarios), rnd.choice(spns), "0x12",
                  f"10.10.5.{rnd.randint(20, 60)}"])
k0 = T0 + timedelta(hours=6)
for i, s in enumerate(["svc_sql", "svc_web", "svc_erp", "svc_backup", "svc_wiki", "svc_reportes", "svc_escaner"]):
    filas.append([ts(k0 + timedelta(seconds=i * 3)), 4769, "p.navarro", f"servicio:{s}", "0x17", "10.10.5.44"])
filas.sort()
escribir_csv(d / "tickets-4769.csv", ["hora", "evento", "cuenta", "servicio", "cifrado", "ip_origen"], filas)

# E07 · Movimiento lateral con servicios remotos -----------------------------------------------
d = carpeta("e07-servicio-remoto", "Eventos 4624 (inicio de sesión) y 7045 (servicio instalado) de los servidores.")
filas = []
for _ in range(80):
    filas.append([ts(T0 + timedelta(minutes=rnd.randint(0, 400))), rnd.choice(["srv-archivos", "srv-erp", "srv-app-01"]),
                  4624, rnd.choice(usuarios), f"10.10.5.{rnd.randint(20, 60)}", "3", ""])
for h in ["srv-archivos", "srv-erp", "srv-app-01"]:
    filas.append([ts(T0 + timedelta(days=rnd.randint(-40, -10))), h, 7045, "SYSTEM", "", "", "Servicio=CNBackupAgent;Ruta=C:\\Program Files\\CN\\backup-agent.exe"])
l0 = T0 + timedelta(hours=6, minutes=40)
for i, h in enumerate(["srv-archivos", "srv-erp", "srv-app-01", "srv-bd-01"]):
    filas.append([ts(l0 + timedelta(minutes=i * 2)), h, 4624, "adm_backup", "10.10.5.37", "3", ""])
    filas.append([ts(l0 + timedelta(minutes=i * 2, seconds=4)), h, 7045, "SYSTEM", "", "",
                  "Servicio=XzQ4kTrb;Ruta=%COMSPEC% /c \\\\127.0.0.1\\ADMIN$\\XzQ4kTrb.exe"])
filas.sort()
escribir_csv(d / "eventos-servidores.csv", ["hora", "equipo", "evento", "cuenta", "ip_origen", "tipo_logon", "detalle"], filas)

# E08 · Exfiltración por DNS -------------------------------------------------------------------
d = carpeta("e08-exfiltracion-dns", "Registro de consultas del DNS interno (hora, cliente, consulta, tipo).")
lineas = []
dominios = ["www.google.com", "outlook.office365.com", "update.microsoft.com", "comercialnorte.example",
            "erp.comercialnorte.example", "cdn.jsdelivr.net", "teams.microsoft.com"]
for _ in range(900):
    lineas.append((T0 + timedelta(seconds=rnd.randint(0, 8 * 3600)), f"10.10.{rnd.randint(5, 7)}.{rnd.randint(20, 90)}",
                   rnd.choice(dominios), "A"))
x0 = T0 + timedelta(hours=7)
alf = string.ascii_lowercase + "234567"
for i in range(620):
    etiqueta = "".join(rnd.choice(alf) for _ in range(52))
    lineas.append((x0 + timedelta(seconds=i * 2), "10.10.7.22", f"{etiqueta}.{i:04d}.cdn-sync-stat.example", "TXT"))
lineas.sort()
(d / "dns-consultas.log").write_text("".join(f"{a.strftime('%Y-%m-%d %H:%M:%S')} {b} {c} {e}\n" for a, b, c, e in lineas), encoding="utf-8")

# E09 · Ransomware emulado ---------------------------------------------------------------------
d = carpeta("e09-ransomware-emulado", "Sysmon de srv-pruebas-01: el equipo rojo ejecutó una emulación de ransomware INOFENSIVA\n(renombra copias de archivos de prueba; no cifra nada).")
ev = []
r0 = T0 + timedelta(hours=8)
ev.append({"ts": ts(r0), "EventID": 1, "Image": "C:\\Windows\\System32\\vssadmin.exe",
           "CommandLine": "vssadmin.exe delete shadows /all /quiet", "ParentImage": "C:\\Temp\\emulador\\simulador.exe",
           "User": "CN\\redteam.ejercicio"})
ev.append({"ts": ts(r0 + timedelta(seconds=5)), "EventID": 1, "Image": "C:\\Windows\\System32\\bcdedit.exe",
           "CommandLine": "bcdedit.exe /set {default} recoveryenabled no", "ParentImage": "C:\\Temp\\emulador\\simulador.exe",
           "User": "CN\\redteam.ejercicio"})
for i in range(340):
    ev.append({"ts": ts(r0 + timedelta(seconds=10 + i)), "EventID": 11, "Image": "C:\\Temp\\emulador\\simulador.exe",
               "TargetFilename": f"D:\\pruebas\\documento-{i:03d}.docx.simcrypt"})
ev.append({"ts": ts(r0 + timedelta(seconds=360)), "EventID": 11, "Image": "C:\\Temp\\emulador\\simulador.exe",
           "TargetFilename": "D:\\pruebas\\LEEME-SIMULACRO.txt"})
for _ in range(25):
    ev.append({"ts": ts(T0 + timedelta(minutes=rnd.randint(0, 470))), "EventID": 11, "Image": "C:\\Windows\\System32\\svchost.exe",
               "TargetFilename": f"C:\\Windows\\Temp\\{rnd.randint(1000, 9999)}.tmp"})
ev.sort(key=lambda e: e["ts"])
escribir_jsonl(d / "sysmon.jsonl", ev)

# E10 · Beaconing de C2 ------------------------------------------------------------------------
d = carpeta("e10-beaconing", "Registro del proxy web (hora, cliente, destino, puerto, bytes, user-agent).")
filas = []
destinos = [("142.250.184.14", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0"),
            ("13.107.42.14", "Microsoft Office/16.0"), ("151.101.1.69", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/133.0")]
for _ in range(1500):
    ip, ua = rnd.choice(destinos)
    filas.append([ts(T0 + timedelta(seconds=rnd.randint(0, 9 * 3600))), f"10.10.5.{rnd.randint(20, 90)}", ip, 443,
                  rnd.randint(800, 250000), ua])
b = T0 + timedelta(hours=1)
for i in range(420):
    b += timedelta(seconds=60 + rnd.randint(-3, 3))
    filas.append([ts(b), "10.10.5.88", "198.51.100.77", 443, rnd.randint(310, 360), "Mozilla/5.0 (compatible; MSIE 9.0)"])
filas.sort()
escribir_csv(d / "proxy.csv", ["hora", "cliente", "destino", "puerto", "bytes", "user_agent"], filas)

(BASE / "LEEME.txt").write_text(
    "Escenarios purple team de Comercial Norte. Cada carpeta es un ejercicio autorizado del equipo rojo:\n"
    "tu misión, como equipo azul, es encontrarlo en la telemetría y proponer la detección y la defensa.\n"
    "Todo es ficticio y ningún archivo contiene código malicioso.\n",
    encoding="utf-8",
)
print("escenarios:", len([p for p in BASE.iterdir() if p.is_dir()]))
