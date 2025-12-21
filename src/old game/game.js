// 🐢 Crossy Turtle - Modern Adventure Game

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Enhanced game settings - HORIZONTAL LAYOUT
let GAME_WIDTH = window.innerWidth;
let GAME_HEIGHT = window.innerHeight;

const BASE_LANE_COUNT = 12;
const LANE_EXTENSION_BATCH = 4;
const WORLD_EXTENSION_BUFFER_LANES = 6;
const SPAWN_LANE_RANGE = 8;
const ROAD_STRIPE_SPACING = 40;
const ROAD_STRIPE_BUFFER = 240;
let laneCount = BASE_LANE_COUNT;
let laneSpacing = 56;
let laneMargin = 80;
let WORLD_WIDTH = GAME_WIDTH;
let cameraX = 0;
let dangerLineX = 0;

function recalculateWorldMetrics(options = {}) {
  const { resetLaneCount = false } = options;
  if (resetLaneCount) {
    laneCount = BASE_LANE_COUNT;
  } else {
    laneCount = Math.max(laneCount, BASE_LANE_COUNT);
  }

  laneMargin = Math.max(70, GAME_WIDTH * 0.06);
  laneSpacing = Math.max(56, GAME_WIDTH / (BASE_LANE_COUNT + 2));
  WORLD_WIDTH = laneMargin * 2 + laneSpacing * (laneCount - 1);

  if (WORLD_WIDTH < GAME_WIDTH) {
    const lanesNeeded = Math.ceil((GAME_WIDTH - WORLD_WIDTH) / laneSpacing) + 2;
    laneCount += Math.max(lanesNeeded, LANE_EXTENSION_BATCH);
    WORLD_WIDTH = laneMargin * 2 + laneSpacing * (laneCount - 1);
  }
}

function getLaneX(index) {
  return laneMargin + index * laneSpacing;
}

function getLaneIndexFromX(x) {
  return Math.max(0, Math.round((x - laneMargin) / laneSpacing));
}

function ensureWorldCoverage(targetX) {
  if (!Number.isFinite(targetX)) return;
  const buffer = WORLD_EXTENSION_BUFFER_LANES * laneSpacing;
  while (targetX + buffer > WORLD_WIDTH - laneMargin) {
    laneCount += LANE_EXTENSION_BATCH;
    WORLD_WIDTH = laneMargin * 2 + laneSpacing * (laneCount - 1);
    initRoadStripes();
  }
}

function getVisibleLaneRange() {
  const left = Math.max(0, cameraX - laneSpacing * 2);
  const right = cameraX + GAME_WIDTH + laneSpacing * 2;
  const startIndex = Math.max(0, Math.floor((left - laneMargin) / laneSpacing));
  const endIndex = Math.min(laneCount - 1, Math.ceil((right - laneMargin) / laneSpacing));
  return { startIndex, endIndex };
}

// Game objects
let turtle;
let vehicles = [];
let score = 0;
let lives = 3;
let roadStripes = [];

function resizeGameArea() {
  GAME_WIDTH = window.innerWidth;
  GAME_HEIGHT = window.innerHeight;
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';

  recalculateWorldMetrics();

  if (turtle) {
    ensureWorldCoverage(turtle.x + laneSpacing * 2);
    const halfSize = turtle.size / 2;
    turtle.x = Math.min(Math.max(turtle.x, halfSize), WORLD_WIDTH - halfSize);
    turtle.y = Math.min(Math.max(turtle.y, halfSize), GAME_HEIGHT - halfSize);
    turtle.step = laneSpacing;
  }

  if (roadStripes.length) {
    initRoadStripes();
  }

  if (turtle && !running) {
    draw();
  }
}

resizeGameArea();

// UI elements
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const btnRestart = document.getElementById('btn-restart');

// Touch buttons
const btnUp = document.getElementById('btn-up');
const btnDown = document.getElementById('btn-down');
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const mainMenu = document.getElementById('main-menu');
const btnStart = document.getElementById('btn-start');

window.addEventListener('resize', () => {
  resizeGameArea();
});

