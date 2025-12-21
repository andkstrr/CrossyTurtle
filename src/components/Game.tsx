import { useEffect, useRef, useState } from 'react';
import TopBar from './TopBar';
import Controls from './Controls';
import GameOverlay from './GameOverlay';
import { Turtle, Vehicle, Particle, Animation } from '../utils/gameClasses';
import {
  BASE_LANE_COUNT,
  LANE_EXTENSION_BATCH,
  WORLD_EXTENSION_BUFFER_LANES,
  SPAWN_LANE_RANGE,
  getLaneX,
  getLaneIndexFromX,
  checkCollision,
  createScoreParticle,
  createCollisionEffect,
  createSpeedIncreaseEffect,
  initRoadStripes,
  updateRoadStripes,
  drawRoadStripes,
  getVisibleLaneRange,
  type RoadStripe
} from '../utils/gameHelpers';

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [overlayType, setOverlayType] = useState<'menu' | 'gameOver' | 'hidden'>('menu');

  // Game state refs
  const gameStateRef = useRef({
    running: false,
    turtle: null as Turtle | null,
    vehicles: [] as Vehicle[],
    particles: [] as Particle[],
    animations: [] as Animation[],
    roadStripes: [] as RoadStripe[],
    screenShake: 0,
    lastMoveDirection: null as string | null,
    lastMoveTime: 0,
    spawnTimer: 0,
    spawnInterval: 1500,
    gameSpeedMultiplier: 1,
    vehicleDensity: 1,
    lastSpeedIncreaseScore: 0,
    lastSpawnedLane: -1,
    cameraX: 0,
    dangerLineX: 0,
    laneCount: BASE_LANE_COUNT,
    laneSpacing: 56,
    laneMargin: 80,
    worldWidth: 0,
    gameWidth: window.innerWidth,
    gameHeight: window.innerHeight,
    lastTime: 0
  });

  const recalculateWorldMetrics = (resetLaneCount = false) => {
    const state = gameStateRef.current;
    if (resetLaneCount) {
      state.laneCount = BASE_LANE_COUNT;
    } else {
      state.laneCount = Math.max(state.laneCount, BASE_LANE_COUNT);
    }

    state.laneMargin = Math.max(70, state.gameWidth * 0.06);
    state.laneSpacing = Math.max(56, state.gameWidth / (BASE_LANE_COUNT + 2));
    state.worldWidth = state.laneMargin * 2 + state.laneSpacing * (state.laneCount - 1);

    if (state.worldWidth < state.gameWidth) {
      const lanesNeeded = Math.ceil((state.gameWidth - state.worldWidth) / state.laneSpacing) + 2;
      state.laneCount += Math.max(lanesNeeded, LANE_EXTENSION_BATCH);
      state.worldWidth = state.laneMargin * 2 + state.laneSpacing * (state.laneCount - 1);
    }
  };

  const ensureWorldCoverage = (targetX: number) => {
    if (!Number.isFinite(targetX)) return;
    const state = gameStateRef.current;
    const buffer = WORLD_EXTENSION_BUFFER_LANES * state.laneSpacing;
    while (targetX + buffer > state.worldWidth - state.laneMargin) {
      state.laneCount += LANE_EXTENSION_BATCH;
      state.worldWidth = state.laneMargin * 2 + state.laneSpacing * (state.laneCount - 1);
      state.roadStripes = initRoadStripes(state.gameWidth, state.gameHeight, state.cameraX);
    }
  };

  const spawnVehicle = () => {
    const state = gameStateRef.current;
    if (!state.turtle) return;

    const turtleLane = getLaneIndexFromX(state.turtle.x, state.laneMargin, state.laneSpacing);
    const minLane = Math.max(0, turtleLane - SPAWN_LANE_RANGE);
    const maxLane = Math.min(state.laneCount - 1, turtleLane + SPAWN_LANE_RANGE);
    const laneSpan = Math.max(1, maxLane - minLane + 1);

    let laneIndex;
    let attempts = 0;
    do {
      laneIndex = minLane + Math.floor(Math.random() * laneSpan);
      attempts++;
    } while (laneIndex === state.lastSpawnedLane && attempts < 5);

    const laneX = getLaneX(laneIndex, state.laneMargin, state.laneSpacing);
    state.lastSpawnedLane = laneIndex;
    ensureWorldCoverage(laneX + state.laneSpacing * 3);

    const dir = Math.random() < 0.5 ? 1 : -1;
    const y = dir === 1 ? -80 : state.gameHeight + 80;

    const vehicleType = state.vehicleDensity > 2 ?
      (Math.random() < 0.6 ? 'car' : 'truck') :
      (Math.random() < 0.7 ? 'car' : 'truck');

    const w = vehicleType === 'car' ? 25 : 35;
    const h = vehicleType === 'car' ? 40 + Math.random() * 20 : 60 + Math.random() * 30;
    const speed = (vehicleType === 'car' ? 2 : 1.5) + Math.random() * 2;

    state.vehicles.push(new Vehicle(laneX, y, w, h, speed * state.gameSpeedMultiplier, dir, vehicleType));
  };

  const handleMove = (dx: number, dy: number) => {
    const state = gameStateRef.current;
    if (!state.running || !state.turtle || state.turtle.moving) return;

    const nx = state.turtle.x + dx * state.turtle.step;
    const ny = state.turtle.y + dy * state.turtle.step;
    let validMove = false;

    if (dx > 0) {
      ensureWorldCoverage(nx + state.laneSpacing * 2);
    }

    if (nx - state.turtle.size / 2 >= 0 && nx + state.turtle.size / 2 <= state.worldWidth) {
      state.turtle.targetX = nx;
      state.turtle.moving = true;
      validMove = true;
    }
    if (ny - state.turtle.size / 2 >= 0 && ny + state.turtle.size / 2 <= state.gameHeight) {
      state.turtle.targetY = ny;
      state.turtle.moving = true;
      validMove = true;
    }

    if (!validMove) {
      state.turtle.moving = false;
      return;
    }

    if (state.turtle.moving && validMove) {
      // Rotation animation
      if (dx !== 0) {
        state.turtle.targetRotation = dx > 0 ? 0.2 : -0.2;
      } else if (dy !== 0) {
        state.turtle.targetRotation = dy > 0 ? 0.1 : -0.1;
      }

      // Score increase
      setScore(prev => prev + 1);
      state.turtle.glowIntensity = 20;

      let direction = null;
      if (dx === 1) direction = 'right';
      else if (dx === -1) direction = 'left';
      else if (dy === -1) direction = 'up';
      else if (dy === 1) direction = 'down';

      state.lastMoveDirection = direction;
      state.lastMoveTime = performance.now();

      createScoreParticle(state.turtle.x, state.turtle.y, direction, state.particles);
      state.screenShake = Math.max(state.screenShake, 3);

      state.animations.push(new Animation(state.turtle, 'scale', 1, 1.2, 100, 'bounce'));
      setTimeout(() => {
        if (state.turtle) {
          state.animations.push(new Animation(state.turtle, 'scale', state.turtle.scale, 1, 100, 'easeOut'));
        }
      }, 100);
    }
  };

  const handleCollision = () => {
    const state = gameStateRef.current;
    if (!state.turtle) return;

    setLives(prev => {
      const newLives = prev - 1;
      if (newLives <= 0) {
        state.running = false;
        setOverlayType('gameOver');
      }
      return newLives;
    });

    createCollisionEffect(state.turtle.x, state.turtle.y, state.particles);
    state.screenShake = Math.max(state.screenShake, 15);

    resetTurtlePosition();
  };

  const resetTurtlePosition = () => {
    const state = gameStateRef.current;
    if (!state.turtle) return;

    const startX = getLaneX(1, state.laneMargin, state.laneSpacing);
    state.animations.push(new Animation(state.turtle, 'x', state.turtle.x, startX, 300, 'easeOut'));
    state.animations.push(new Animation(state.turtle, 'y', state.turtle.y, state.gameHeight / 2, 300, 'easeOut'));
    state.turtle.targetX = startX;
    state.turtle.targetY = state.gameHeight / 2;
    state.dangerLineX = Math.min(state.dangerLineX, startX - 160);
    ensureWorldCoverage(startX + state.laneSpacing * 2);
    state.roadStripes = initRoadStripes(state.gameWidth, state.gameHeight, state.cameraX);
  };

  const update = (dt: number) => {
    const state = gameStateRef.current;
    if (!state.running || !state.turtle) return;

    const deltaSeconds = dt / 1000;
    const dangerSpeed = 35 + score * 0.5 + state.gameSpeedMultiplier * 15;
    state.dangerLineX += dangerSpeed * deltaSeconds;

    const maxDangerPosition = state.worldWidth - 40;
    state.dangerLineX = Math.min(state.dangerLineX, maxDangerPosition);

    // Update game objects
    state.turtle.update(dt);
    state.vehicles.forEach(v => v.update(dt));
    state.particles = state.particles.filter(p => {
      p.update(dt);
      return !p.isDead();
    });
    state.animations = state.animations.filter(a => {
      a.update(dt);
      return !a.completed;
    });

    const maxCamera = Math.max(0, state.worldWidth - state.gameWidth);
    state.cameraX = Math.min(Math.max(state.turtle.x - state.gameWidth / 2, 0), maxCamera);
    updateRoadStripes(state.roadStripes, dt, state.gameSpeedMultiplier, state.cameraX, state.gameWidth);

    // Update screen shake
    if (state.screenShake > 0) {
      state.screenShake *= 0.9;
      if (state.screenShake < 0.1) state.screenShake = 0;
    }

    // Remove off-screen vehicles
    state.vehicles = state.vehicles.filter(v => v.y + v.h > -100 && v.y < state.gameHeight + 100);

    // Spawn vehicles
    state.spawnTimer += dt;
    if (state.spawnTimer >= state.spawnInterval) {
      state.spawnTimer = 0;

      const vehiclesToSpawn = Math.floor(state.vehicleDensity);
      const extraVehicleChance = state.vehicleDensity - vehiclesToSpawn;

      for (let i = 0; i < vehiclesToSpawn; i++) {
        spawnVehicle();
      }

      if (Math.random() < extraVehicleChance) {
        spawnVehicle();
      }

      // Progressive difficulty
      const currentScoreLevel = Math.floor(score / 10);
      const lastScoreLevel = Math.floor(state.lastSpeedIncreaseScore / 10);

      if (currentScoreLevel > lastScoreLevel) {
        state.spawnInterval = Math.max(600, state.spawnInterval - 50);
        state.gameSpeedMultiplier += 0.15;
        state.vehicleDensity += 0.3;
        state.lastSpeedIncreaseScore = score;

        createSpeedIncreaseEffect(state.gameWidth, state.gameHeight, state.particles);
        state.screenShake = Math.max(state.screenShake, 8);
      }
    }

    // Collision detection
    state.vehicles.forEach(v => {
      if (checkCollision(state.turtle!.getRect(), v.getRect())) {
        handleCollision();
      }
    });

    if (state.turtle.x - state.turtle.size / 2 <= state.dangerLineX) {
      handleCollision();
    }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = gameStateRef.current;

    ctx.save();
    ctx.translate(-state.cameraX, 0);

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, state.worldWidth, 0);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(0.3, '#98FB98');
    gradient.addColorStop(0.6, '#90EE90');
    gradient.addColorStop(1, '#696969');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, state.worldWidth, state.gameHeight);

    const { startIndex, endIndex } = getVisibleLaneRange(
      state.cameraX,
      state.gameWidth,
      state.laneMargin,
      state.laneSpacing,
      state.laneCount
    );

    // Draw crosswalk patterns
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    let crosswalkIndex = Math.max(0, startIndex - (startIndex % 3));
    for (; crosswalkIndex <= endIndex; crosswalkIndex += 3) {
      const x = getLaneX(crosswalkIndex, state.laneMargin, state.laneSpacing);
      for (let y = 0; y < state.gameHeight; y += 20) {
        ctx.fillRect(x - 8, y, 16, 10);
      }
    }

    // Draw road lanes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let i = startIndex; i <= endIndex; i++) {
      const x = getLaneX(i, state.laneMargin, state.laneSpacing);
      for (let y = 0; y < state.gameHeight; y += 40) {
        ctx.fillRect(x - 1, y, 2, 20);
      }
    }

    drawRoadStripes(ctx, state.roadStripes);

    // Draw danger line
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 107, 53, 0.8)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(state.dangerLineX, 0);
    ctx.lineTo(state.dangerLineX, state.gameHeight);
    ctx.stroke();
    ctx.restore();

    // Draw game objects
    state.vehicles.forEach(v => v.draw(ctx, state.screenShake));
    if (state.turtle) {
      state.turtle.draw(ctx, state.screenShake);
    }
    state.particles.forEach(p => p.draw(ctx));

    ctx.restore();

    // Draw UI overlays
    if (state.gameSpeedMultiplier > 1) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = 'bold 16px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 4;
      ctx.fillText(`${state.gameSpeedMultiplier.toFixed(1)}x Speed Boost!`, state.gameWidth / 2, 30);
      ctx.restore();
    }

    // Draw last move direction indicator
    if (state.lastMoveDirection && performance.now() - state.lastMoveTime < 1000) {
      ctx.save();
      const alpha = 1 - (performance.now() - state.lastMoveTime) / 1000;
      ctx.globalAlpha = alpha;

      let color, icon, text;
      switch (state.lastMoveDirection) {
        case 'right': color = '#f39c12'; icon = '➡️'; text = '+1 Right'; break;
        case 'left': color = '#3498db'; icon = '⬅️'; text = '+1 Left'; break;
        case 'up': color = '#e74c3c'; icon = '⬆️'; text = '+1 Up'; break;
        case 'down': color = '#9b59b6'; icon = '⬇️'; text = '+1 Down'; break;
        default: color = '#4a9f4a'; icon = ''; text = '';
      }

      ctx.fillStyle = color;
      ctx.font = 'bold 14px Fredoka, sans-serif';
      ctx.textAlign = 'left';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      ctx.shadowBlur = 2;
      ctx.fillText(`${icon} ${text}`, 20, 60);
      ctx.restore();
    }

    // Draw progress indicator
    const progress = score % 10;
    const progressWidth = (progress / 10) * (state.gameWidth - 40);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(20, 20, state.gameWidth - 40, 4);
    ctx.fillStyle = '#4a9f4a';
    ctx.fillRect(20, 20, progressWidth, 4);

    // Draw next speed increase indicator
    const nextSpeedScore = Math.ceil((score + 1) / 10) * 10;
    const scoresToNext = nextSpeedScore - score;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 107, 53, 0.8)';
    ctx.font = 'bold 12px Fredoka, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`🚀 Speed up in: ${scoresToNext} moves`, state.gameWidth - 20, 45);
    ctx.restore();
  };

  const loop = (timestamp: number) => {
    const state = gameStateRef.current;
    
    if (!state.lastTime) {
      state.lastTime = timestamp;
    }

    const dt = timestamp - state.lastTime;
    state.lastTime = timestamp;

    if (state.running) {
      update(dt);
      draw();
    }

    requestAnimationFrame(loop);
  };

  const startGame = () => {
    const state = gameStateRef.current;
    state.laneCount = BASE_LANE_COUNT;
    recalculateWorldMetrics(true);

    const startX = getLaneX(1, state.laneMargin, state.laneSpacing);
    state.turtle = new Turtle(startX, state.gameHeight / 2);
    state.turtle.step = state.laneSpacing;
    ensureWorldCoverage(startX + state.laneSpacing * 2);

    state.vehicles = [];
    state.particles = [];
    state.animations = [];
    state.screenShake = 0;
    state.lastMoveDirection = null;
    state.lastMoveTime = 0;
    state.gameSpeedMultiplier = 1;
    state.spawnInterval = 1500;
    state.lastSpeedIncreaseScore = 0;
    state.vehicleDensity = 1;
    state.spawnTimer = 0;
    state.lastSpawnedLane = -1;
    state.cameraX = 0;
    state.dangerLineX = state.laneMargin - 80;
    state.roadStripes = initRoadStripes(state.gameWidth, state.gameHeight, state.cameraX);

    setScore(0);
    setLives(3);
    setOverlayType('hidden');
    state.running = true;
    state.lastTime = 0;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      const state = gameStateRef.current;
      state.gameWidth = window.innerWidth;
      state.gameHeight = window.innerHeight;
      canvas.width = state.gameWidth;
      canvas.height = state.gameHeight;
      recalculateWorldMetrics();

      if (state.turtle) {
        ensureWorldCoverage(state.turtle.x + state.laneSpacing * 2);
        const halfSize = state.turtle.size / 2;
        state.turtle.x = Math.min(Math.max(state.turtle.x, halfSize), state.worldWidth - halfSize);
        state.turtle.y = Math.min(Math.max(state.turtle.y, halfSize), state.gameHeight - halfSize);
        state.turtle.step = state.laneSpacing;
      }

      if (state.roadStripes.length) {
        state.roadStripes = initRoadStripes(state.gameWidth, state.gameHeight, state.cameraX);
      }

      if (!state.running) {
        draw();
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      const state = gameStateRef.current;
      if (!state.running) return;

      let dx = 0, dy = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        dy = -1;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        dy = 1;
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        dx = -1;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        dx = 1;
      }

      if (dx !== 0 || dy !== 0) {
        handleMove(dx, dy);
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
        style={{
          background: 'linear-gradient(90deg, #87ceeb 0%, #98fb98 30%, #90ee90 60%, #696969 100%)'
        }}
      />
      <TopBar score={score} lives={lives} />
      <Controls onMove={handleMove} running={gameStateRef.current.running} />
      <GameOverlay
        type={overlayType}
        score={score}
        onStart={startGame}
        onRestart={startGame}
      />
    </div>
  );
}
