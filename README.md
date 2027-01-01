# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Al destruir asteroides pueden aparecer power-ups de triple disparo o velocidad, y un platillo enemigo cruza la pantalla disparando hacia la nave.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `Q` `E`   | Cambiar skin de la nave |
| `Shift`   | Escudo     |

## Puntuación

| Objetivo  | Puntos |
| --------- | ------ |
| Asteroide grande  | 20  |
| Asteroide mediano | 50  |
| Asteroide pequeño | 100 |
| Platillo enemigo  | 200 |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-ups soltados por algunos asteroides (uno activo a la vez, tipo al azar):
  - **Triple disparo** (cian): la nave dispara 3 balas en abanico (±12°) durante 5 segundos
  - **Velocidad** (ámbar): duplica giro y propulsión durante 5 segundos
- 4 skins de nave (clásica, neón, ámbar y caza) con cambio en partida y persistencia en `localStorage`
- Platillo enemigo que cruza la pantalla y dispara hacia la nave
- Escudo de energía que bloquea los proyectiles enemigos mientras se mantiene pulsado `Shift`; se recarga al desactivarlo
