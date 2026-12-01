# AGENTS.md

## Ejecución y verificación

- No hay dependencias, bundler, tests, lint ni scripts de build: `index.html` carga `game.js` como script clásico.
- Para probar cambios, abre `index.html` en el navegador o ejecuta `npx serve .` y visita `http://localhost:3000`. La verificación es manual.

## Estructura y estado

- `game.js` contiene todo el juego: entidades, estado, `update`, `draw` y el loop. `index.html` solo define el canvas y carga el script.
- `W`/`H` en `game.js` deben coincidir con `width`/`height` del canvas en `index.html`.
- Estados: `playing` | `dead` | `gameover`. En `gameover`, `Space` reinicia la partida.
- Input: `keys[code]` para acciones mantenidas; `pressed(code)` consume `justPressed` (un solo uso por frame). Disparar usa `pressed('Space')`.

## Reglas del juego

- El espacio es toroidal: nave, balas y asteroides usan `wrap`; las partículas no.
- `size` indexa `RADII`, `SPEEDS` y `POINTS`: 3 = grande (20), 2 = mediano (50), 1 = pequeño (100). `split()` genera dos asteroides del tamaño inferior; el tamaño 1 desaparece.
- `spawnAsteroids()` evita aparecer asteroides a menos de 130 px del centro. El nivel avanza cuando no quedan asteroides.
- `dt` se limita a 0.05 s y el primer frame es 0.
- El README menciona power-ups y estrella fugaz, pero `game.js` no los implementa: prioriza el código.
