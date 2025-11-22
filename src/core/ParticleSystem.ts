import { Vector2 } from "./Vector2";

export interface ParticleConfig {
  count: number;
  lifetime: number; // Seconds
  speed: number;
  speedVariance?: number;
  colors: string[];
  size: number;
  sizeVariance?: number;
  gravity?: number;
  fadeOut?: boolean;
  spread?: number; // Angle in radians
  shape?: "circle" | "square";
}

export class Particle {
  position: Vector2;
  velocity: Vector2;
  color: string;
  size: number;
  lifetime: number;
  maxLifetime: number;
  active: boolean = false;
  
  constructor() {
    this.position = new Vector2(0, 0);
    this.velocity = new Vector2(0, 0);
    this.color = "#fff";
    this.size = 1;
    this.lifetime = 0;
    this.maxLifetime = 1;
  }
  
  reset(position: Vector2, velocity: Vector2, color: string, size: number, lifetime: number) {
    // Create new Vector2 to handle both proper Vector2 objects and plain {x, y} objects
    this.position = new Vector2(position.x, position.y);
    this.velocity = new Vector2(velocity.x, velocity.y);
    this.color = color;
    this.size = size;
    this.lifetime = lifetime;
    this.maxLifetime = lifetime;
    this.active = true;
  }
  
  update(dt: number, gravity: number = 0) {
    if (!this.active) return;
    
    this.lifetime -= dt;
    
    if (this.lifetime <= 0) {
      this.active = false;
      return;
    }
    
    // Apply physics
    this.velocity.y += gravity * dt;
    this.position = this.position.add(this.velocity.scale(dt));
  }
  
  getAlpha(fadeOut: boolean): number {
    if (!fadeOut) return 1;
    return Math.max(0, this.lifetime / this.maxLifetime);
  }
}

export class ParticleEmitter {
  private particles: Particle[] = [];
  private particleIndex: number = 0;
  private maxParticles: number;
  
  constructor(maxParticles: number = 500) {
    this.maxParticles = maxParticles;
    
    // Pre-allocate particles
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push(new Particle());
    }
  }
  
  emit(position: Vector2, config: ParticleConfig) {
    const particlesToEmit = Math.min(config.count, this.maxParticles);
    
    for (let i = 0; i < particlesToEmit; i++) {
      const particle = this.particles[this.particleIndex];
      this.particleIndex = (this.particleIndex + 1) % this.maxParticles;
      
      // Random values within variance
      const speed = config.speed + (config.speedVariance ? (Math.random() - 0.5) * config.speedVariance : 0);
      const size = config.size + (config.sizeVariance ? (Math.random() - 0.5) * config.sizeVariance : 0);
      const color = config.colors[Math.floor(Math.random() * config.colors.length)];
      
      // Calculate velocity with spread
      const baseAngle = Math.atan2(-1, 0); // Default upward
      const spread = config.spread || Math.PI * 2;
      const angle = baseAngle + (Math.random() - 0.5) * spread;
      
      const velocity = new Vector2(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed
      );
      
      particle.reset(position, velocity, color, size, config.lifetime);
    }
  }
  
  update(dt: number, gravity: number = 0) {
    for (const particle of this.particles) {
      particle.update(dt, gravity);
    }
  }
  
  draw(ctx: CanvasRenderingContext2D, fadeOut: boolean = true, shape: string = "circle") {
    ctx.save();
    
    for (const particle of this.particles) {
      if (!particle.active) continue;
      
      ctx.globalAlpha = particle.getAlpha(fadeOut);
      ctx.fillStyle = particle.color;
      
      if (shape === "circle") {
        ctx.beginPath();
        ctx.arc(particle.position.x, particle.position.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(
          particle.position.x - particle.size / 2,
          particle.position.y - particle.size / 2,
          particle.size,
          particle.size
        );
      }
    }
    
    ctx.restore();
  }
  
  // Helper method to get active particle count for debugging
  getActiveCount(): number {
    return this.particles.filter(p => p.active).length;
  }
}

// Singleton particle system manager
export class ParticleSystem {
  private static instance: ParticleSystem;
  private emitters: Map<string, ParticleEmitter> = new Map();
  
