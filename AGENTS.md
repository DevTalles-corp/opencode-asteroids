# AGENTS.md

## Project

Vanilla HTML5 Canvas clone of Asteroids. No build step, no bundler, no dependencies, no tests, no linter. No `package.json`.

## Run

```bash
npx serve .        # or open index.html directly
```

## Structure

- `index.html` — loads `game.js` via a plain `<script>` tag (no ES modules, no `type="module"`). All CSS is inline.
- `game.js` — the entire game (input, entities, game loop, HUD). Single file, `'use strict'`.
- `favicon.svg` — site icon, referenced from `index.html`.

## Gotchas

- Canvas size is duplicated: `width="800" height="600"` in `index.html` AND `const W = 800; const H = 600;` in `game.js`. Keep both in sync when resizing.
- No module system: `game.js` uses top-level `class`/`const` and relies on `index.html` running it last. Don't convert to ESM imports without also changing the script tag.
- Game state machine lives in a single global `state` variable: `'playing' | 'dead' | 'gameover'`. Death (`killShip`) sets `'dead'` with a `deadTimer`; game over is restarted by pressing Space from `update()`.
- `game.js` also defines a `ShootingStar` asteroid type (extends `Asteroid`): one spawns per level, moves much faster, fades and dies after `SHOOTING_STAR_TTL` seconds, and does not split when destroyed.
