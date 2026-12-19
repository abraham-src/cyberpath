# Agente de laboratorios de CyberPath

Programa pequeño que se ejecuta **en tu equipo** y permite que las salas de CyberPath inicien, detengan y abran una
terminal en laboratorios Docker, directamente desde la página.

## Requisitos

- Node.js 24 o superior
- Docker con Compose v2 (Docker Desktop en Windows y macOS; Docker Engine en Linux)

## Uso

Desde la raíz del repositorio:

```bash
npm install
npm run agent
```

La consola muestra un **token de emparejamiento**. Abre una sala con laboratorio, pega el token en el panel
«Laboratorio en vivo» y pulsa **Iniciar laboratorio**. El navegador guarda el token; solo se pide una vez.

## Seguridad

| Medida              | Detalle                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------- |
| Solo local          | Escucha únicamente en `127.0.0.1`; nada de tu red puede conectarse                       |
| Token               | Generado al azar y guardado en `~/.cyberpath/agent-token` (permisos 600)                 |
| Orígenes permitidos | Solo las URL de la plataforma; las demás webs reciben 403                                |
| Cabecera Host       | Se valida para impedir ataques de _DNS rebinding_                                        |
| Catálogo cerrado    | Solo ejecuta los laboratorios definidos en `labs/<id>/`; nunca comandos enviados por web |
| Contenedores        | Sin capacidades (`cap_drop: ALL`), `no-new-privileges`, red interna, sin puertos         |
| Autodestrucción     | Cada laboratorio se detiene solo tras su tiempo máximo (`ttlMinutes`)                    |

## Configuración

| Variable                | Por defecto      | Uso                                                                                                                                          |
| ----------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `CYBERPATH_AGENT_PORT`  | `7777`           | Puerto del agente                                                                                                                            |
| `CYBERPATH_ORIGINS`     | orígenes locales | Orígenes extra permitidos, separados por comas (p. ej. la URL desplegada). También se leen del archivo `~/.cyberpath/origins`, uno por línea |
| `CYBERPATH_AGENT_TOKEN` | token aleatorio  | Token fijo (útil en pruebas)                                                                                                                 |
| `CYBERPATH_LABS_DIR`    | `../../labs`     | Carpeta del catálogo de laboratorios                                                                                                         |

## Crear un laboratorio

Cada carpeta de `labs/` contiene un `lab.yml` (metadatos y servicio de la terminal) y un `compose.yml`. Consulta
`labs/linux-basics` como plantilla y `docs/ARQUITECTURA.md` para las reglas obligatorias.

## Comprobaciones

```bash
npm test -w apps/lab-agent
npm run check -w apps/lab-agent
```