// Game state
let lastTime = 0;
let spawnTimer = 0;
let spawnInterval = 1500;
let gameSpeedMultiplier = 1;
let running = false;
let screenShake = 0;
let particleSystem = [];
let animationQueue = [];
let lastMoveDirection = null;
let lastMoveTime = 0;
let lastSpeedIncreaseScore = 0;
let vehicleDensity = 1; // Density multiplier untuk jumlah kendaraan
let lastSpawnedLane = -1; // Track lane terakhir yang di-spawn untuk variasi // Track kapan terakhir speed dinaikkan

// Animation utilities
class Animation {
  constructor(target, property, from, to, duration, easing = 'easeOut') {
    this.target = target;
    this.property = property;
    this.from = from;
    this.to = to;
    this.duration = duration;
    this.elapsed = 0;
    this.easing = easing;
    this.completed = false;
  }

  update(dt) {
    this.elapsed += dt;
    const progress = Math.min(this.elapsed / this.duration, 1);
    const easedProgress = this.getEasedProgress(progress);

    this.target[this.property] = this.from + (this.to - this.from) * easedProgress;

    if (progress >= 1) {
      this.completed = true;
    }
  }

  getEasedProgress(t) {
    switch (this.easing) {
      case 'easeOut': return 1 - Math.pow(1 - t, 3);
      case 'easeIn': return t * t * t;
      case 'easeInOut': return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      case 'bounce': return 1 - Math.pow(1 - t, 2) * Math.abs(Math.cos(t * Math.PI * 3));
      default: return t;
    }
  }
}

// Enhanced Turtle class with smooth animations
class Turtle {
  constructor(x, y, size = 32) {
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.size = size;
    this.color = '#4a9f4a';
    this.shellColor = '#2d5a2d';
    this.step = 56;
    this.moving = false;
    this.rotation = 0;
    this.targetRotation = 0;
    this.bobOffset = 0;
    this.scale = 1;
    this.glowIntensity = 0;
    this.moveSpeed = 0.35;
  }

