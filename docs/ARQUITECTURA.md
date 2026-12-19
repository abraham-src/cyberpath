# Arquitectura de CyberPath Academy

## Visión general

```
┌──────────────────────────── Navegador ────────────────────────────┐
│  Sitio estático (Astro + islas React)                             │
│  · teoría en MDX · preguntas con hash · progreso en localStorage  │
│  · terminal web (xterm.js) ──────────────┐                        │
└──────────────────────────────────────────┼────────────────────────┘
                                           │ HTTP + WebSocket
                                           │ solo a 127.0.0.1:7777
                                           │ token de emparejamiento
┌──────────────────── Máquina del alumno ──┼────────────────────────┐
│  cyberpath-lab-agent (Node.js, local)  ◄─┘                        │
│  · catálogo CERRADO de labs (labs/*/lab.yml)                      │
│  · docker compose up/down · TTL de apagado automático             │
│  · abre una shell en el contenedor "atacante" vía WebSocket       │
│                                                                   │
│  Docker                                                           │
│  └─ red aislada por lab (internal: true, sin salida a internet)   │
│     ├─ atacante (Kali ligero / toolbox)                           │
│     └─ objetivo(s) vulnerables                                    │
└───────────────────────────────────────────────────────────────────┘
```

### ¿Por qué un agente local y no labs en la nube?

Plataformas como TryHackMe ejecutan las máquinas en sus servidores. Eso cuesta dinero por
alumno y por hora y exige controlar el abuso. CyberPath debe ser **100 % gratis**, así que
los labs corren **en la máquina del alumno**, y la página los controla mediante un pequeño
agente local.

La experiencia es la misma: se pulsa "Iniciar laboratorio" en la sala, se abre una terminal
dentro de la página y se trabaja en tiempo real.

### Reglas de seguridad del agente (no negociables)

1. Escucha **solo en `127.0.0.1`**, nunca en `0.0.0.0`.
2. **Token de emparejamiento**: el agente genera un token al arrancar y la página lo pide
   una vez. Sin el token, cualquier web que visites podría intentar hablar con el agente.
3. **Lista blanca de orígenes (CORS)**: solo `localhost` en desarrollo y el dominio de
   despliegue.
4. **Catálogo cerrado**: solo levanta labs definidos en `labs/`. Nunca acepta imágenes ni
   comandos arbitrarios desde el navegador.
5. Contenedores **sin `--privileged`**, con límites de CPU y RAM, en redes `internal` (sin
   salida a internet) salvo que la sala lo requiera explícitamente.
6. **Apagado automático** (TTL) y botón "Destruir laboratorio".
7. El agente **no** monta el socket de Docker dentro de ningún contenedor.

### Prácticas en máquina real

El curso avanza en tres niveles de práctica:

1. **En la página**: terminal web + labs Docker. Va de lo más sencillo a lo intermedio.
2. **En una VM o equipo con Kali** (como la laptop dedicada): Metasploitable 2, laboratorios
   de Active Directory y redes Wi-Fi propias.
3. **Proyecto final**: pentest completo + informe + plan de remediación.

## Contenido

- `src/content/` usa colecciones de Astro validadas con Zod: `levels`, `modules`, `rooms`,
  `tools` (Arsenal), `exams`, `glossary`, `cheatsheets` y `scenarios`.
- **Escenarios de ataque a empresas** (formato purple team): cada uno tiene una parte ofensiva
  (cómo ocurre el ataque, en un lab) y una defensiva (cómo se detecta y se evita). Están
  mapeados a MITRE ATT&CK y ordenados de sencillo a avanzado.
- Las técnicas de malware y ransomware se **emulan** (MITRE ATT&CK / Atomic Red Team) para
  aprender a detectarlas; **no** se incluye malware funcional.

## Actualidad: "Inteligencia de amenazas"

Un workflow programado de GitHub Actions reconstruye el sitio cada día e incorpora fuentes
públicas oficiales:

- Catálogo de vulnerabilidades explotadas (KEV) de CISA.
- Avisos de CISA.
- CVEs recientes de NVD.

Así la sección "Actualidad" se mantiene al día sin backend. El análisis de campañas y
conflictos (ciberguerra, APTs) se escribe y revisa por módulo.
