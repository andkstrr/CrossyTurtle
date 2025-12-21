// Animation utilities
export class Animation {
  target: any;
  property: string;
  from: number;
  to: number;
  duration: number;
  elapsed: number;
  easing: string;
  completed: boolean;

  constructor(target: any, property: string, from: number, to: number, duration: number, easing = 'easeOut') {
    this.target = target;
    this.property = property;
    this.from = from;
    this.to = to;
    this.duration = duration;
    this.elapsed = 0;
    this.easing = easing;
    this.completed = false;
  }

  update(dt: number) {
    this.elapsed += dt;
    const progress = Math.min(this.elapsed / this.duration, 1);
    const easedProgress = this.getEasedProgress(progress);

    this.target[this.property] = this.from + (this.to - this.from) * easedProgress;

    if (progress >= 1) {
      this.completed = true;
    }
  }

  getEasedProgress(t: number): number {
    switch (this.easing) {
      case 'easeOut': return 1 - Math.pow(1 - t, 3);
      case 'easeIn': return t * t * t;
      case 'easeInOut': return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      case 'bounce': return 1 - Math.pow(1 - t, 2) * Math.abs(Math.cos(t * Math.PI * 3));
      default: return t;
    }
  }
}

// Particle system for visual effects
export class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;

  constructor(x: number, y: number, vx: number, vy: number, color: string, life: number, size = 4) {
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

  update(dt: number) {
    this.x += this.vx * dt / 16.67;
    this.y += this.vy * dt / 16.67;
    this.vy += this.gravity;
    this.life -= dt;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const alpha = this.life / this.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  isDead(): boolean {
    return this.life <= 0;
  }
}

// Enhanced Turtle class with smooth animations
export class Turtle {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  size: number;
  color: string;
  shellColor: string;
  step: number;
  moving: boolean;
  rotation: number;
  targetRotation: number;
  bobOffset: number;
  scale: number;
  glowIntensity: number;
  moveSpeed: number;

  constructor(x: number, y: number, size = 32) {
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

  draw(ctx: CanvasRenderingContext2D, screenShake: number) {
    ctx.save();

    const shakeX = (Math.random() - 0.5) * screenShake;
    const shakeY = (Math.random() - 0.5) * screenShake;

    ctx.translate(this.x + shakeX, this.y + shakeY + Math.sin(this.bobOffset) * 2);
    ctx.rotate(this.rotation);
    ctx.scale(this.scale, this.scale);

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

  update(dt: number) {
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
export class Vehicle {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  dir: number;
  type: string;
  color: string;
  bobOffset: number;
  glowIntensity: number;

  constructor(x: number, y: number, w: number, h: number, speed: number, dir: number, type = 'car') {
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

  getRandomColor(): string {
    const colors = [
      '#e74c3c', '#3498db', '#2ecc71', '#9b59b6',
      '#f39c12', '#e67e22', '#1abc9c', '#34495e'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  update(dt: number) {
    this.y += this.speed * this.dir * dt / 16.67;
    this.bobOffset += dt * 0.003;

    if (this.glowIntensity > 0) {
      this.glowIntensity -= dt * 0.05;
    }
  }

  draw(ctx: CanvasRenderingContext2D, screenShake: number) {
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

  drawCar(ctx: CanvasRenderingContext2D) {
    // Main body
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(this.x - this.w / 2, this.y, this.w, this.h, 8);
    ctx.fill();

    // Windows
    ctx.fillStyle = '#333';
    ctx.fillRect(this.x - this.w / 2 + 4, this.y + 8, this.w - 8, this.h - 16);

    // Lights
    ctx.fillStyle = '#fff';
    if (this.dir > 0) {
      ctx.fillRect(this.x - 6, this.y + this.h - 4, 4, 4);
      ctx.fillRect(this.x + 2, this.y + this.h - 4, 4, 4);
    } else {
      ctx.fillRect(this.x - 6, this.y, 4, 4);
      ctx.fillRect(this.x + 2, this.y, 4, 4);
    }

    // Wheels
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(this.x - this.w / 2 - 4, this.y + 12, 6, 0, Math.PI * 2);
    ctx.arc(this.x + this.w / 2 + 4, this.y + 12, 6, 0, Math.PI * 2);
    ctx.arc(this.x - this.w / 2 - 4, this.y + this.h - 12, 6, 0, Math.PI * 2);
    ctx.arc(this.x + this.w / 2 + 4, this.y + this.h - 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTruck(ctx: CanvasRenderingContext2D) {
    // Main body
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x - this.w / 2, this.y, this.w, this.h);

    // Cab
    const cabHeight = this.h * 0.3;
    if (this.dir > 0) {
      ctx.fillRect(this.x - this.w / 2 - 8, this.y + this.h - cabHeight, this.w + 16, cabHeight);
    } else {
      ctx.fillRect(this.x - this.w / 2 - 8, this.y, this.w + 16, cabHeight);
    }

    // Wheels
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