  draw(ctx) {
    ctx.save();

    // Apply shake effect
    const shakeX = (Math.random() - 0.5) * screenShake;
    const shakeY = (Math.random() - 0.5) * screenShake;

    ctx.translate(this.x + shakeX, this.y + shakeY + Math.sin(this.bobOffset) * 2);
    ctx.rotate(this.rotation);
    ctx.scale(this.scale, this.scale);

    // Glow effect
    if (this.glowIntensity > 0) {
      ctx.shadowColor = '#4a9f4a';
      ctx.shadowBlur = this.glowIntensity;
    }

    // Shell (back layer)
    ctx.beginPath();
    ctx.ellipse(0, -2, this.size * 0.4, this.size * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = this.shellColor;
    ctx.fill();

    // Shell pattern
    ctx.strokeStyle = '#1a3d1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-this.size * 0.2, -8);
    ctx.lineTo(this.size * 0.2, -8);
    ctx.moveTo(-this.size * 0.15, -4);
    ctx.lineTo(this.size * 0.15, -4);
    ctx.stroke();

    // Body
    ctx.beginPath();
    ctx.ellipse(0, 4, this.size * 0.35, this.size * 0.25, 0, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.ellipse(0, this.size * 0.35, this.size * 0.25, this.size * 0.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // Eyes
    ctx.beginPath();
    ctx.arc(-6, this.size * 0.3, 3, 0, Math.PI * 2);
    ctx.arc(6, this.size * 0.3, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Eye pupils
    ctx.beginPath();
    ctx.arc(-5, this.size * 0.3, 1.5, 0, Math.PI * 2);
    ctx.arc(7, this.size * 0.3, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#000';
    ctx.fill();

    // Legs
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.size * 0.15, this.size * 0.15, 8, 4);
    ctx.fillRect(this.size * 0.05, this.size * 0.15, 8, 4);
    ctx.fillRect(-this.size * 0.15, -this.size * 0.05, 8, 4);
    ctx.fillRect(this.size * 0.05, -this.size * 0.05, 8, 4);

    ctx.restore();
  }

  move(dx, dy) {
    if (this.moving) return;

    const nx = this.x + dx * this.step;
    const ny = this.y + dy * this.step;
    let validMove = false;

    if (dx > 0) {
      ensureWorldCoverage(nx + laneSpacing * 2);
    }

    if (nx - this.size / 2 >= 0 && nx + this.size / 2 <= WORLD_WIDTH) {
      this.targetX = nx;
      this.moving = true;
      validMove = true;
    }
    if (ny - this.size / 2 >= 0 && ny + this.size / 2 <= GAME_HEIGHT) {
      this.targetY = ny;
      this.moving = true;
      validMove = true;
    }

    if (!validMove) {
      this.moving = false;
      return;
    }

    if (this.moving && validMove) {

      // Rotation animation
      if (dx !== 0) {
        this.targetRotation = dx > 0 ? 0.2 : -0.2;
      } else if (dy !== 0) {
        this.targetRotation = dy > 0 ? 0.1 : -0.1;
      }

      // Score increase animation - setiap gerakan menambah score
      score++;
      this.glowIntensity = 20;

      // Tentukan arah untuk efek partikel yang berbeda
      let direction = null;
      if (dx === 1) direction = 'right';
      else if (dx === -1) direction = 'left';
      else if (dy === -1) direction = 'up';
      else if (dy === 1) direction = 'down';

      // Simpan arah gerakan terakhir untuk display
      lastMoveDirection = direction;
      lastMoveTime = performance.now();

      createScoreParticle(this.x, this.y, direction);
      addScreenShake(3);

      // Scale animation for feedback
      animationQueue.push(new Animation(this, 'scale', 1, 1.2, 100, 'bounce'));
      setTimeout(() => {
        animationQueue.push(new Animation(this, 'scale', this.scale, 1, 100, 'easeOut'));
      }, 100);
    }
  }

  update(dt) {
    // Smooth movement
    if (this.moving) {
      const speed = this.moveSpeed;
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;

      this.x += dx * speed;
      this.y += dy * speed;

      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
        this.x = this.targetX;
        this.y = this.targetY;
        this.moving = false;
      }
    }

    // Smooth rotation
    const rotDiff = this.targetRotation - this.rotation;
    this.rotation += rotDiff * 0.1;
    if (Math.abs(rotDiff) < 0.01) {
      this.targetRotation = 0;
    }

    // Bobbing animation
    this.bobOffset += dt * 0.005;

    // Glow fade
    if (this.glowIntensity > 0) {
      this.glowIntensity -= dt * 0.1;
    }
  }

  getRect() {
    return {
      x: this.x - this.size / 2,
      y: this.y - this.size / 2,
      w: this.size,
      h: this.size
    };
  }
}

// Enhanced Vehicle class with varied designs
class Vehicle {
  constructor(x, y, w, h, speed, dir, type = 'car') {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.speed = speed;
    this.dir = dir;
    this.type = type;
    this.color = this.getRandomColor();
    this.bobOffset = Math.random() * Math.PI * 2;
    this.glowIntensity = 0;
  }

  getRandomColor() {
    const colors = [
      '#e74c3c', '#3498db', '#2ecc71', '#9b59b6',
      '#f39c12', '#e67e22', '#1abc9c', '#34495e'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  update(dt) {
    this.y += this.speed * this.dir * dt / 16.67; // Move vertically instead of horizontally
    this.bobOffset += dt * 0.003;

    if (this.glowIntensity > 0) {
      this.glowIntensity -= dt * 0.05;
    }
  }

  draw(ctx) {
    ctx.save();

    const shakeX = (Math.random() - 0.5) * screenShake * 0.5;
    const shakeY = (Math.random() - 0.5) * screenShake * 0.5;

    ctx.translate(shakeX, shakeY + Math.sin(this.bobOffset) * 1);

    if (this.glowIntensity > 0) {
      ctx.shadowColor = this.color;
      ctx.shadowBlur = this.glowIntensity;
    }

    if (this.type === 'car') {
      this.drawCar(ctx);
    } else if (this.type === 'truck') {
      this.drawTruck(ctx);
    }

    ctx.restore();
  }

  drawCar(ctx) {
    // Main body - adjusted for vertical movement
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x - this.w / 2, this.y, this.w, this.h);

    // Rounded corners effect
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(this.x - this.w / 2, this.y, this.w, this.h, 8);
    ctx.fill();

    // Windows
    ctx.fillStyle = '#333';
    ctx.fillRect(this.x - this.w / 2 + 4, this.y + 8, this.w - 8, this.h - 16);

    // Lights - adjusted for vertical orientation
    ctx.fillStyle = '#fff';
    if (this.dir > 0) { // Moving down
      ctx.fillRect(this.x - 6, this.y + this.h - 4, 4, 4);
      ctx.fillRect(this.x + 2, this.y + this.h - 4, 4, 4);
    } else { // Moving up
      ctx.fillRect(this.x - 6, this.y, 4, 4);
      ctx.fillRect(this.x + 2, this.y, 4, 4);
    }

    // Wheels - adjusted for vertical movement
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(this.x - this.w / 2 - 4, this.y + 12, 6, 0, Math.PI * 2);
    ctx.arc(this.x + this.w / 2 + 4, this.y + 12, 6, 0, Math.PI * 2);
    ctx.arc(this.x - this.w / 2 - 4, this.y + this.h - 12, 6, 0, Math.PI * 2);
    ctx.arc(this.x + this.w / 2 + 4, this.y + this.h - 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTruck(ctx) {
    // Main body - adjusted for vertical movement
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x - this.w / 2, this.y, this.w, this.h);

    // Cab - adjusted for vertical orientation
    ctx.fillStyle = this.color;
    const cabHeight = this.h * 0.3;
    if (this.dir > 0) { // Moving down
      ctx.fillRect(this.x - this.w / 2 - 8, this.y + this.h - cabHeight, this.w + 16, cabHeight);
    } else { // Moving up
      ctx.fillRect(this.x - this.w / 2 - 8, this.y, this.w + 16, cabHeight);
    }

    // Wheels (more for truck) - adjusted positions
    ctx.fillStyle = '#222';
    const wheelPositions = [0.2, 0.4, 0.7, 0.9];
    wheelPositions.forEach(pos => {
      ctx.beginPath();
      ctx.arc(this.x - this.w / 2 - 6, this.y + this.h * pos, 8, 0, Math.PI * 2);
      ctx.arc(this.x + this.w / 2 + 6, this.y + this.h * pos, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  getRect() {
    return {
      x: this.x - this.w / 2,
      y: this.y,
      w: this.w,
      h: this.h
    };
  }
}

// Particle system for visual effects
class Particle {
  constructor(x, y, vx, vy, color, life, size = 4) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.gravity = 0.1;
  }

  update(dt) {
    this.x += this.vx * dt / 16.67;
    this.y += this.vy * dt / 16.67;
    this.vy += this.gravity;
    this.life -= dt;
  }

  draw(ctx) {
    const alpha = this.life / this.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  isDead() {
    return this.life <= 0;
  }
}

function createSpeedIncreaseEffect() {
  // Partikel efek speed increase
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2;
    const speed = 3 + Math.random() * 4;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    particleSystem.push(new Particle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      vx, vy,
      '#ff6b35',
      1200 + Math.random() * 600,
      4 + Math.random() * 3
    ));
  }

  // Screen shake untuk feedback
  addScreenShake(8);

  // Canvas glow effect
  canvas.style.boxShadow = '0 0 30px rgba(255, 107, 53, 0.6)';
  setTimeout(() => {
    canvas.style.boxShadow = '';
  }, 500);
}

function createScoreParticle(x, y, direction = null) {
  // Warna partikel berbeda berdasarkan arah gerakan
  let particleColor = '#4a9f4a'; // default hijau
  if (direction === 'right') particleColor = '#f39c12'; // emas untuk kanan
  else if (direction === 'left') particleColor = '#3498db'; // biru untuk kiri
  else if (direction === 'up') particleColor = '#e74c3c'; // merah untuk atas
  else if (direction === 'down') particleColor = '#9b59b6'; // ungu untuk bawah

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const speed = 2 + Math.random() * 3;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed - 2;
    particleSystem.push(new Particle(
      x + (Math.random() - 0.5) * 20,
      y + (Math.random() - 0.5) * 20,
      vx, vy,
      particleColor,
      800 + Math.random() * 400,
      3 + Math.random() * 2
    ));
  }
}

function createCollisionEffect(x, y) {
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const speed = 3 + Math.random() * 4;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    particleSystem.push(new Particle(
      x, y, vx, vy,
      '#e74c3c',
      600 + Math.random() * 300,
      4 + Math.random() * 3
    ));
  }
}

function createSpeedIncreaseEffect() {
  // Partikel efek speed increase
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2;
    const speed = 3 + Math.random() * 4;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    particleSystem.push(new Particle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      vx, vy,
      '#ff6b35',
      1200 + Math.random() * 600,
      4 + Math.random() * 3
    ));
  }

  // Screen shake untuk feedback
  addScreenShake(8);

  // Canvas glow effect
  canvas.style.boxShadow = '0 0 30px rgba(255, 107, 53, 0.6)';
  setTimeout(() => {
    canvas.style.boxShadow = '';
  }, 500);
}

function addScreenShake(intensity) {
  screenShake = Math.max(screenShake, intensity);
}

function updateParticles(dt) {
  particleSystem = particleSystem.filter(particle => {
    particle.update(dt);
    return !particle.isDead();
  });
}

function drawParticles(ctx) {
  particleSystem.forEach(particle => particle.draw(ctx));
}

function updateAnimations(dt) {
  animationQueue = animationQueue.filter(animation => {
    animation.update(dt);
    return !animation.completed;
  });
}

// Road stripe system for better visuals - adjusted for horizontal layout
function initRoadStripes() {
  roadStripes = [];
  const totalWidth = GAME_WIDTH + ROAD_STRIPE_BUFFER * 2;
  const stripeCount = Math.ceil(totalWidth / ROAD_STRIPE_SPACING) + 1;
  const startX = cameraX - ROAD_STRIPE_BUFFER;
  for (let i = 0; i < stripeCount; i++) {
    roadStripes.push({
      x: startX + i * ROAD_STRIPE_SPACING,
      y: GAME_HEIGHT / 2 - 2,
      width: 20,
      height: 4
    });
  }
}

function updateRoadStripes(dt) {
  roadStripes.forEach(stripe => {
    stripe.x -= gameSpeedMultiplier * dt / 8;
    const minX = cameraX - ROAD_STRIPE_BUFFER;
    const maxX = cameraX + GAME_WIDTH + ROAD_STRIPE_BUFFER;
    if (stripe.x < minX) {
      stripe.x += ROAD_STRIPE_SPACING * roadStripes.length;
    } else if (stripe.x > maxX) {
      stripe.x -= ROAD_STRIPE_SPACING * roadStripes.length;
    }
  });
}

function drawRoadStripes(ctx) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  roadStripes.forEach(stripe => {
    ctx.fillRect(stripe.x, stripe.y, stripe.width, stripe.height);
  });
}

// -------- ENHANCED GAME LOOP --------

function getStartX() {
  return getLaneX(1);
}

function setup(startRunning = true) {
  laneCount = BASE_LANE_COUNT;
  resizeGameArea();
  const startX = getStartX();
  turtle = new Turtle(startX, GAME_HEIGHT / 2); // Start near the beginning lane
  turtle.step = laneSpacing;
  ensureWorldCoverage(startX + laneSpacing * 2);
  vehicles = [];
  particleSystem = [];
  animationQueue = [];
  score = 0;
  lives = 3;
  running = startRunning;
  screenShake = 0;
  lastMoveDirection = null;
  lastMoveTime = 0;
  gameSpeedMultiplier = 1; // Reset speed multiplier
  spawnInterval = 1500; // Reset spawn interval
  lastSpeedIncreaseScore = 0; // Reset speed increase tracker
  vehicleDensity = 1; // Reset vehicle density
  spawnTimer = 0;
  lastSpawnedLane = -1;
  cameraX = 0;
  dangerLineX = laneMargin - 80;
  initRoadStripes();

  overlay.classList.add('hidden');
  updateUI();

  canvas.classList.add('game-loading');
  setTimeout(() => canvas.classList.remove('game-loading'), 600);

  if (!running) {
    draw();
  }
}

function startGame() {
  if (mainMenu) {
    mainMenu.classList.add('hidden');
  }
  overlay.classList.add('hidden');
  setup(true);
  lastTime = 0;
}

function update(dt) {
  if (!running) return;

  const deltaSeconds = dt / 1000;
  const dangerSpeed = 35 + score * 0.5 + gameSpeedMultiplier * 15;
  dangerLineX += dangerSpeed * deltaSeconds;

  const maxDangerPosition = WORLD_WIDTH - 40;
  dangerLineX = Math.min(dangerLineX, maxDangerPosition);

  // Update game objects
  turtle.update(dt);
  vehicles.forEach(v => v.update(dt));
  updateParticles(dt);
  updateAnimations(dt);

  const maxCamera = Math.max(0, WORLD_WIDTH - GAME_WIDTH);
  cameraX = Math.min(Math.max(turtle.x - GAME_WIDTH / 2, 0), maxCamera);
  updateRoadStripes(dt);

  // Update screen shake
  if (screenShake > 0) {
    screenShake *= 0.9;
    if (screenShake < 0.1) screenShake = 0;
  }

  // Remove off-screen vehicles - adjust for horizontal movement
  vehicles = vehicles.filter(v => v.y + v.h > -100 && v.y < GAME_HEIGHT + 100);

  // Spawn vehicles with improved timing
  spawnTimer += dt;
  if (spawnTimer >= spawnInterval) {
    spawnTimer = 0;

    // Spawn kendaraan berdasarkan density
    const vehiclesToSpawn = Math.floor(vehicleDensity);
    const extraVehicleChance = vehicleDensity - vehiclesToSpawn;

    // Spawn kendaraan utama
    for (let i = 0; i < vehiclesToSpawn; i++) {
      spawnVehicle();
    }

    // Chance spawn kendaraan ekstra
    if (Math.random() < extraVehicleChance) {
      spawnVehicle();
    }

    // Progressive difficulty - speed naik setiap score kelipatan 10
    const currentScoreLevel = Math.floor(score / 10);
    const lastScoreLevel = Math.floor(lastSpeedIncreaseScore / 10);

    if (currentScoreLevel > lastScoreLevel) {
      spawnInterval = Math.max(600, spawnInterval - 50); // Lebih agresif mengurangi interval
      gameSpeedMultiplier += 0.15; // Naik lebih cepat
      vehicleDensity += 0.3; // Tambah density kendaraan
      lastSpeedIncreaseScore = score;

      // Visual feedback untuk speed increase
      createSpeedIncreaseEffect();
    }
  }

  // Enhanced collision detection
  vehicles.forEach(v => {
    if (checkCollision(turtle.getRect(), v.getRect())) {
      handleCollision(v);
    }
  });

  if (turtle.x - turtle.size / 2 <= dangerLineX) {
    handleDangerLineHit();
  }

  updateUI();
}

function handleCollision(vehicle) {
  lives--;

  // Visual feedback
  createCollisionEffect(turtle.x, turtle.y);
  addScreenShake(15);
  if (vehicle) {
    vehicle.glowIntensity = 30;
  }

  // Add canvas shake effect
  canvas.classList.add('shake-animation');
  setTimeout(() => canvas.classList.remove('shake-animation'), 500);

  // Reset turtle position with animation - back to left side
  resetTurtlePosition();

  if (lives <= 0) {
    gameOver();
  }
}

function handleDangerLineHit() {
  if (!running) return;
  lives--;
  createCollisionEffect(turtle.x, turtle.y);
  addScreenShake(10);
  resetTurtlePosition();

  if (lives <= 0) {
    gameOver();
  }
}

function resetTurtlePosition() {
  const startX = getStartX();
  animationQueue.push(new Animation(turtle, 'x', turtle.x, startX, 300, 'easeOut'));
  animationQueue.push(new Animation(turtle, 'y', turtle.y, GAME_HEIGHT / 2, 300, 'easeOut'));
  turtle.targetX = startX;
  turtle.targetY = GAME_HEIGHT / 2;
  dangerLineX = Math.min(dangerLineX, startX - 160);
  ensureWorldCoverage(startX + laneSpacing * 2);
  initRoadStripes();
}

function draw() {
  ctx.save();
  ctx.translate(-cameraX, 0);

  const gradient = ctx.createLinearGradient(0, 0, WORLD_WIDTH, 0);
  gradient.addColorStop(0, '#87CEEB');
  gradient.addColorStop(0.3, '#98FB98');
  gradient.addColorStop(0.6, '#90EE90');
  gradient.addColorStop(1, '#696969');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD_WIDTH, GAME_HEIGHT);

  const { startIndex, endIndex } = getVisibleLaneRange();

  // Draw crosswalk patterns across lanes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  let crosswalkIndex = Math.max(0, startIndex - (startIndex % 3));
  for (; crosswalkIndex <= endIndex; crosswalkIndex += 3) {
    const x = getLaneX(crosswalkIndex);
    for (let y = 0; y < GAME_HEIGHT; y += 20) {
      ctx.fillRect(x - 8, y, 16, 10);
    }
  }

  // Draw road lanes with dashed lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = startIndex; i <= endIndex; i++) {
    const x = getLaneX(i);
    for (let y = 0; y < GAME_HEIGHT; y += 40) {
      ctx.fillRect(x - 1, y, 2, 20);
    }
  }

