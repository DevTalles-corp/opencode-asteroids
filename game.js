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

// ── Skins de la nave ──────────────────────────────────────────────────────────
function classicPath(ctx) {
  ctx.beginPath();
  ctx.moveTo( 20,  0);   // nariz
  ctx.lineTo(-12, -9);   // ala izquierda
  ctx.lineTo( -7,  0);   // muesca trasera
  ctx.lineTo(-12,  9);   // ala derecha
  ctx.closePath();
}

function fighterPath(ctx) {
  ctx.beginPath();
  ctx.moveTo( 22,   0);  // nariz
  ctx.lineTo( -4,  -5);
  ctx.lineTo(-10, -12);  // punta del ala izquierda
  ctx.lineTo(-14,  -4);
  ctx.lineTo( -9,   0);  // muesca trasera
  ctx.lineTo(-14,   4);
  ctx.lineTo(-10,  12);  // punta del ala derecha
  ctx.lineTo( -4,   5);
  ctx.closePath();
}

const SKINS = [
  { id: 'classic', name: 'CLÁSICA', color: '#fff',    flame: 'rgba(255, 130, 0, 0.85)',  path: classicPath },
  { id: 'neon',    name: 'NEÓN',    color: '#5ff',    flame: 'rgba(0, 255, 255, 0.85)',  path: classicPath },
  { id: 'amber',   name: 'ÁMBAR',   color: '#ffb020', flame: 'rgba(255, 180, 0, 0.85)',  path: classicPath },
  { id: 'fighter', name: 'CAZA',    color: '#9f6',    flame: 'rgba(150, 255, 100, 0.85)', path: fighterPath },
];

const SKIN_KEY = 'asteroids-skin';
let skinIndex = loadSkinIndex();
let skinNotice = 0;

function loadSkinIndex() {
  try {
    const saved = parseInt(localStorage.getItem(SKIN_KEY), 10);
    return Number.isInteger(saved) && saved >= 0 && saved < SKINS.length ? saved : 0;
  } catch {
    return 0;
  }
}

function selectSkin(index) {
  skinIndex = index;
  skinNotice = 1.5;
  try {
    localStorage.setItem(SKIN_KEY, String(skinIndex));
  } catch {
    // Sin almacenamiento disponible: la skin solo dura la sesión
  }
}

function drawFlame(ctx, color) {
  if (Math.random() <= 0.35) return;
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(-8 - rand(6, 14), 0);
  ctx.lineTo(-8,  4);
  ctx.strokeStyle = color;
  ctx.stroke();
}

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle, { speed = 520, ttl = 1.1, color = '#fff' } = {}) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.ttl  = ttl;
    this.radius = 2;
    this.color = color;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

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

// ── Power-up ──────────────────────────────────────────────────────────────────
const POWERUP_DURATION    = 5;    // s
const POWERUP_DROP_CHANCE = 0.25;
const POWERUP_TTL         = 10;   // s en pantalla

function drawTripleIcon() {
  for (const a of [-0.4, 0, 0.4]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(a) * 8, -Math.cos(a) * 8);
    ctx.stroke();
  }
}

