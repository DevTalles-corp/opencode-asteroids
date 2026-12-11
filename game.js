'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

// ── Skins ─────────────────────────────────────────────────────────────────────
const SKINS = [
  {
    name:  'CLÁSICA',
    color: '#fff',
    flame: 'rgba(255, 130, 0, 0.85)',
    shape: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
    scale: 1,
    scoreMult: 1,
  },
  {
    name:  'INTERCEPTOR',
    color: '#3ff',
    flame: 'rgba(0, 200, 255, 0.85)',
    shape: [[24, 0], [0, -5], [-10, -12], [-6, -2], [-12, 0], [-6, 2], [-10, 12], [0, 5]],
    scale: 1,
    scoreMult: 1,
  },
  {
    name:  'LANZADERA',
    color: '#8f8',
    flame: 'rgba(120, 255, 120, 0.85)',
    shape: [[18, 0], [12, -6], [-4, -8], [-10, -13], [-8, 0], [-10, 13], [-4, 8], [12, 6]],
    scale: 1,
    scoreMult: 1,
  },
  {
    name:  'FANTASMA',
    color: '#f8f',
    flame: 'rgba(255, 120, 255, 0.85)',
    shape: [[16, 0], [8, -8], [-6, -10], [-12, 0], [-6, 10], [8, 8]],
    scale: 1,
    scoreMult: 1,
  },
  {
    name:  'VIOLETA',
    color: '#b4f',
    flame: 'rgba(190, 90, 255, 0.85)',
    shape: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
    scale: 2,
    scoreMult: 2,
  },
];

function traceShape(shape) {
  ctx.beginPath();
  ctx.moveTo(shape[0][0], shape[0][1]);
  for (let i = 1; i < shape.length; i++) ctx.lineTo(shape[i][0], shape[i][1]);
  ctx.closePath();
}

// ── Power-ups ─────────────────────────────────────────────────────────────────
const POWERUP_RADIUS      = 12;
const POWERUP_TTL         = 10;   // segundos antes de desaparecer sin recoger
const POWERUP_DROP_CHANCE = 0.15; // probabilidad de soltar al destruir un asteroide
const POWERUP_TYPES       = ['speed', 'shield', 'triple'];
const SPEED_DURATION      = 5;    // duración del boost de velocidad
const SPEED_MULTIPLIER    = 2;    // multiplicador de empuje
const SHIELD_DURATION     = 6;    // duración del escudo
const TRIPLE_DURATION     = 5;    // duración del disparo triple
const TRIPLE_SPREAD       = 0.12; // rad, apertura de cada bala lateral

