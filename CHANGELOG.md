# Changelog

Todos los cambios notables de este proyecto se documentan aquí.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[SemVer](https://semver.org/lang/es/).

## [Unreleased]

### Añadido

- F0: monorepo con npm workspaces (`apps/web`, `apps/lab-agent`, `labs`).
- Sitio con Astro 7, React 19, Tailwind 4, MDX y TypeScript estricto.
- Design tokens corporativos (azul marino, gris pizarra, acento verde azulado) con modo claro y oscuro.
- Verificación de respuestas con SHA-256 y sal por pregunta (`src/lib/crypto.ts`) y sus tests.
- CI en GitHub Actions: formato, lint, tipos, tests y build.
- Documentación: arquitectura, temario, guía de contribución y política de seguridad.
