# Cómo contribuir

## Flujo de trabajo

1. Crea una rama desde `main`: `feature/<descripción>`, `fix/<descripción>` o `content/<sala>`.
2. Haz commits pequeños con [Conventional Commits](https://www.conventionalcommits.org/es/):
   `feat:`, `fix:`, `content:`, `docs:`, `chore:`, `ci:`, `test:`, `refactor:`.
3. Abre un pull request. La CI (formato, lint, tipos, tests y build) debe pasar.

## Reglas de contenido

- **Nunca** escribas respuestas ni flags en texto plano: usa `npm run hash` (disponible desde la fase F2).
- Los laboratorios publican puertos solo en `127.0.0.1`.
- Todo ejercicio ofensivo debe tener su contraparte defensiva: cómo se detecta y cómo se evita.

## Desarrollo local

```bash
npm install
npm run dev      # http://localhost:4321
npm test
npm run lint
npm run check
npm run build
```