  drawRoadStripes(ctx);

  // Draw chasing danger line
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 107, 53, 0.8)';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(dangerLineX, 0);
  ctx.lineTo(dangerLineX, GAME_HEIGHT);
  ctx.stroke();
  ctx.restore();

  vehicles.forEach(v => v.draw(ctx));
  turtle.draw(ctx);
  drawParticles(ctx);

  ctx.restore();

  // Draw score multiplier indicator
  if (gameSpeedMultiplier > 1) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 16px Fredoka';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 4;
    ctx.fillText(`${gameSpeedMultiplier.toFixed(1)}x Speed Boost!`, GAME_WIDTH / 2, 30);
    ctx.restore();
  }

  // Draw last move direction indicator
  if (lastMoveDirection && performance.now() - lastMoveTime < 1000) {
    ctx.save();
    const alpha = 1 - (performance.now() - lastMoveTime) / 1000;
    ctx.globalAlpha = alpha;

    // Pilih warna dan ikon berdasarkan arah
    let color, icon, text;
    switch (lastMoveDirection) {
      case 'right': color = '#f39c12'; icon = '➡️'; text = '+1 Right'; break;
      case 'left': color = '#3498db'; icon = '⬅️'; text = '+1 Left'; break;
      case 'up': color = '#e74c3c'; icon = '⬆️'; text = '+1 Up'; break;
      case 'down': color = '#9b59b6'; icon = '⬇️'; text = '+1 Down'; break;
    }

    ctx.fillStyle = color;
    ctx.font = 'bold 14px Fredoka';
    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx.shadowBlur = 2;
    ctx.fillText(`${icon} ${text}`, 20, 60);
    ctx.restore();
  }

  // Draw progress indicator - now horizontal at top
  const progress = score % 10;
  const progressWidth = (progress / 10) * (GAME_WIDTH - 40);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(20, 20, GAME_WIDTH - 40, 4);
  ctx.fillStyle = '#4a9f4a';
  ctx.fillRect(20, 20, progressWidth, 4);

  // Draw next speed increase indicator
  const nextSpeedScore = Math.ceil((score + 1) / 10) * 10;
  const scoresToNext = nextSpeedScore - score;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 107, 53, 0.8)';
  ctx.font = 'bold 12px Fredoka';
  ctx.textAlign = 'right';
  ctx.fillText(`🚀 Speed up in: ${scoresToNext} moves`, GAME_WIDTH - 20, 45);
  ctx.restore();
}