  // Predefined effect configurations
  static readonly EFFECTS = {
    explosion: {
      count: 40,
      lifetime: 0.6,
      speed: 250,
      speedVariance: 120,
      colors: ["#fff", "#ff0", "#ff8800", "#f80", "#f00", "#800"],
      size: 5,
      sizeVariance: 3,
      gravity: 150,
      fadeOut: true,
      spread: Math.PI * 2
    },
    blood: {
      count: 20,
      lifetime: 1.2,
      speed: 120,
      speedVariance: 60,
      colors: ["#800", "#f00", "#400", "#600"],
      size: 4,
      sizeVariance: 2,
      gravity: 300,
      fadeOut: true,
      spread: Math.PI * 1.5
    },
    levelUp: {
      count: 80,
      lifetime: 2.5,
      speed: 180,
      speedVariance: 80,
      colors: ["#0ff", "#0af", "#fff", "#4a9eff", "#51cf66"],
      size: 4,
      sizeVariance: 2,
      gravity: -30,
      fadeOut: true,
      spread: Math.PI * 2
    },
    hit: {
      count: 15,
      lifetime: 0.4,
      speed: 150,
      speedVariance: 40,
      colors: ["#fff", "#ff0", "#ffd93d"],
      size: 3,
      sizeVariance: 1,
      gravity: 0,
      fadeOut: true,
      spread: Math.PI * 1.2
    },
    pickup: {
      count: 25,
      lifetime: 1,
      speed: 100,
      speedVariance: 30,
      colors: ["#ffd700", "#ff0", "#fa0", "#fff"],
      size: 3,
      sizeVariance: 1,
      gravity: -80,
      fadeOut: true,
      spread: Math.PI * 2
    },
    dash: {
      count: 8,
      lifetime: 0.6,
      speed: 20,
      speedVariance: 10,
      colors: ["#0ff", "#08f", "#4a9eff"],
      size: 5,
      sizeVariance: 2,
      gravity: 0,
      fadeOut: true,
      spread: Math.PI * 0.5,
      shape: "square" as const
    },
    trail: {
      count: 3,
      lifetime: 0.3,
      speed: 10,
      speedVariance: 5,
      colors: ["#4a9eff", "#0af", "#08f"],
      size: 3,
      sizeVariance: 1,
      gravity: 0,
      fadeOut: true,
      spread: Math.PI * 0.2
    },
    muzzleFlash: {
      count: 12,
      lifetime: 0.15,
      speed: 80,
      speedVariance: 40,
      colors: ["#fff", "#ff0", "#f80"],
      size: 3,
      sizeVariance: 1,
      gravity: 0,
      fadeOut: true,
      spread: Math.PI * 0.4
    },
    sparkle: {
      count: 8,
      lifetime: 0.6,
      speed: 60,
      speedVariance: 30,
      colors: ["#fff", "#ffd700", "#0ff"],
      size: 2,
      sizeVariance: 1,
      gravity: -50,
      fadeOut: true,
      spread: Math.PI * 2
    },
    energyTrail: {
      count: 2,
      lifetime: 0.25,
      speed: 5,
      speedVariance: 2,
      colors: ["#0af", "#4a9eff", "#08f"],
      size: 4,
      sizeVariance: 1,
      gravity: 0,
      fadeOut: true,
      spread: 0
    },
    criticalHit: {
      count: 30,
      lifetime: 0.8,
      speed: 200,
      speedVariance: 80,
      colors: ["#ff0", "#f80", "#ff3232", "#fff"],
      size: 5,
      sizeVariance: 2,
      gravity: 50,
      fadeOut: true,
      spread: Math.PI * 2
    },
    shockwave: {
      count: 50,
      lifetime: 0.4,
      speed: 300,
      speedVariance: 50,
      colors: ["#0ff", "#4a9eff", "#fff"],
      size: 3,
      sizeVariance: 1,
      gravity: 0,
      fadeOut: true,
      spread: Math.PI * 2
    }
  };
  
  private constructor() {
    // Create emitters for common effects
    this.emitters.set("main", new ParticleEmitter(1000));
    this.emitters.set("ui", new ParticleEmitter(200));
  }
  
  static getInstance(): ParticleSystem {
    if (!ParticleSystem.instance) {
      ParticleSystem.instance = new ParticleSystem();
    }
    return ParticleSystem.instance;
  }
  
  emit(effectName: keyof typeof ParticleSystem.EFFECTS, position: Vector2, emitterName: string = "main") {
    const config = ParticleSystem.EFFECTS[effectName];
    const emitter = this.emitters.get(emitterName);
    
    if (config && emitter) {
      emitter.emit(position, config);
    }
  }
  
  emitCustom(position: Vector2, config: ParticleConfig, emitterName: string = "main") {
    const emitter = this.emitters.get(emitterName);
    if (emitter) {
      emitter.emit(position, config);
    }
  }
  
  update(dt: number) {
    for (const [_, emitter] of this.emitters) {
      emitter.update(dt, 0);
    }
    
    // Update with gravity for specific effects
    const mainEmitter = this.emitters.get("main");
    if (mainEmitter) {
      for (const effectName in ParticleSystem.EFFECTS) {
        const config = ParticleSystem.EFFECTS[effectName as keyof typeof ParticleSystem.EFFECTS];
        if (config.gravity) {
          mainEmitter.update(dt, config.gravity);
        }
      }
    }
  }
  
  draw(ctx: CanvasRenderingContext2D) {
    for (const [_, emitter] of this.emitters) {
      emitter.draw(ctx, true);
    }
  }
  
  // Debug info
  getDebugInfo(): string {
    let total = 0;
    for (const [_, emitter] of this.emitters) {
      total += emitter.getActiveCount();
    }
    return `Active Particles: ${total}`;
  }
}