// ── Estrella fugaz ────────────────────────────────────────────────────────────
const SHOOTING_STAR_RADIUS      = 10;
const SHOOTING_STAR_SPEED       = 260;
const SHOOTING_STAR_TTL         = 4.5;
const SHOOTING_STAR_POINTS      = 150;
const SHOOTING_STAR_SPAWN_MIN   = 10;
const SHOOTING_STAR_SPAWN_MAX   = 18;
const SHOOTING_STAR_TRAIL       = 42;

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() {
    this.skin = 0;
    this.reset();
  }

  applySkin() {
    const skin = SKINS[this.skin];
    this.scale = skin.scale || 1;
    this.scoreMult = skin.scoreMult || 1;
    this.radius = 12 * this.scale;
  }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.applySkin();
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedTimer    = 0;
    this.shieldTimer   = 0;
    this.tripleTimer   = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedTimer    > 0) this.speedTimer    -= dt;
    if (this.shieldTimer   > 0) this.shieldTimer   -= dt;
    if (this.tripleTimer   > 0) this.tripleTimer   -= dt;

    const ROT    = 3.5;   // rad/s
    const THRUST = 260;   // px/s²
    const DRAG   = 0.987;
    const thrust = THRUST * (this.speedTimer > 0 ? SPEED_MULTIPLIER : 1);

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * thrust * dt;
      this.vy += Math.sin(this.angle) * thrust * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21 * this.scale;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleTimer <= 0) return [new Bullet(ox, oy, this.angle)];
    return [
      new Bullet(ox, oy, this.angle - TRIPLE_SPREAD),
      new Bullet(ox, oy, this.angle),
      new Bullet(ox, oy, this.angle + TRIPLE_SPREAD),
    ];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.shieldTimer > 0) this.drawShield();

    ctx.rotate(this.angle);
    ctx.scale(this.scale, this.scale);
    const skin = SKINS[this.skin];
    ctx.strokeStyle = skin.color;
    ctx.lineWidth   = 1.5 / this.scale;
    ctx.lineJoin    = 'round';

    // Silueta según la skin activa
    traceShape(skin.shape);
    ctx.stroke();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = skin.flame;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawShield() {
    const pulse = 1 + Math.sin(this.shieldTimer * 10) * 0.06;
    const r     = (this.radius + 9) * pulse;
    // Parpadeo suave en el último segundo
    const fading = this.shieldTimer <= 1 && Math.floor(this.shieldTimer * 8) % 2 === 0;
    const alpha  = fading ? 0.35 : 0.75;

    ctx.strokeStyle = `rgba(68, 170, 255, ${alpha})`;
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── PowerUp ───────────────────────────────────────────────────────────────────
class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x      = x;
    this.y      = y;
    this.type   = type;
    this.radius = POWERUP_RADIUS;
    this.ttl    = POWERUP_TTL;
    this.rot    = 0;
    this.dead   = false;
  }

  update(dt) {
    this.rot += 3 * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadea cuando está a punto de desaparecer
    if (this.ttl < 2.5 && Math.floor(this.ttl * 8) % 2 === 0) return;

    const pulse = 1 + Math.sin(this.rot * 2) * 0.12;
    const r = this.radius * pulse;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.lineWidth = 1.5;

    if (this.type === 'shield') this.drawShieldIcon(r);
    else if (this.type === 'triple') this.drawTripleIcon(r);
    else this.drawSpeedIcon(r);

    ctx.restore();
  }

  drawSpeedIcon(r) {
    ctx.strokeStyle = '#3ff';

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Doble chevrón apuntando a la derecha: símbolo de velocidad
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo( 0,  0);
    ctx.lineTo(-6,  6);
    ctx.moveTo( 0, -6);
    ctx.lineTo( 6,  0);
    ctx.lineTo( 0,  6);
    ctx.stroke();
  }

  drawShieldIcon(r) {
    ctx.strokeStyle = '#4af';

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Silueta de escudo
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo( 0, -9);
    ctx.lineTo( 6, -6);
    ctx.lineTo( 6,  1);
    ctx.quadraticCurveTo(6, 7, 0, 9);
    ctx.quadraticCurveTo(-6, 7, -6, 1);
    ctx.closePath();
    ctx.stroke();
  }

  drawTripleIcon(r) {
    ctx.strokeStyle = '#f6f';

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Tres rayos divergentes: símbolo de disparo triple
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo( 6, 0);
    ctx.moveTo(-6, 0);
    ctx.lineTo( 5, -7);
    ctx.moveTo(-6, 0);
    ctx.lineTo( 5,  7);
    ctx.stroke();
  }
}

// ── ShootingStar ──────────────────────────────────────────────────────────────
class ShootingStar {
  constructor(x, y, vx, vy) {
    this.x      = x;
    this.y      = y;
    this.vx     = vx;
    this.vy     = vy;
    this.radius = SHOOTING_STAR_RADIUS;
    this.ttl    = SHOOTING_STAR_TTL;
    this.dead   = false;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;

    const margin = this.radius + SHOOTING_STAR_TRAIL;
    if (
      this.ttl <= 0 ||
      this.x < -margin || this.x > W + margin ||
      this.y < -margin || this.y > H + margin
    ) {
      this.dead = true;
    }
  }