function drawSpeedIcon() {
  ctx.beginPath();
  ctx.moveTo(2, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(1, 0);
  ctx.lineTo(-2, 8);
  ctx.lineTo(5, -1);
  ctx.lineTo(0, -1);
  ctx.closePath();
  ctx.fill();
}

const POWERUP_TYPES = {
  triple: { color: '#4ff',    fill: 'rgba(79, 255, 255, 0.15)',  drawIcon: drawTripleIcon },
  speed:  { color: '#ffd34d', fill: 'rgba(255, 211, 77, 0.15)', drawIcon: drawSpeedIcon },
};

class PowerUp {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 12;
    this.type = Math.random() < 0.5 ? 'triple' : 'speed';
    this.ttl = POWERUP_TTL;
    this.dead = false;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rot = 0;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += dt * 2;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadeo cuando está a punto de desaparecer
    if (this.ttl < 3 && Math.floor(this.ttl * 8) % 2 === 0) return;

    const style = POWERUP_TYPES[this.type];
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = style.fill;
    ctx.fill();
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = style.color;
    ctx.lineCap = 'round';
    style.drawIcon();

    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
const SHIELD_RADIUS     = 26;
const SHIELD_DURATION   = 3;    // segundos de escudo con la carga completa
const SHIELD_RECHARGE   = 4;    // segundos para recargar del todo
const SHIELD_MIN_CHARGE = 0.1;  // carga mínima para poder activarlo

class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.tripleTimer     = 0;
    this.speedBoostTimer = 0;
    this.dead          = false;
    this.shieldEnergy  = 1;
    this.shieldActive  = false;
    this.shieldHit     = 0;
  }

  applyPowerUp(type) {
    if (type === 'triple') this.tripleTimer = POWERUP_DURATION;
    else this.speedBoostTimer = POWERUP_DURATION;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible     > 0) this.invincible     = Math.max(0, this.invincible - dt);
    if (this.shootCooldown  > 0) this.shootCooldown  -= dt;
    if (this.tripleTimer    > 0) this.tripleTimer    = Math.max(0, this.tripleTimer - dt);
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;

    this.updateShield(dt);

    const boost  = this.speedBoostTimer > 0 ? 2 : 1;
    const ROT    = 3.5 * boost;   // rad/s
    const THRUST = 260 * boost;   // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  updateShield(dt) {
    if (this.shieldHit > 0) this.shieldHit -= dt;

    const wantsShield = keys['ShiftLeft'] || keys['ShiftRight'];
    if (!this.shieldActive && wantsShield && this.shieldEnergy >= SHIELD_MIN_CHARGE)
      this.shieldActive = true;

    if (this.shieldActive) {
      if (!wantsShield) {
        this.shieldActive = false;
      } else {
        this.shieldEnergy -= dt / SHIELD_DURATION;
        if (this.shieldEnergy <= 0) {
          this.shieldEnergy = 0;
          this.shieldActive = false;
        }
      }
    } else if (this.shieldEnergy < 1) {
      this.shieldEnergy = Math.min(1, this.shieldEnergy + dt / SHIELD_RECHARGE);
    }
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleTimer > 0) {
      const SPREAD = 0.21; // ±12°
      return [-SPREAD, 0, SPREAD].map(offset => new Bullet(ox, oy, this.angle + offset));
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = SKINS[skinIndex];

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = this.tripleTimer > 0     ? '#4ff'
                    : this.speedBoostTimer > 0 ? '#ffd34d'
                    : skin.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    skin.path(ctx);
    ctx.stroke();

    // Llama del propulsor
    if (this.thrusting) drawFlame(ctx, skin.flame);

    // Escudo
    if (this.shieldActive) {
      const hit = this.shieldHit > 0;
      ctx.beginPath();
      ctx.arc(0, 0, SHIELD_RADIUS, 0, Math.PI * 2);
      ctx.strokeStyle = hit ? 'rgba(255,255,255,0.95)' : 'rgba(0,200,255,0.75)';
      ctx.lineWidth   = hit ? 2.5 : 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Platillo enemigo ──────────────────────────────────────────────────────────
const SAUCER_RADIUS        = 16;
const SAUCER_SPEED         = 90;
const SAUCER_FIRE_INTERVAL = 1.6;
const SAUCER_POINTS        = 200;
const SAUCER_DELAY_MIN     = 12;
const SAUCER_DELAY_MAX     = 20;

class Saucer {
  constructor() {
    const fromLeft = Math.random() < 0.5;
    this.x = fromLeft ? -SAUCER_RADIUS : W + SAUCER_RADIUS;
    this.y = rand(60, H - 60);
    this.vx = (fromLeft ? 1 : -1) * SAUCER_SPEED;
    this.vy = rand(-30, 30);
    this.radius = SAUCER_RADIUS;
    this.fireTimer = rand(0.6, 1.2);
  }

  update(dt, target) {
    this.x += this.vx * dt;
    this.y = wrap(this.y + this.vy * dt, H);
    if (!target) return [];

    this.fireTimer -= dt;
    if (this.fireTimer > 0) return [];
    this.fireTimer = SAUCER_FIRE_INTERVAL;
    // Diferencia más corta en el espacio toroidal
    const dx = wrap(target.x - this.x + W / 2, W) - W / 2;
    const dy = wrap(target.y - this.y + H / 2, H) - H / 2;
    const aim = Math.atan2(dy, dx) + rand(-0.12, 0.12);
    return [new Bullet(this.x, this.y, aim, { speed: 240, ttl: 3.5, color: '#ff5a5a' })];
  }

  offscreen() {
    return this.x < -SAUCER_RADIUS * 2 || this.x > W + SAUCER_RADIUS * 2;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(6, -7);
    ctx.lineTo(16, 0);
    ctx.lineTo(6, 6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.moveTo(-6, -7);
    ctx.lineTo(-4, -12);
    ctx.lineTo(4, -12);
    ctx.lineTo(6, -7);
    ctx.stroke();
    ctx.restore();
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

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, enemyBullets, asteroids, particles, powerups, saucer;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer, saucerTimer;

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

function initGame() {
  ship         = new Ship();
  bullets      = [];
  enemyBullets = [];
  asteroids = [];
  particles = [];
  powerups     = [];
  saucer       = null;
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  saucerTimer = rand(SAUCER_DELAY_MIN, SAUCER_DELAY_MAX);
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets      = [];
  enemyBullets = [];
  particles    = [];
  powerups     = [];
  saucer       = null;
  saucerTimer  = rand(SAUCER_DELAY_MIN, SAUCER_DELAY_MAX);
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  enemyBullets = [];
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

function updateSaucer(dt) {
  if (!saucer) {
    saucerTimer -= dt;
    if (saucerTimer <= 0) {
      saucer = new Saucer();
      saucerTimer = rand(SAUCER_DELAY_MIN, SAUCER_DELAY_MAX);
    }
    return;
  }

  const shots = saucer.update(dt, state === 'playing' ? ship : null);
  enemyBullets.push(...shots);
  if (saucer.offscreen()) saucer = null;
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (skinNotice > 0) skinNotice -= dt;

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    enemyBullets.forEach(b => b.update(dt));
    enemyBullets = enemyBullets.filter(b => !b.dead);
    asteroids.forEach(a => a.update(dt));
    updateSaucer(dt);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Cambiar skin
  if (pressed('KeyQ')) selectSkin((skinIndex - 1 + SKINS.length) % SKINS.length);
  if (pressed('KeyE')) selectSkin((skinIndex + 1) % SKINS.length);

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  enemyBullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));
  updateSaucer(dt);

  bullets      = bullets.filter(b => !b.dead);
  enemyBullets = enemyBullets.filter(b => !b.dead);
  particles    = particles.filter(p => !p.dead);
  powerups     = powerups.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += POINTS[a.size];
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        if (Math.random() < POWERUP_DROP_CHANCE && !powerups.some(p => !p.dead)) {
          powerups.push(new PowerUp(a.x, a.y));
        }
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);

  // Bala vs platillo
  if (saucer) {
    for (const b of bullets) {
      if (!b.dead && dist(b, saucer) < saucer.radius) {
        b.dead = true;
        score += SAUCER_POINTS;
        explode(saucer.x, saucer.y, 10);
        saucer = null;
        break;
      }
    }
  }
  bullets = bullets.filter(b => !b.dead);

  // Bala enemiga vs escudo / nave
  for (const b of enemyBullets) {
    if (ship.shieldActive && dist(b, ship) < SHIELD_RADIUS + b.radius) {
      b.dead = true;
      ship.shieldHit = 0.2;
      explode(b.x, b.y, 4);
    } else if (ship.invincible <= 0 && dist(b, ship) < ship.radius + b.radius) {
      b.dead = true;
      killShip();
      break;
    }
  }
  enemyBullets = enemyBullets.filter(b => !b.dead);

  // Nave vs power-up
  for (const p of powerups) {
    if (dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      ship.applyPowerUp(p.type);
    }
  }
  powerups = powerups.filter(p => !p.dead);

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        break;
      }
    }
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = SKINS[skinIndex];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(0.45, 0.45);
  ctx.strokeStyle = skin.color;
  ctx.lineWidth   = 1.2 / 0.45;
  ctx.lineJoin    = 'round';
  skin.path(ctx);
  ctx.stroke();
  ctx.restore();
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

  if (ship.tripleTimer > 0) {
    ctx.fillStyle = '#4ff';
    ctx.textAlign = 'left';
    ctx.fillText(`TRIPLE ${ship.tripleTimer.toFixed(1)}s`, 14, 46);
  }

  if (ship.speedBoostTimer > 0) {
    ctx.fillStyle = '#ffd34d';
    ctx.textAlign = 'center';
    ctx.fillText(`VELOCIDAD ${ship.speedBoostTimer.toFixed(1)}s`, W / 2, 48);
  }

  if (skinNotice > 0) {
    ctx.textAlign = 'right';
    ctx.font      = '13px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(`SKIN: ${SKINS[skinIndex].name}  (Q/E)`, W - 14, H - 14);
  }

  drawShieldMeter();
}

function drawShieldMeter() {
  const x = 14, y = H - 26, w = 120, h = 8;
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText('ESCUDO', x, y - 5);

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = '#00c8ff';
  ctx.fillRect(x + 1, y + 1, (w - 2) * ship.shieldEnergy, h - 2);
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
  asteroids.forEach(a => a.draw());
  if (saucer) saucer.draw();
  bullets.forEach(b => b.draw());
  enemyBullets.forEach(b => b.draw());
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
