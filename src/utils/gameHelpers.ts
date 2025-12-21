import { Particle } from './gameClasses';

// Game constants
export const BASE_LANE_COUNT = 12;
export const LANE_EXTENSION_BATCH = 4;
export const WORLD_EXTENSION_BUFFER_LANES = 6;
export const SPAWN_LANE_RANGE = 8;
export const ROAD_STRIPE_SPACING = 40;
export const ROAD_STRIPE_BUFFER = 240;

export interface RoadStripe {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getLaneX(index: number, laneMargin: number, laneSpacing: number): number {
  return laneMargin + index * laneSpacing;
}

export function getLaneIndexFromX(x: number, laneMargin: number, laneSpacing: number): number {
  return Math.max(0, Math.round((x - laneMargin) / laneSpacing));
}

export function checkCollision(r1: any, r2: any): boolean {
  return !(r2.x > r1.x + r1.w ||
    r2.x + r2.w < r1.x ||
    r2.y > r1.y + r1.h ||
    r2.y + r2.h < r1.y);
}

export function createScoreParticle(
  x: number, 
  y: number, 
  direction: string | null, 
  particleSystem: Particle[]
): void {
  let particleColor = '#4a9f4a';
  if (direction === 'right') particleColor = '#f39c12';
  else if (direction === 'left') particleColor = '#3498db';
  else if (direction === 'up') particleColor = '#e74c3c';
  else if (direction === 'down') particleColor = '#9b59b6';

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

export function createCollisionEffect(x: number, y: number, particleSystem: Particle[]): void {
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

export function createSpeedIncreaseEffect(
  gameWidth: number, 
  gameHeight: number, 
  particleSystem: Particle[]
): void {
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2;
    const speed = 3 + Math.random() * 4;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    particleSystem.push(new Particle(
      gameWidth / 2, gameHeight / 2,
      vx, vy,
      '#ff6b35',
      1200 + Math.random() * 600,
      4 + Math.random() * 3
    ));
  }
}

export function initRoadStripes(
  gameWidth: number,
  gameHeight: number,
  cameraX: number
): RoadStripe[] {
  const roadStripes: RoadStripe[] = [];
  const totalWidth = gameWidth + ROAD_STRIPE_BUFFER * 2;
  const stripeCount = Math.ceil(totalWidth / ROAD_STRIPE_SPACING) + 1;
  const startX = cameraX - ROAD_STRIPE_BUFFER;
  
  for (let i = 0; i < stripeCount; i++) {
    roadStripes.push({
      x: startX + i * ROAD_STRIPE_SPACING,
      y: gameHeight / 2 - 2,
      width: 20,
      height: 4
    });
  }
  
  return roadStripes;
}

export function updateRoadStripes(
  roadStripes: RoadStripe[],
  dt: number,
  gameSpeedMultiplier: number,
  cameraX: number,
  gameWidth: number
): void {
  roadStripes.forEach(stripe => {
    stripe.x -= gameSpeedMultiplier * dt / 8;
    const minX = cameraX - ROAD_STRIPE_BUFFER;
    const maxX = cameraX + gameWidth + ROAD_STRIPE_BUFFER;
    if (stripe.x < minX) {
      stripe.x += ROAD_STRIPE_SPACING * roadStripes.length;
    } else if (stripe.x > maxX) {
      stripe.x -= ROAD_STRIPE_SPACING * roadStripes.length;
    }
  });
}

export function drawRoadStripes(ctx: CanvasRenderingContext2D, roadStripes: RoadStripe[]): void {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  roadStripes.forEach(stripe => {
    ctx.fillRect(stripe.x, stripe.y, stripe.width, stripe.height);
  });
}

export function getVisibleLaneRange(
  cameraX: number,
  gameWidth: number,
  laneMargin: number,
  laneSpacing: number,
  laneCount: number
) {
  const left = Math.max(0, cameraX - laneSpacing * 2);
  const right = cameraX + gameWidth + laneSpacing * 2;
  const startIndex = Math.max(0, Math.floor((left - laneMargin) / laneSpacing));
  const endIndex = Math.min(laneCount - 1, Math.ceil((right - laneMargin) / laneSpacing));
  return { startIndex, endIndex };
}
