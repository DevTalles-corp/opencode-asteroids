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
const POWERUP_MAX_ON_SCREEN = 2;  // máx. power-ups simultáneos
const SPEED_BOOST_DURATION = 5;   // segundos de "Velocidad"
const SPEED_BOOST_MULT    = 2;    // multiplicador de empuje
const TRIPLE_SHOT_DURATION = 5;   // segundos de "Disparo triple"
const TRIPLE_SHOT_GAP      = 10;  // separación lateral entre balas
const SHOOTING_STAR_TTL   = 5;    // segundos antes de desvanecerse
const SHIELD_MAX_ENERGY    = 100;  // energía máxima del escudo
const SHIELD_DRAIN_RATE    = 40;   // energía/s consumida estando activo
const SHIELD_RECHARGE_RATE = 18;   // energía/s recuperada estando inactivo
const SHIELD_RECHARGE_DELAY = 0.6; // s antes de recargar tras soltar/agotar
const SHIELD_RADIUS        = 30;   // radio visual y de colisión
const SHIELD_HIT_COST      = 20;   // energía extra por impacto bloqueado

// ── Skins ─────────────────────────────────────────────────────────────────────
const SKIN_KEY = 'asteroids.skin';

const SKINS = [
  {
    name: 'Clásica',
    color: '#fff',
    flame: 'rgba(255,130,0,0.85)',
    scale: 1,
    scoreMult: 1,
    drawBody() {
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    name: 'Flecha',
    color: '#0cf',
    flame: 'rgba(0,200,255,0.9)',
    scale: 1,
    scoreMult: 1,
    drawBody() {
      ctx.beginPath();
      ctx.moveTo( 22,  0);
      ctx.lineTo(-10, -11);
      ctx.lineTo(-16,  0);
      ctx.lineTo(-10,  11);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    name: 'Interceptor',
    color: '#ff4fd8',
    flame: 'rgba(255,79,216,0.9)',
    scale: 1,
    scoreMult: 1,
    drawBody() {
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo( -4, -12);
      ctx.lineTo(-12,  -6);
      ctx.lineTo(-12,   6);
      ctx.lineTo( -4,  12);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    name: 'Stealth',
    color: '#5fff5f',
    flame: 'rgba(95,255,95,0.85)',
    scale: 1,
    scoreMult: 1,
    drawBody() {
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-14,  -4);
      ctx.lineTo(-10, -11);
      ctx.lineTo( -6,   0);
      ctx.lineTo(-10,  11);
      ctx.lineTo(-14,   4);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    name: 'Lanza',
    color: '#ffd23f',
    flame: 'rgba(255,210,63,0.9)',
    scale: 1,
    scoreMult: 1,
    drawBody() {
      ctx.beginPath();
      ctx.moveTo( 22,  0);
      ctx.lineTo(-12, -7);
      ctx.lineTo(-12,  7);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    name: 'Titán',
    color: '#b44dff',
    flame: 'rgba(180,77,255,0.9)',
    scale: 2,
    scoreMult: 2,
    drawBody() {
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -10);
      ctx.lineTo( -6,   0);
      ctx.lineTo(-12,  10);
      ctx.closePath();
      ctx.stroke();
      // alas extra para distinguirla
      ctx.beginPath();
      ctx.moveTo( 2, -8);
      ctx.lineTo(-10, -16);
      ctx.lineTo(-14, -10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo( 2,  8);
      ctx.lineTo(-10,  16);
      ctx.lineTo(-14,  10);
      ctx.stroke();
    },
  },
];

let currentSkin = 0;
try {
  const saved = parseInt(localStorage.getItem(SKIN_KEY), 10);
  if (Number.isInteger(saved) && saved >= 0 && saved < SKINS.length)
    currentSkin = saved;
} catch (e) {}

function cycleSkin() {
  currentSkin = (currentSkin + 1) % SKINS.length;
  try { localStorage.setItem(SKIN_KEY, String(currentSkin)); } catch (e) {}
}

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

// ── Estrella fugaz ────────────────────────────────────────────────────────────
class ShootingStar extends Asteroid {
  constructor(x, y) {
    super(x, y, 1);
    this.radius = 10;
    const speed = rand(180, 240);
    this.vx = Math.cos(this.rot) * speed;
    this.vy = Math.sin(this.rot) * speed;
    this.life = SHOOTING_STAR_TTL;
    this.ttl  = this.life;
  }

  update(dt) {
    super.update(dt);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  split() { return []; }

  draw() {
    const alpha = Math.max(this.ttl / this.life, 0);
    const speed = Math.hypot(this.vx, this.vy) || 1;
    const ux = this.vx / speed;
    const uy = this.vy / speed;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Estela orientada en sentido contrario a la velocidad
    ctx.strokeStyle = '#ff4fd8';
    ctx.lineWidth   = 1.5;
    ctx.lineCap     = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - ux * 26, this.y - uy * 26);
    ctx.stroke();

    // Destello en 4 puntas
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.beginPath();
    ctx.moveTo(-this.radius, 0);
    ctx.lineTo(-3, 0);
    ctx.lineTo(0, -this.radius);
    ctx.lineTo(0, -3);
    ctx.lineTo(this.radius, 0);
    ctx.lineTo(3, 0);
    ctx.lineTo(0, this.radius);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fillStyle = '#ff4fd8';
    ctx.strokeStyle = '#ff4fd8';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fill();

    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  get scale() { return SKINS[currentSkin].scale || 1; }
  get scoreMult() { return SKINS[currentSkin].scoreMult || 1; }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;
    this.tripleShot    = 0;
    this.shieldEnergy  = SHIELD_MAX_ENERGY;
    this.shieldActive  = false;
    this.shieldRechargeDelay = 0;
    this.dead          = false;
  }

  get radius() { return 12 * this.scale; }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;

    // Escudo: se mantiene pulsado Shift para activarlo
    const wantShield = keys['ShiftLeft'] || keys['ShiftRight'];
    if (wantShield && this.shieldEnergy > 0) {
      this.shieldActive = true;
      this.shieldEnergy = Math.max(0, this.shieldEnergy - SHIELD_DRAIN_RATE * dt);
      if (this.shieldEnergy === 0) this.shieldRechargeDelay = SHIELD_RECHARGE_DELAY;
    } else {
      if (this.shieldActive) this.shieldRechargeDelay = SHIELD_RECHARGE_DELAY;
      this.shieldActive = false;
      if (this.shieldRechargeDelay > 0) {
        this.shieldRechargeDelay -= dt;
      } else {
        this.shieldEnergy = Math.min(SHIELD_MAX_ENERGY, this.shieldEnergy + SHIELD_RECHARGE_RATE * dt);
      }
    }

    const ROT   = 3.5;   // rad/s
    const THRUST = (this.speedBoost > 0 ? SPEED_BOOST_MULT : 1) * 260;  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'] || keys['KeyA'])  this.angle -= ROT * dt;
    if (keys['ArrowRight'] || keys['KeyD']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'] || !!keys['KeyW'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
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
    const px = Math.cos(this.angle);
    const py = Math.sin(this.angle);
    const ox = this.x + px * NOSE;
    const oy = this.y + py * NOSE;

    if (this.tripleShot > 0) {
      const dx = -py * TRIPLE_SHOT_GAP * this.scale;
      const dy =  px * TRIPLE_SHOT_GAP * this.scale;
      return [
        new Bullet(ox - dx, oy - dy, this.angle),
        new Bullet(ox, oy, this.angle),
        new Bullet(ox + dx, oy + dy, this.angle),
      ];
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    const skin = SKINS[currentSkin];
    const s = this.scale;
    ctx.scale(s, s);
    ctx.strokeStyle = skin.color;
    ctx.lineWidth   = 1.5 / s;
    ctx.lineJoin    = 'round';

    skin.drawBody();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = this.speedBoost > 0 ? 'rgba(0, 200, 255, 0.9)' : skin.flame;
      ctx.stroke();
    }

    ctx.restore();

    // Escudo activo
    if (this.shieldActive) {
      const energyRatio = this.shieldEnergy / SHIELD_MAX_ENERGY;
      const alpha = 0.35 + 0.25 * energyRatio;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.beginPath();
      ctx.arc(0, 0, SHIELD_RADIUS * this.scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 200, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = `rgba(0, 200, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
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

// ── Power-up "Velocidad" ─────────────────────────────────────────────────────
class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x = x;
    this.y = y;
    this.type = type;   // 'speed' | 'triple'
    this.radius = 10;
    this.dead = false;
    this.ttl = 10;  // desaparece si no se recoge en 10s
    const angle = rand(0, Math.PI * 2);
    const speed = rand(10, 30);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const isTriple = this.type === 'triple';
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = isTriple ? '#ffdf00' : '#0cf';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isTriple ? '#ffdf00' : '#0cf';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isTriple ? 'T' : 'V', 0, 1);
    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;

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

  let sx, sy;
  do {
    sx = rand(0, W);
    sy = rand(0, H);
  } while (Math.hypot(sx - W / 2, sy - H / 2) < SAFE_DIST);
  asteroids.push(new ShootingStar(sx, sy));
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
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
    asteroids.forEach(a => a.update(dt));
    asteroids = asteroids.filter(a => !a.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  // Cambiar skin
  if (pressed('KeyC')) cycleSkin();

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(pu => pu.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerUps  = powerUps.filter(pu => !pu.dead);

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
        if (powerUps.length < POWERUP_MAX_ON_SCREEN)
          powerUps.push(new PowerUp(a.x, a.y, Math.random() < 0.5 ? 'speed' : 'triple'));
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      const hitRadius = ship.shieldActive ? SHIELD_RADIUS * ship.scale : ship.radius;
      if (dist(ship, a) < hitRadius + a.radius * 0.82) {
        if (ship.shieldActive) {
          a.dead = true;
          explode(a.x, a.y, a.size * 5);
          ship.shieldEnergy = Math.max(0, ship.shieldEnergy - SHIELD_HIT_COST);
          if (ship.shieldEnergy === 0) ship.shieldRechargeDelay = SHIELD_RECHARGE_DELAY;
        } else {
          killShip();
        }
        break;
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead);

  // Nave vs power-up
  for (const pu of powerUps) {
    if (dist(ship, pu) < ship.radius + pu.radius) {
      pu.dead = true;
      if (pu.type === 'triple') ship.tripleShot = TRIPLE_SHOT_DURATION;
      else                      ship.speedBoost = SPEED_BOOST_DURATION;
    }
  }
  powerUps = powerUps.filter(pu => !pu.dead);

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = SKINS[currentSkin];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(0.45, 0.45);
  ctx.strokeStyle = skin.color;
  ctx.lineWidth   = 1.2 / 0.45;
  ctx.lineJoin    = 'round';
  skin.drawBody();
  ctx.restore();
}

function drawPowerBar(y, ratio, color) {
  const BAR_X = 14, BAR_W = 120, BAR_H = 8;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(BAR_X, y, BAR_W, BAR_H);
  ctx.fillStyle = color;
  ctx.fillRect(BAR_X + 1, y + 1, (BAR_W - 2) * Math.max(ratio, 0), BAR_H - 2);
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  let barY = 38;
  if (ship.speedBoost > 0) {
    drawPowerBar(barY, ship.speedBoost / SPEED_BOOST_DURATION, '#0cf');
    barY += 12;
  }
  if (ship.tripleShot > 0) {
    drawPowerBar(barY, ship.tripleShot / TRIPLE_SHOT_DURATION, '#ffdf00');
    barY += 12;
  }

  // Barra de energía del escudo (siempre visible)
  drawPowerBar(barY, ship.shieldEnergy / SHIELD_MAX_ENERGY, '#0cf');

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  const skin = SKINS[currentSkin];
  ctx.textAlign = 'right';
  ctx.fillStyle = skin.color;
  ctx.fillText(`[C] SKIN: ${skin.name}`, W - 14, H - 14);

}

function drawControls() {
  const X = 14;
  const TOP = H - 42;
  ctx.textAlign = 'left';
  ctx.font = '12px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillText('ESPACIO — disparar', X, TOP);
  ctx.fillText('←/→ o A/D — rotar', X, TOP + 14);
  ctx.fillText('↑ o W — propulsar', X, TOP + 28);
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
  asteroids.forEach(a => a.draw());
  bullets.forEach(b => b.draw());
  powerUps.forEach(pu => pu.draw());
  ship.draw();

  drawHUD();
  drawControls();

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
