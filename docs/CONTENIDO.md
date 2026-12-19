# Cómo escribir contenido

## Estructura

```
apps/web/src/content/
├── levels.yaml                 # los 6 niveles (N0–N5)
├── modules/<NN-slug>.yaml      # un archivo por módulo
└── rooms/<modulo>/<NNN-slug>.mdx
```

El **id de una sala** es su ruta sin extensión, por ejemplo `03-linux/101-terminal`. Ese id forma
parte de la URL (`/salas/03-linux/101-terminal`) y de la sal del hash de cada respuesta, así que
**no renombres una sala publicada**: invalidarías sus hashes y el progreso guardado.

## Códigos

- Módulo: `CP-XXX`, por ejemplo `CP-LNX`.
- Sala: `CP-XXX-NNN`. La centena indica la dificultad: `1xx` fundamental, `2xx` intermedio,
  `3xx` avanzado y `4xx` experto.

## Frontmatter de una sala

```yaml
---
title: La terminal
code: CP-LNX-101
module: 03-linux # id del módulo (nombre del archivo .yaml)
order: 1 # orden dentro del módulo
summary: Una frase que resume la sala.
difficulty: fundamental # fundamental | intermedio | avanzado | experto
estimatedMinutes: 40
objectives:
  - Objetivo medible 1
prerequisites: [00-etica-legal/101-bienvenida]
tags: [linux, terminal]
lab: # opcional
  id: linux-basics
  kind: terminal # terminal | web | maquina-real
tasks:
  - id: t1
    title: Título de la tarea
    questions:
      - id: q1
        prompt: ¿Pregunta?
        answerHash: <npm run hash -- 03-linux/101-terminal t1/q1 "respuesta">
        format: '***'
        points: 10
        caseSensitive: false
        hints:
          - text: Pista
            cost: 2
        explanation: Se muestra al acertar.
---
```

## Cuerpo MDX

Cada tarea del frontmatter se desarrolla en el cuerpo dentro de `<Task id="…">`. Las preguntas se
muestran automáticamente al final de cada tarea.

```mdx
<Task id="t1">

Teoría en Markdown, tablas, listas y bloques de código.

<Callout type="tip" title="Consejo">
  Texto
</Callout>

</Task>
```

Tipos de `Callout`: `info`, `tip`, `warning`, `danger` y `legal`.

## Respuestas

1. Genera el hash: `npm run hash -- <salaId> <tarea>/<pregunta> "respuesta"`.
2. Pega el resultado en `answerHash`.
3. **Nunca** escribas la respuesta en el repositorio. El esquema rechaza cualquier campo
   desconocido, como `answer:`, y el build falla.
