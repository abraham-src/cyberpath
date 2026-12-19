"""Genera terminal/ejercicios/13-cti/ para el módulo CP-CTI.

Todo es ficticio: el grupo «Lince Gris», los CVE de la serie 2026-41xxx, los fabricantes y los dominios
(.example). Los identificadores de técnicas de MITRE ATT&CK sí son reales.
Uso: python generar_cti.py
"""

from __future__ import annotations

import csv
import json
from pathlib import Path

D = Path(__file__).resolve().parent / "terminal" / "ejercicios" / "13-cti"
D.mkdir(parents=True, exist_ok=True)

(D / "LEEME.txt").write_text(
    "Material de inteligencia de amenazas. TODO ES FICTICIO: el grupo, los CVE 2026-41xxx,\n"
    "los fabricantes y los dominios. Los identificadores de MITRE ATT&CK son reales.\n\n"
    "informe-lince-gris.txt   informe de una campaña para mapear a ATT&CK\n"
    "lince-gris.stix.json     paquete STIX 2.1 compartido por un CERT sectorial\n"
    "kev-extracto.json        extracto con el formato del catálogo KEV de CISA\n"
    "hallazgos-escaner.csv    vulnerabilidades encontradas en Comercial Norte\n",
    encoding="utf-8",
)

(D / "informe-lince-gris.txt").write_text(
    """INFORME TLP:AMBER · CERT sectorial de distribución · 2026-11-20
Campaña del grupo «Lince Gris» contra empresas de logística

1. Acceso inicial. Las víctimas recibieron correos dirigidos con un documento de Word adjunto
   («Albarán pendiente») que contenía una macro.
2. Ejecución. La macro lanzaba PowerShell con un comando codificado en Base64.
3. Persistencia. Se creó una tarea programada llamada «Sincronizador de albaranes» que se
   ejecutaba cada hora.
4. Acceso a credenciales. Los atacantes volcaron la memoria del proceso LSASS para obtener
   contraseñas y hashes de los administradores.
5. Movimiento lateral. Con esas credenciales se conectaron por Escritorio remoto (RDP) a los
   servidores de archivos.
6. Exfiltración. Comprimieron los datos y los subieron a un servicio de almacenamiento en la nube.
7. Impacto. Por último cifraron los servidores y dejaron una nota de rescate.

Infraestructura observada: albaranes-online.example, 198.51.100.140
""",
    encoding="utf-8",
)

ident = "identity--6f1c2d3e-0000-4000-8000-000000000001"
mal = "malware--6f1c2d3e-0000-4000-8000-000000000002"
actor = "intrusion-set--6f1c2d3e-0000-4000-8000-000000000003"
ind = [f"indicator--6f1c2d3e-0000-4000-8000-00000000001{i}" for i in range(3)]
creado = "2026-11-20T09:00:00.000Z"
objetos: list[dict] = [
    {"type": "identity", "spec_version": "2.1", "id": ident, "created": creado, "modified": creado,
     "name": "CERT sectorial de distribución", "identity_class": "organization"},
    {"type": "intrusion-set", "spec_version": "2.1", "id": actor, "created": creado, "modified": creado,
     "name": "Lince Gris", "created_by_ref": ident},
    {"type": "malware", "spec_version": "2.1", "id": mal, "created": creado, "modified": creado,
     "name": "AlbaranLoader", "is_family": True, "malware_types": ["downloader"], "created_by_ref": ident},
    {"type": "indicator", "spec_version": "2.1", "id": ind[0], "created": creado, "modified": creado,
     "name": "Dominio de descarga", "pattern_type": "stix",
     "pattern": "[domain-name:value = 'albaranes-online.example']", "valid_from": creado,
     "valid_until": "2027-02-20T00:00:00.000Z", "created_by_ref": ident},
    {"type": "indicator", "spec_version": "2.1", "id": ind[1], "created": creado, "modified": creado,
     "name": "Servidor C2", "pattern_type": "stix", "pattern": "[ipv4-addr:value = '198.51.100.140']",
     "valid_from": creado, "valid_until": "2026-12-20T00:00:00.000Z", "created_by_ref": ident},
    {"type": "indicator", "spec_version": "2.1", "id": ind[2], "created": creado, "modified": creado,
     "name": "Documento con macro", "pattern_type": "stix",
     "pattern": "[file:hashes.'SHA-256' = 'b7e4c1a9d2f03e5b6a7c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c']",
     "valid_from": creado, "created_by_ref": ident},
]
for i, x in enumerate(ind):
    objetos.append({"type": "relationship", "spec_version": "2.1",
                    "id": f"relationship--6f1c2d3e-0000-4000-8000-00000000002{i}", "created": creado,
                    "modified": creado, "relationship_type": "indicates", "source_ref": x, "target_ref": mal})
