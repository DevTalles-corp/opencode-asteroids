# AGENTS.md

Clon de Asteroids en HTML5 Canvas + JavaScript puro. Sin dependencias, bundler, tests ni linter.

## Ejecutar

- Abrir `index.html` directamente o servir la carpeta: `npx serve .`
- No hay build, test ni typecheck que ejecutar. Verifica abriendo la página en el navegador.

## Estructura

- `index.html`: canvas fijo `800x600` y carga de `game.js` (script clásico, no módulo).
- `game.js`: todo el juego en un único archivo (`'use strict'`, sin `import`/`export`).
- `favicon.svg`: icono.

## Convenciones y trampas

- El tamaño del canvas está duplicado: atributos `width`/`height` en `index.html` y constantes `W`/`H` en `game.js`. Si cambias uno, cambia el otro.
- `game.js` depende del DOM al cargar (`getElementById('canvas')` en la primera línea): debe cargarse con el `<script>` al final del `<body>`.
- Arrays indexados por tamaño de asteroide (1=pequeño, 2=mediano, 3=grande): `RADII`, `SPEEDS`, `POINTS`. El índice `0` es un placeholder; mantener los tres arrays alineados al añadir tamaños.
- Estados del juego en `state`: `'playing' | 'dead' | 'gameover'`. `initGame()` reinicia todo; `killShip()` gestiona vidas/respawn.
- Input: `keys` (tecla mantenida) y `justPressed` consumido de una sola lectura con `pressed(code)`. No leas `justPressed` directamente para acciones de un solo disparo.
- Loop principal con `requestAnimationFrame`; `dt` en segundos y limitado a `0.05` para evitar saltos tras pestañas inactivas.
- Textos de interfaz y comentarios en español.

## Aviso sobre el README

`README.md` menciona power-ups y "estrella fugaz", pero no existen en `game.js`. Trata el código como fuente de verdad.
