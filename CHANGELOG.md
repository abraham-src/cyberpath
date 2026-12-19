# Changelog

Todos los cambios notables de este proyecto se documentan aquí.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[SemVer](https://semver.org/lang/es/).

## [Unreleased]

### Añadido

- F-LAB: agente local de laboratorios (`apps/lab-agent`): solo escucha en 127.0.0.1, token de emparejamiento, lista de orígenes permitidos, validación de Host contra DNS rebinding, catálogo cerrado y autodestrucción por inactividad.
- F-LAB: panel «Laboratorio en vivo» en las salas, con terminal xterm.js por WebSocket, emparejamiento e inicio y destrucción del laboratorio.
- F-LAB: laboratorio `linux-basics` (Debian mínimo, sin privilegios ni red externa) y sala CP-LNX-101 «La terminal: primeros pasos» con bandera.
- F4: Arsenal con 31 herramientas: uso profesional, instalación por sistema operativo en pestañas accesibles, documentación oficial verificada y la vista del Blue Team (cómo se detecta y se mitiga).
- F4: buscador de texto completo con Pagefind (índice estático) y caja de búsqueda en la cabecera.
- F4: glosario de 60 términos con índice alfabético, filtro y términos relacionados.
- F4: 6 cheat sheets: Linux, PowerShell, puertos y protocolos, filtros de Wireshark, seguridad web (enfoque defensivo, OWASP) y manuales oficiales de herramientas ofensivas.
- F4: el botón "Copiar" funciona en todo el contenido.
- F3: panel personal con puntos, salas completadas, racha actual y mejor racha, insignias y sugerencia de "continúa donde lo dejaste".
- F3: progreso por nivel y mapa de actividad de las últimas 16 semanas.
- F3: 17 insignias (bronce, plata y oro), incluida una por cada nivel completado, con aviso al obtenerlas.
- F3: catálogo estático `/catalogo.json` para calcular el progreso en el cliente.
- F3: tests de estadísticas e insignias.
- F2: preguntas interactivas verificadas con SHA-256 en el navegador, pistas con coste en puntos y explicaciones.
- F2: preguntas tipo `flag` para los retos finales.
- F2: progreso en localStorage con versión, copia de seguridad automática si se corrompe y sincronización entre pestañas.
- F2: barra de progreso por sala, detección de sala completada y racha diaria calculada a partir de la actividad.
- F2: botón "Copiar" en los bloques de código.
- F2: página "Mi panel" con exportación, importación (fusionar o reemplazar) y reinicio del progreso.
- F2: tests de racha, puntuación, exportación, importación y fusión.
- F1: colecciones de contenido validadas con Zod (`levels`, `modules`, `rooms`). El esquema rechaza respuestas en claro.
- F1: los 6 niveles y los 33 módulos del temario con objetivos, duración y estado.
- F1: diseño de portal corporativo con cabecera, barra lateral, breadcrumbs, modo claro/oscuro y menú móvil.
- F1: páginas de inicio, programa formativo, nivel, módulo y sala, más la página 404.
- F1: componentes `<Task>` y `<Callout>` para MDX, y la sala de ejemplo `CP-ETH-101 · Bienvenida al programa`.
- F1: script `npm run hash` para generar los hashes de las respuestas.
- F1: guía para escribir contenido (`docs/CONTENIDO.md`).
- F0: monorepo con npm workspaces (`apps/web`, `apps/lab-agent`, `labs`).
- Sitio con Astro 7, React 19, Tailwind 4, MDX y TypeScript estricto.
- Design tokens corporativos (azul marino, gris pizarra, acento verde azulado) con modo claro y oscuro.
- Verificación de respuestas con SHA-256 y sal por pregunta (`src/lib/crypto.ts`) y sus tests.
- CI en GitHub Actions: formato, lint, tipos, tests y build.
- Documentación: arquitectura, temario, guía de contribución y política de seguridad.
