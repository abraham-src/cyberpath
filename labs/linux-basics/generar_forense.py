"""Genera ejercicios/forense/: evidencias para el módulo CP-FOR.

- evidencias/disco-portatil.img: imagen en bruto con archivos incrustados (PNG, PDF, ZIP) para tallado.
- evidencias/usb-recepcion.img y la hoja de cadena de custodia con los hashes registrados al adquirir
  (la imagen USB se alteró después: su hash ya no coincide).
- volatility/: salidas de Volatility 3 de la memoria de pc-contab-07.
- linea-tiempo.csv: línea de tiempo combinada del incidente.
Determinista. Uso: python generar_forense.py
"""

from __future__ import annotations

import base64
import hashlib
import io
import random
import zipfile
from pathlib import Path

rnd = random.Random(24_0424)
BASE = Path(__file__).resolve().parent / "ejercicios" / "forense"
EVID = BASE / "evidencias"
VOL = BASE / "volatility"
for d in (EVID, VOL):
    d.mkdir(parents=True, exist_ok=True)

PNG_1x1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
)


def pdf_con_texto(texto: str) -> bytes:
    contenido = f"BT /F1 18 Tf 72 720 Td ({texto}) Tj ET".encode()
    objetos = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(contenido)).encode() + b" >>\nstream\n" + contenido + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    salida = io.BytesIO()
    salida.write(b"%PDF-1.4\n")
    desplazamientos = []
    for i, obj in enumerate(objetos, 1):
        desplazamientos.append(salida.tell())
        salida.write(f"{i} 0 obj\n".encode() + obj + b"\nendobj\n")
    xref = salida.tell()
    salida.write(f"xref\n0 {len(objetos) + 1}\n0000000000 65535 f \n".encode())
    for d in desplazamientos:
        salida.write(f"{d:010d} 00000 n \n".encode())
    salida.write(f"trailer\n<< /Size {len(objetos) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return salida.getvalue()


zip_mem = io.BytesIO()
with zipfile.ZipFile(zip_mem, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("clientes-exportados.csv", "id,nombre,correo\n1,Sofía Ramírez,sofia@cliente.example\n2,Carlos Rivera,carlos@cliente.example\n")

# Imagen de 256 KiB: ruido, con archivos «borrados» en desplazamientos conocidos
tam = 256 * 1024
imagen = bytearray(rnd.getrandbits(8) for _ in range(tam))
for i in range(0, 4096):  # primer bloque a cero, como un sector de arranque vacío
    imagen[i] = 0
incrustados = {
    40960: PNG_1x1,
    102400: pdf_con_texto("Credenciales VPN proveedor - CP{t4ll4d0_p0r_c4b3c3r4s}"),
    163840: zip_mem.getvalue(),
}
for desplazamiento, datos in incrustados.items():
    imagen[desplazamiento : desplazamiento + len(datos)] = datos
(EVID / "disco-portatil.img").write_bytes(bytes(imagen))

usb = bytearray(rnd.getrandbits(8) for _ in range(64 * 1024))
hash_usb_original = hashlib.sha256(usb).hexdigest()
usb[30000:30020] = b"MODIFICADO-DESPUES!!"  # alguien montó la USB sin bloqueador de escritura
(EVID / "usb-recepcion.img").write_bytes(bytes(usb))
hash_disco = hashlib.sha256(bytes(imagen)).hexdigest()

(EVID / "cadena-custodia.txt").write_text(
    f"""HOJA DE CADENA DE CUSTODIA · Caso INC-2026-131
==============================================
Evidencia E-01
  Descripción : imagen de disco del portátil de p.ochoa (extracto de 256 KiB)
  Archivo     : disco-portatil.img
  SHA-256     : {hash_disco}
  Adquirida   : 2026-11-21 09:14 por M. Garza con bloqueador de escritura
Evidencia E-02
  Descripción : imagen de la memoria USB hallada en recepción (extracto de 64 KiB)
  Archivo     : usb-recepcion.img
  SHA-256     : {hash_usb_original}
  Adquirida   : 2026-11-21 09:40 por M. Garza con bloqueador de escritura

Transferencias
  2026-11-21 11:02  M. Garza -> C. Rivera (laboratorio)   firma: MG / CR
  2026-11-22 08:30  C. Rivera -> analista externo           firma: CR / --
""",
    encoding="utf-8",
)

# Salidas de Volatility 3
(VOL / "windows.pslist.txt").write_text(
    """Volatility 3 Framework 2.26.0
PID	PPID	ImageFileName	Offset(V)	Threads	Handles	SessionId	Wow64	CreateTime	ExitTime
4	0	System	0xc90f2a4b3040	188	-	N/A	False	2026-11-13 13:58:02.000000 UTC	N/A
612	4	smss.exe	0xc90f2c1a1080	2	-	N/A	False	2026-11-13 13:58:02.000000 UTC	N/A
804	720	wininit.exe	0xc90f2d4e2080	1	-	0	False	2026-11-13 13:58:05.000000 UTC	N/A
940	804	services.exe	0xc90f2d6a0080	7	-	0	False	2026-11-13 13:58:05.000000 UTC	N/A
956	804	lsass.exe	0xc90f2d6b2080	9	-	0	False	2026-11-13 13:58:05.000000 UTC	N/A
1104	940	svchost.exe	0xc90f2d9f1300	14	-	0	False	2026-11-13 13:58:06.000000 UTC	N/A
3320	3296	explorer.exe	0xc90f2f1c4080	78	-	1	False	2026-11-13 14:01:12.000000 UTC	N/A
4410	3320	OUTLOOK.EXE	0xc90f2f8a2080	41	-	1	False	2026-11-13 14:03:40.000000 UTC	N/A
5120	4410	WINWORD.EXE	0xc90f30a1b080	22	-	1	False	2026-11-13 16:42:07.000000 UTC	N/A
5840	5120	powershell.exe	0xc90f30c4d080	12	-	1	False	2026-11-13 16:42:16.000000 UTC	N/A
6020	5840	certutil.exe	0xc90f30e10080	0	-	1	False	2026-11-13 16:42:30.000000 UTC	2026-11-13 16:42:33.000000 UTC
6112	5840	svchost32.exe	0xc90f31a2c080	6	-	1	False	2026-11-13 16:43:13.000000 UTC	N/A
6388	6112	schtasks.exe	0xc90f31b0e080	0	-	1	False	2026-11-13 16:49:13.000000 UTC	2026-11-13 16:49:14.000000 UTC
""",
    encoding="utf-8",
)
(VOL / "windows.netscan.txt").write_text(
    """Volatility 3 Framework 2.26.0
Offset	Proto	LocalAddr	LocalPort	ForeignAddr	ForeignPort	State	PID	Owner	Created
0xc90f2e1a0010	TCPv4	10.10.5.37	51022	13.107.42.14	443	ESTABLISHED	4410	OUTLOOK.EXE	2026-11-13 14:03:41.000000 UTC
0xc90f2e1b4a20	TCPv4	10.10.5.37	51877	203.0.113.66	8443	ESTABLISHED	6112	svchost32.exe	2026-11-13 16:43:18.000000 UTC
0xc90f2e1c8830	TCPv4	0.0.0.0	135	0.0.0.0	0	LISTENING	1104	svchost.exe	2026-11-13 13:58:06.000000 UTC
""",
    encoding="utf-8",
)
(VOL / "windows.malfind.txt").write_text(
    """Volatility 3 Framework 2.26.0
PID	Process	Start VPN	End VPN	Tag	Protection	CommitCharge	PrivateMemory	Notes
6112	svchost32.exe	0x1f0000	0x22ffff	VadS	PAGE_EXECUTE_READWRITE	64	1	MZ header
""",
    encoding="utf-8",
)

lineas = [
    "fecha_utc,fuente,equipo,descripcion",
    "2026-11-13 14:03:40,Sysmon,pc-contab-07,Proceso OUTLOOK.EXE iniciado por p.ochoa",
    "2026-11-13 16:41:55,Correo,mx,Entregado a p.ochoa: 'Factura noviembre' con adjunto Factura-noviembre.docm",
    "2026-11-13 16:42:07,Sysmon,pc-contab-07,WINWORD.EXE abre Factura-noviembre.docm",
    "2026-11-13 16:42:16,Sysmon,pc-contab-07,powershell.exe -enc lanzado por WINWORD.EXE",
    "2026-11-13 16:42:30,Sysmon,pc-contab-07,certutil.exe descarga svc.bin de 203.0.113.66",
    "2026-11-13 16:42:31,Proxy,proxy01,GET http://203.0.113.66/svc.bin 200 (241664 bytes)",
    "2026-11-13 16:43:13,MFT,pc-contab-07,Creado C:\\Users\\Public\\svchost32.exe",
    "2026-11-13 16:43:18,Cortafuegos,fw01,10.10.5.37 -> 203.0.113.66:8443 permitido",
    "2026-11-13 16:49:13,Sysmon,pc-contab-07,Tarea programada 'OneDrive Sync Helper' creada",
    "2026-11-13 17:00:41,Sysmon,pc-contab-07,svchost32.exe accede a lsass.exe",
    "2026-11-21 01:12:36,VPN,vpn01,Acceso de proveedor.mant desde 203.0.113.201 sin MFA",
    "2026-11-21 03:26:11,MFT,srv-archivos,Primer archivo cifrado .nfria",
]
(BASE / "linea-tiempo.csv").write_text("\n".join(lineas) + "\n", encoding="utf-8")
print("disco", hash_disco[:16], "usb original", hash_usb_original[:16], "usb actual", hashlib.sha256(bytes(usb)).hexdigest()[:16])
