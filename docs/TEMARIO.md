# Temario de CyberPath Academy

Meta: que alguien sin conocimientos previos llegue a un **perfil profesional contratable**
(analista SOC, pentester junior, analista de seguridad) y pueda seguir creciendo hacia el
nivel experto. Cada módulo combina teoría, práctica en la terminal web, laboratorio y una
evaluación.

## N0 · Fundamentos absolutos

- 00 Ética y marco legal (México: CPF arts. 211 bis 1–7, LFPDPPP; panorama internacional)
- 01 Cómo funciona una computadora (hardware, binario, sistema operativo, procesos, memoria)
- 02 Montar tu laboratorio (VMs, Kali, Docker, agente de labs, redes aisladas)
- 03 Linux desde cero
- 04 Windows y PowerShell para seguridad
- 05 Redes de cero a avanzado (OSI, TCP/IP, subnetting, DNS, HTTP/TLS, Wireshark)

## N1 · Programación desde cero

- 06 Lógica de programación con Python
- 07 Python para seguridad
- 08 Bash y PowerShell scripting
- 09 La web por dentro (HTML, JS, HTTP, APIs, SQL)

## N2 · Ofensiva (Red Team)

- 10 Metodología de pentesting
- 11 OSINT y reconocimiento
- 12 Escaneo y enumeración
- 13 Hacking web y APIs (OWASP Top 10, Burp Suite)
- 14 Explotación y post-explotación
- 15 Escalada de privilegios Linux/Windows
- 16 Active Directory
- 17 Contraseñas y criptografía
- 18 Redes inalámbricas (solo red propia)
- 19 Ingeniería social (concienciación y simulacros autorizados)
- 20 Cloud y contenedores

## N3 · Defensiva (Blue Team)

- 21 Hardening y arquitectura segura
- 22 Logs, SIEM y detección (Wazuh, Sigma, Elastic)
- 23 Respuesta a incidentes
- 24 Forense digital
- 25 Análisis de malware introductorio (estático y en sandbox)

## N4 · Amenazas actuales e Inteligencia Artificial

- 26 Inteligencia de amenazas y MITRE ATT&CK
- 27 Ciberguerra y APTs: la "guerra silenciosa" (Stuxnet, NotPetya, SolarWinds, campañas
  contra infraestructura crítica, grupos de ransomware). Casos analizados con fuentes públicas
- 28 Cómo funciona la IA (ML, redes neuronales, LLMs, embeddings, RAG, agentes)
- 29 Ataques a sistemas de IA (OWASP Top 10 para LLMs, prompt injection, envenenamiento,
  fuga de datos, MITRE ATLAS)
- 30 Proteger sistemas de IA y usar la IA como defensor o pentester de forma responsable

## N5 · Profesional

- 31 GRC y normativas (ISO 27001, NIST CSF, CIS Controls)
- 32 Reportes profesionales, certificaciones (eJPT, Security+, CySA+, OSCP), portafolio, CV y
  entrevistas
- Proyecto final: pentest completo + informe + defensa

## Escenarios de ataques a empresas (purple team, de sencillo a avanzado)

1. Contraseñas débiles y fuerza bruta contra un login expuesto
2. Phishing y robo de credenciales
3. Aplicación web vulnerable (SQLi, XSS) → fuga de datos
4. Servicios expuestos sin parchear (CVE pública)
5. Configuraciones erróneas en la nube y buckets públicos
6. Business Email Compromise (BEC)
7. Movimiento lateral y escalada en Active Directory
8. Ransomware de doble extorsión (cadena completa, emulada)
9. Ataque a la cadena de suministro
10. Amenaza interna y exfiltración

## Arsenal de herramientas

- **Dominio** (~50): sala completa, laboratorio y evaluación.
- **Competencia** (~150): ficha guiada con un ejercicio.
- **Catálogo**: el resto de herramientas de Kali y BlackArch, por categoría.

Cada ficha incluye la instalación en Kali/Debian, Arch/BlackArch, Windows y macOS, y una
sección "Cómo se detecta".
