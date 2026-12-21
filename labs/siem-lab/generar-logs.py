#!/usr/bin/env python3
"""Genera los registros del laboratorio de SIEM (detección) sin dependencias externas.

Produce un registro tipo Sysmon (JSON por línea) de un equipo corporativo durante
un ataque real, mezclado con actividad legítima (ruido). El alumno escribe y ejecuta
reglas Sigma contra estos registros con el mini-SIEM del laboratorio.

Cadena de ataque (empresa "Meseta"), host PC-VENTAS-07:
  1. Ejecución:   el servidor web (w3wp.exe) lanza cmd y PowerShell codificado.
  2. Descubrimiento: whoami, net user, net group "Domain Admins", systeminfo.
  3. Credenciales:  volcado de LSASS con comsvcs.dll MiniDump.
  4. Persistencia:  clave Run del registro y tarea programada.
  5. Cuenta puerta trasera: net user /add + net localgroup administrators /add.
  6. Mando y control: conexiones periódicas (beacon) a 185.220.101.47:443.
  7. Exfiltración:  consultas DNS a estadisticas-meseta.com.

Uso:  py -3 -I generar-logs.py <carpeta_salida>
"""
import json
import os
import sys

HOST = "PC-VENTAS-07"
C2 = "185.220.101.47"
EXFIL = "estadisticas-meseta.com"
eventos = []
_pid = iter(range(4000, 9000))


def ev(eid, t, **campos):
    base = {"EventID": eid, "UtcTime": f"2026-12-19 2{t}", "Computer": HOST}
    base.update(campos)
    eventos.append(base)


def ruido_proceso(img, cmd, parent="C:\\Windows\\explorer.exe", user="MESETA\\a.lopez"):
    ev(1, "0:00:00", Image=img, CommandLine=cmd, ParentImage=parent, User=user,
       ProcessId=next(_pid), ParentProcessId=1200)


def main(salida):
    reg = os.path.join(salida, "registros")
    os.makedirs(reg, exist_ok=True)

    # ---- Ruido legítimo (actividad normal de oficina) ----
    for _ in range(40):
        ruido_proceso("C:\\Windows\\System32\\svchost.exe", "svchost.exe -k netsvcs",
                      parent="C:\\Windows\\System32\\services.exe", user="NT AUTHORITY\\SYSTEM")
    for app in ["chrome.exe", "Teams.exe", "OUTLOOK.EXE", "EXCEL.EXE", "Code.exe"]:
        for _ in range(8):
            ruido_proceso(f"C:\\Program Files\\{app}", app)
    for ip in ["20.42.73.11", "52.113.194.132", "10.20.0.10"]:
        for _ in range(15):
            ev(3, "0:05:00", Image="C:\\Program Files\\chrome.exe", DestinationIp=ip,
               DestinationPort=443, Protocol="tcp", Initiated="true")
    for dom in ["windowsupdate.microsoft.com", "teams.microsoft.com", "outlook.office365.com"]:
        for _ in range(10):
            ev(22, "0:05:00", Image="C:\\Program Files\\chrome.exe", QueryName=dom)

    # ---- 1. Ejecución: el servidor web lanza una shell ----
    w3wp = "C:\\Windows\\System32\\inetsrv\\w3wp.exe"
    ev(1, "2:14:02", Image="C:\\Windows\\System32\\cmd.exe", CommandLine="cmd.exe /c whoami",
       ParentImage=w3wp, User="IIS APPPOOL\\portal", ProcessId=next(_pid), ParentProcessId=2777)
    ev(1, "2:14:10", Image="C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
       CommandLine="powershell.exe -nop -w hidden -enc SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGo...",
       ParentImage=w3wp, User="IIS APPPOOL\\portal", ProcessId=next(_pid), ParentProcessId=2777)

    # ---- 2. Descubrimiento ----
    for cmd in ["whoami /all", "net user", 'net group "Domain Admins" /domain',
                "systeminfo", "nltest /domain_trusts"]:
        ev(1, "2:15:00", Image="C:\\Windows\\System32\\cmd.exe", CommandLine=f"cmd.exe /c {cmd}",
           ParentImage="C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
           User="IIS APPPOOL\\portal", ProcessId=next(_pid), ParentProcessId=2801)

    # ---- 3. Credenciales: volcado de LSASS ----
    ev(1, "2:17:30", Image="C:\\Windows\\System32\\rundll32.exe",
       CommandLine="rundll32.exe C:\\Windows\\System32\\comsvcs.dll, MiniDump 712 C:\\Temp\\lsass.dmp full",
       ParentImage="C:\\Windows\\System32\\cmd.exe", User="MESETA\\soporte",
       ProcessId=next(_pid), ParentProcessId=2801)

    # ---- 4. Persistencia ----
    ev(13, "2:18:00", EventType="SetValue",
       TargetObject="HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run\\Actualizador",
       Details="C:\\ProgramData\\upd.exe", Image="C:\\Windows\\System32\\reg.exe")
    ev(1, "2:18:10", Image="C:\\Windows\\System32\\schtasks.exe",
       CommandLine='schtasks /create /sc minute /mo 5 /tn "Mantenimiento" /tr C:\\ProgramData\\upd.exe /ru SYSTEM',
       ParentImage="C:\\Windows\\System32\\cmd.exe", User="MESETA\\soporte",
       ProcessId=next(_pid), ParentProcessId=2801)

    # ---- 5. Cuenta puerta trasera ----
    ev(1, "2:19:00", Image="C:\\Windows\\System32\\net.exe",
       CommandLine="net user mantenimiento P@ssw0rd!2026 /add",
       ParentImage="C:\\Windows\\System32\\cmd.exe", User="MESETA\\soporte",
       ProcessId=next(_pid), ParentProcessId=2801)
    ev(1, "2:19:05", Image="C:\\Windows\\System32\\net.exe",
       CommandLine="net localgroup administrators mantenimiento /add",
       ParentImage="C:\\Windows\\System32\\cmd.exe", User="MESETA\\soporte",
       ProcessId=next(_pid), ParentProcessId=2801)

    # ---- 6. Beacon al C2 (12 conexiones periódicas) ----
    for i in range(12):
        ev(3, f"2:2{i % 10}:30", Image="C:\\ProgramData\\upd.exe", DestinationIp=C2,
           DestinationPort=443, Protocol="tcp", Initiated="true")

    # ---- 7. Exfiltración por DNS (18 consultas) ----
    for i in range(18):
        ev(22, "2:30:00", Image="C:\\ProgramData\\upd.exe",
           QueryName=f"d{i:03d}a2b9f7.datos.{EXFIL}")

    ruta = os.path.join(reg, "windows-sysmon.jsonl")
    with open(ruta, "w", encoding="utf-8") as f:
        for e in eventos:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")

    with open(os.path.join(salida, "LEEME.txt"), "w", encoding="utf-8") as f:
        f.write(
            "Registros de seguridad de PC-VENTAS-07 (tipo Sysmon, un evento por línea).\n"
            f"Total de eventos: {len(eventos)} (la mayoría es actividad normal).\n\n"
            "Eres analista del SOC. Usa el mini-SIEM para ejecutar reglas Sigma y\n"
            "encontrar el ataque escondido entre el ruido:\n"
            "    siem registros/windows-sysmon.jsonl reglas-sigma/\n\n"
            "También puedes cazar a mano con jq, por ejemplo:\n"
            "    jq -r 'select(.EventID==1) | .CommandLine' registros/windows-sysmon.jsonl | sort | uniq -c\n"
        )
    print(f"eventos: {len(eventos)} -> {ruta}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "contenido")