function loop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }

  const dt = timestamp - lastTime;
  lastTime = timestamp;

  if (running) {
    update(dt);
    draw();
  }

  requestAnimationFrame(loop);
}

function spawnVehicle() {
  if (!turtle) return;

  const turtleLane = getLaneIndexFromX(turtle.x);
  const minLane = Math.max(0, turtleLane - SPAWN_LANE_RANGE);
  const maxLane = Math.min(laneCount - 1, turtleLane + SPAWN_LANE_RANGE);
  const laneSpan = Math.max(1, maxLane - minLane + 1);

  let laneIndex;
  let attempts = 0;
  do {
    laneIndex = minLane + Math.floor(Math.random() * laneSpan);
    attempts++;
  } while (laneIndex === lastSpawnedLane && attempts < 5);

  const laneX = getLaneX(laneIndex);
  lastSpawnedLane = laneIndex;
  ensureWorldCoverage(laneX + laneSpacing * 3);

  const dir = Math.random() < 0.5 ? 1 : -1;
  const y = dir === 1 ? -80 : GAME_HEIGHT + 80; // Spawn from top/bottom

  // Varied vehicle types and sizes - lebih bervariasi saat density tinggi
  const vehicleType = vehicleDensity > 2 ?
    (Math.random() < 0.6 ? 'car' : 'truck') : // Lebih banyak truck saat padat
    (Math.random() < 0.7 ? 'car' : 'truck');

  const w = vehicleType === 'car' ? 25 : 35;
  const h = vehicleType === 'car' ? 40 + Math.random() * 20 : 60 + Math.random() * 30;
  const speed = (vehicleType === 'car' ? 2 : 1.5) + Math.random() * 2;

  vehicles.push(new Vehicle(laneX, y, w, h, speed * gameSpeedMultiplier, dir, vehicleType));
}