objetos.append({"type": "relationship", "spec_version": "2.1",
                "id": "relationship--6f1c2d3e-0000-4000-8000-000000000030", "created": creado, "modified": creado,
                "relationship_type": "uses", "source_ref": actor, "target_ref": mal})
paquete = {"type": "bundle", "id": "bundle--6f1c2d3e-0000-4000-8000-000000000000", "objects": objetos}
(D / "lince-gris.stix.json").write_text(json.dumps(paquete, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

kev = [
    ("CVE-2026-41001", "Pasarela Segura", "SG-VPN", "Omisión de autenticación en la pasarela VPN", "2026-10-02", "2026-10-23", "Known"),
    ("CVE-2026-41003", "Correo Total", "CT Mail Server", "Ejecución remota de código en el servidor de correo", "2026-10-15", "2026-11-05", "Unknown"),
    ("CVE-2026-41004", "IntraSoft", "IntraPortal", "Recorrido de rutas en la intranet", "2026-10-28", "2026-11-18", "Unknown"),
    ("CVE-2026-41007", "Muralla Redes", "MR Firewall OS", "Inyección de comandos en la interfaz de gestión", "2026-11-04", "2026-11-25", "Known"),
    ("CVE-2026-41010", "Ofimática Libre", "OL Docs", "Uso después de liberar en el visor de documentos", "2026-11-10", "2026-12-01", "Unknown"),
    ("CVE-2026-41011", "Respaldo Plus", "RP Backup", "Credenciales embebidas en el agente de respaldo", "2026-11-12", "2026-12-03", "Known"),
]
(D / "kev-extracto.json").write_text(json.dumps({
    "title": "Extracto de ejemplo con el formato del catálogo KEV (datos ficticios)",
    "catalogVersion": "2026.11.20",
    "count": len(kev),
    "vulnerabilities": [
        {"cveID": c, "vendorProject": v, "product": p, "vulnerabilityName": n, "dateAdded": a,
         "shortDescription": n + ". Se ha observado explotación activa.",
         "requiredAction": "Aplicar las mitigaciones del fabricante o retirar el producto.",
         "dueDate": d, "knownRansomwareCampaignUse": r}
        for c, v, p, n, a, d, r in kev
    ],
}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

hallazgos = [
    ("CVE-2026-41001", "portal-vpn", "9.8", "0.94", "si"),
    ("CVE-2026-41002", "srv-archivos", "10.0", "0.02", "no"),
    ("CVE-2026-41003", "correo", "8.1", "0.71", "si"),
    ("CVE-2026-41004", "intranet", "7.5", "0.35", "no"),
    ("CVE-2026-41005", "pc-contab-07", "9.1", "0.01", "no"),
    ("CVE-2026-41006", "impresora-2p", "6.5", "0.05", "no"),
    ("CVE-2026-41007", "firewall-perimetral", "7.2", "0.88", "si"),
    ("CVE-2026-41008", "wiki", "5.3", "0.03", "no"),
]
with (D / "hallazgos-escaner.csv").open("w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["cve", "activo", "cvss", "epss", "expuesto_internet"])
    w.writerows(hallazgos)
print("generado", D)
