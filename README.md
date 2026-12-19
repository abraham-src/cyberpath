# CyberPath Academy

> Plataforma **gratuita y de código abierto** para aprender ciberseguridad y hacking ético
> desde cero hasta un nivel profesional, combinando teoría, laboratorios en tiempo real y
> evaluaciones.

![Estado](https://img.shields.io/badge/estado-en%20desarrollo-b45309)
![Licencia](https://img.shields.io/badge/licencia-MIT-0e9f8f)

<!-- Capturas: se añadirán al terminar la fase F1 -->

## ¿Qué es?

CyberPath es un programa de formación estructurado en **6 niveles y más de 30 módulos**, que
van desde "cómo funciona una computadora" hasta Active Directory, forense, seguridad en IA y
preparación para certificaciones:

- **Teoría + práctica real**: cada sala incluye tareas verificables, pistas y flags.
- **Laboratorios desde la página**: terminal web conectada a contenedores Docker en tu máquina.
- **Escenarios de ataques a empresas** en formato purple team: cómo ocurren y cómo se evitan.
- **Arsenal**: guías de herramientas de Kali Linux, BlackArch y del ecosistema profesional.
- **Panel personal**: progreso, competencias, insignias y racha diaria.

Consulta el [temario completo](docs/TEMARIO.md) y la [arquitectura](docs/ARQUITECTURA.md).

## Stack

| Capa       | Tecnología                                                    |
| ---------- | ------------------------------------------------------------- |
| Sitio      | [Astro 7](https://astro.build) (estático) + islas de React 19 |
| Estilos    | Tailwind CSS 4                                                |
| Contenido  | MDX + colecciones validadas con Zod                           |
| Calidad    | TypeScript estricto, ESLint, Prettier, Vitest, GitHub Actions |
| Labs       | Docker Compose + agente local (`apps/lab-agent`)              |
| Despliegue | Cloudflare Pages + Cloudflare Access                          |

## Cómo correrlo

Requisitos: Node.js 22.23 o superior (recomendado 24) y Docker para los laboratorios.

```bash
git clone https://github.com/abraham-src/cyberpath.git
cd cyberpath
npm install
npm run dev        # http://localhost:4321
```

| Comando                          | Qué hace                                    |
| -------------------------------- | ------------------------------------------- |
| `npm run dev`                    | Servidor de desarrollo                      |
| `npm run build`                  | Genera el sitio estático en `apps/web/dist` |
| `npm test`                       | Tests unitarios                             |
| `npm run lint` / `npm run check` | Lint y verificación de tipos                |

## Estructura

```
apps/web         Sitio (Astro)
apps/lab-agent   Agente local para laboratorios en la página
labs/            Laboratorios Docker (solo 127.0.0.1)
docs/            Arquitectura y temario
```

## Roadmap

- [x] **F0**: base del proyecto, tooling y CI
- [ ] **F1**: modelo de contenido, diseño corporativo y navegación
- [ ] **F2**: preguntas, pistas, flags y progreso
- [ ] **F3**: panel personal, puntos, insignias y racha
- [ ] **F4**: buscador, glosario, cheat sheets y Arsenal
- [ ] **F-LAB**: agente local + terminal web
- [ ] **F5**: niveles N0 y N1 completos
- [ ] **F6**: laboratorios web y escenarios de ataques a empresas
- [ ] **F7**: estructura base de N2–N5 y sección de actualidad
- [ ] **F8**: despliegue en Cloudflare Pages + Access

## Uso ético

Todo el contenido está pensado para practicar **en laboratorios propios o con autorización
escrita**. Acceder sin permiso a sistemas ajenos es delito; en México está tipificado en los
arts. 211 bis 1 a 7 del Código Penal Federal.

## Licencia

[MIT](LICENSE)