function checkCollision(r1, r2) {
  return !(r2.x > r1.x + r1.w ||
    r2.x + r2.w < r1.x ||
    r2.y > r1.y + r1.h ||
    r2.y + r2.h < r1.y);
}

function gameOver() {
  running = false;

  // Add final explosion effect
  createCollisionEffect(turtle.x, turtle.y);
  addScreenShake(20);

  overlay.classList.remove('hidden');
  overlayTitle.textContent = "🐢 Game Over!";
  overlayText.innerHTML = `
    <div style="margin: 10px 0;">Final Score: <strong>${score}</strong></div>
    <div style="font-size: 14px; color: #666;">
      ${score > 50 ? "🏆 Turtle Master!" : score > 25 ? "🥉 Good Job!" : "🌱 Keep Trying!"}
    </div>
  `;
}

function updateUI() {
  scoreEl.textContent = `🏆 Score: ${score}`;
  livesEl.textContent = `❤️ Lives: ${lives}`;
}

// -------- ENHANCED CONTROLS --------

// Add button feedback effects
function addButtonFeedback(button) {
  button.style.transform = 'scale(0.9)';
  setTimeout(() => {
    button.style.transform = '';
  }, 150);
}

// Keyboard controls with visual feedback
window.addEventListener('keydown', e => {
  if (!running) return;

  let moved = false;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
    turtle.move(0, -1);
    addButtonFeedback(btnUp);
    moved = true;
  }
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
    turtle.move(0, 1);
    addButtonFeedback(btnDown);
    moved = true;
  }
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    turtle.move(-1, 0);
    addButtonFeedback(btnLeft);
    moved = true;
  }
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    turtle.move(1, 0);
    addButtonFeedback(btnRight);
    moved = true;
  }

  if (moved) {
    e.preventDefault();
  }
});