  draw() {
    const speed = Math.hypot(this.vx, this.vy) || 1;
    const ux = this.vx / speed;
    const uy = this.vy / speed;
    const tailX = this.x - ux * SHOOTING_STAR_TRAIL;
    const tailY = this.y - uy * SHOOTING_STAR_TRAIL;

    ctx.save();
    ctx.lineCap = 'round';

    // Estela
    const gradient = ctx.createLinearGradient(tailX, tailY, this.x, this.y);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
    gradient.addColorStop(1, 'rgba(255, 245, 180, 0.9)');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    // Cabeza
    ctx.fillStyle = '#fff8c8';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerups, shootingStars;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let shootingStarTimer;
let skinToastTimer;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function resetShootingStarTimer() {
  shootingStarTimer = rand(SHOOTING_STAR_SPAWN_MIN, SHOOTING_STAR_SPAWN_MAX);
}

function spawnShootingStar() {
  const edge = randInt(0, 3);
  let x, y;

  if (edge === 0) { x = -20; y = rand(0, H); }
  else if (edge === 1) { x = W + 20; y = rand(0, H); }
  else if (edge === 2) { x = rand(0, W); y = -20; }
  else { x = rand(0, W); y = H + 20; }

  const targetX = rand(W * 0.2, W * 0.8);
  const targetY = rand(H * 0.2, H * 0.8);
  const angle = Math.atan2(targetY - y, targetX - x);
  const speed = SHOOTING_STAR_SPEED + rand(-30, 30);

  shootingStars.push(new ShootingStar(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed));
}

function initGame() {
  const prevSkin = ship ? ship.skin : 0;
  ship          = new Ship();
  ship.skin     = prevSkin;
  ship.applySkin();
  bullets       = [];
  asteroids     = [];
  particles     = [];
  powerups      = [];
  shootingStars = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  skinToastTimer = 0;
  resetShootingStarTimer();
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets       = [];
  particles     = [];
  powerups      = [];
  shootingStars = [];
  resetShootingStarTimer();
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function cycleSkin() {
  ship.skin = (ship.skin + 1) % SKINS.length;
  ship.applySkin();
  skinToastTimer = 2;
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  ship.speedTimer  = 0;
  ship.shieldTimer = 0;
  ship.tripleTimer = 0;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (pressed('KeyF')) cycleSkin();
  if (skinToastTimer > 0) skinToastTimer -= dt;

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    powerups.forEach(p => p.update(dt));
    powerups = powerups.filter(p => !p.dead);
    shootingStars.forEach(s => s.update(dt));
    shootingStars = shootingStars.filter(s => !s.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    powerups.forEach(p => p.update(dt));
    powerups = powerups.filter(p => !p.dead);
    shootingStars.forEach(s => s.update(dt));
    shootingStars = shootingStars.filter(s => !s.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));
  shootingStars.forEach(s => s.update(dt));

  shootingStarTimer -= dt;
  if (shootingStarTimer <= 0) {
    spawnShootingStar();
    resetShootingStarTimer();
  }

  bullets       = bullets.filter(b => !b.dead);
  particles     = particles.filter(p => !p.dead);
  powerups      = powerups.filter(p => !p.dead);
  shootingStars = shootingStars.filter(s => !s.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += POINTS[a.size] * ship.scoreMult;
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        if (Math.random() < POWERUP_DROP_CHANCE) {
          const type = POWERUP_TYPES[randInt(0, POWERUP_TYPES.length - 1)];
          powerups.push(new PowerUp(a.x, a.y, type));
        }
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Bala vs estrella fugaz
  for (const b of bullets) {
    for (const s of shootingStars) {
      if (!s.dead && !b.dead && dist(b, s) < s.radius) {
        b.dead = true;
        s.dead = true;
        score += SHOOTING_STAR_POINTS * ship.scoreMult;
        explode(s.x, s.y, 10);
      }
    }
  }
  shootingStars = shootingStars.filter(s => !s.dead);
  bullets       = bullets.filter(b => !b.dead);

  // Nave vs power-up (refresca el temporizador correspondiente)
  for (const p of powerups) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'shield') ship.shieldTimer = SHIELD_DURATION;
      else if (p.type === 'triple') ship.tripleTimer = TRIPLE_DURATION;
      else ship.speedTimer = SPEED_DURATION;
    }
  }
  powerups = powerups.filter(p => !p.dead);

  // Nave vs asteroide / estrella fugaz
  if (ship.invincible <= 0 && ship.shieldTimer <= 0) {
    for (const a of asteroids) {
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        break;
      }
    }
    if (state === 'playing') {
      for (const s of shootingStars) {
        if (!s.dead && dist(ship, s) < ship.radius + s.radius) {
          killShip();
          break;
        }
      }
    }
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin  = SKINS[ship.skin];
  const scale = 0.45;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(scale, scale);
  ctx.strokeStyle = skin.color;
  ctx.lineWidth   = 1.2 / scale;
  ctx.lineJoin    = 'round';
  traceShape(skin.shape);
  ctx.stroke();
  ctx.restore();
}

function drawTimerBar(label, timer, duration, color, y) {
  const ratio    = Math.max(0, Math.min(1, timer / duration));
  const barColor = timer <= 1 ? '#f80' : color;

  // Track
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(14, y, 140, 8);

  // Relleno proporcional al tiempo restante
  ctx.fillStyle = barColor;
  ctx.fillRect(14, y, 140 * ratio, 8);

  // Etiqueta con el tiempo restante
  ctx.textAlign = 'left';
  ctx.font      = '12px monospace';
  ctx.fillStyle = barColor;
  ctx.fillText(`${label}  ${timer.toFixed(1)}s`, 162, y + 8);
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  if (skinToastTimer > 0) {
    const alpha = Math.min(1, skinToastTimer / 0.4);
    ctx.textAlign = 'center';
    ctx.font      = '13px monospace';
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.fillText(`SKIN: ${SKINS[ship.skin].name}`, W / 2, 48);
  }

  let barY = 36;
  if (ship.speedTimer > 0) {
    drawTimerBar('VELOCIDAD', ship.speedTimer, SPEED_DURATION, '#3ff', barY);
    barY += 20;
  }
  if (ship.shieldTimer > 0) {
    drawTimerBar('ESCUDO', ship.shieldTimer, SHIELD_DURATION, '#4af', barY);
    barY += 20;
  }
  if (ship.tripleTimer > 0)
    drawTimerBar('TRIPLE', ship.tripleTimer, TRIPLE_DURATION, '#f6f', barY);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  powerups.forEach(p => p.draw());
  shootingStars.forEach(s => s.draw());
  asteroids.forEach(a => a.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