// Touch controls with enhanced feedback
btnUp.addEventListener('click', () => {
  if (running) {
    turtle.move(0, -1);
    addButtonFeedback(btnUp);
  }
});

btnDown.addEventListener('click', () => {
  if (running) {
    turtle.move(0, 1);
    addButtonFeedback(btnDown);
  }
});

btnLeft.addEventListener('click', () => {
  if (running) {
    turtle.move(-1, 0);
    addButtonFeedback(btnLeft);
  }
});

btnRight.addEventListener('click', () => {
  if (running) {
    turtle.move(1, 0);
    addButtonFeedback(btnRight);
  }
});

// Enhanced restart with transition effect
btnRestart.addEventListener('click', () => {
  btnRestart.style.transform = 'scale(0.95)';
  setTimeout(() => {
    btnRestart.style.transform = '';
    startGame();
  }, 150);
});

if (btnStart) {
  btnStart.addEventListener('click', () => {
    btnStart.style.transform = 'scale(0.95)';
    setTimeout(() => {
      btnStart.style.transform = '';
      startGame();
    }, 150);
  });
}

// Add touch/mouse feedback for all buttons
[btnUp, btnDown, btnLeft, btnRight, btnRestart, btnStart].filter(Boolean).forEach(btn => {
  btn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    btn.style.transform = 'scale(0.9)';
  });

  btn.addEventListener('touchend', (e) => {
    e.preventDefault();
    btn.style.transform = '';
  });

  btn.addEventListener('mousedown', () => {
    btn.style.transform = 'scale(0.9)';
  });

  btn.addEventListener('mouseup', () => {
    btn.style.transform = '';
  });

  btn.addEventListener('mouseleave', () => {
    btn.style.transform = '';
  });
});

// Prevent context menu on long press
document.addEventListener('contextmenu', e => e.preventDefault());

// Initialize game
setup(false);
requestAnimationFrame(loop);
