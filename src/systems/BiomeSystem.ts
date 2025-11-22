import { Vector2 } from '../core/Vector2';
import { ParticleSystem } from '../core/ParticleSystem';

export interface Hazard {
  id: string;
  type: 'damage_zone' | 'slow_zone' | 'spawn_point' | 'environmental';
  position: Vector2;
  radius: number;
  damage?: number;
  slowAmount?: number;
  interval?: number;
  timer?: number;
  active: boolean;
}

export interface BiomeModifiers {
  enemySpeedMultiplier: number;
  enemyHealthMultiplier: number;
  enemySpawnRateMultiplier: number;
  playerSpeedMultiplier: number;
  visibilityMultiplier: number;
  scoreMultiplier: number;
}

export interface BiomeAmbientEffect {
  type: 'particles' | 'overlay' | 'shake';
  config: any;
}

export interface BiomeConfig {
  id: string;
  name: string;
  description: string;
  backgroundColor: string;
  backgroundPattern?: string;
  modifiers: BiomeModifiers;
  hazards: Hazard[];
  ambientEffects: BiomeAmbientEffect[];
  musicTrack?: string;
}

export class Biome {
  public config: BiomeConfig;
  public hazards: Hazard[];
  private particleSystem: ParticleSystem;
  private ambientTimer: number = 0;

  constructor(config: BiomeConfig) {
    this.config = config;
    this.hazards = config.hazards.map(h => ({ ...h }));
    this.particleSystem = ParticleSystem.getInstance();
  }

  public update(dt: number, canvasWidth: number, canvasHeight: number): void {
    // Update hazards
    this.hazards.forEach(hazard => {
      if (!hazard.active) return;

      hazard.timer = (hazard.timer || 0) + dt;

      if (hazard.interval && hazard.timer >= hazard.interval) {
        hazard.timer = 0;
        this.triggerHazard(hazard);
      }
    });

    // Update ambient effects
    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.1) {
      this.ambientTimer = 0;
      this.updateAmbientEffects(canvasWidth, canvasHeight);
    }
  }

  private triggerHazard(hazard: Hazard): void {
    switch (hazard.type) {
      case 'damage_zone':
        this.particleSystem.emit('explosion', hazard.position);
        break;
      case 'environmental':
        // Special environmental effects
        break;
    }
  }

  private updateAmbientEffects(canvasWidth: number, canvasHeight: number): void {
    this.config.ambientEffects.forEach(effect => {
      if (effect.type === 'particles') {
        // Spawn ambient particles
        const x = Math.random() * canvasWidth;
        const y = Math.random() * canvasHeight;
        const pos = new Vector2(x, y);
        
        switch (effect.config.particleType) {
          case 'snow':
            // Snow particles
            break;
          case 'sand':
            // Sand particles
            break;
          case 'ash':
            // Ash particles
            break;
        }
      }
    });
  }

  public render(ctx: CanvasRenderingContext2D): void {
    // Render background
    ctx.fillStyle = this.config.backgroundColor;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Render hazards
    this.hazards.forEach(hazard => {
      if (!hazard.active) return;

      ctx.save();
      
      switch (hazard.type) {
        case 'damage_zone':
          ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
          ctx.beginPath();
          ctx.arc(hazard.position.x, hazard.position.y, hazard.radius, 0, Math.PI * 2);
          ctx.fill();
          
          // Pulsing border
          const pulse = Math.sin(Date.now() / 200) * 0.5 + 0.5;
          ctx.strokeStyle = `rgba(255, 0, 0, ${0.5 + pulse * 0.5})`;
          ctx.lineWidth = 3;
          ctx.stroke();
          break;
          
        case 'slow_zone':
          ctx.fillStyle = 'rgba(0, 100, 255, 0.2)';
          ctx.beginPath();
          ctx.arc(hazard.position.x, hazard.position.y, hazard.radius, 0, Math.PI * 2);
          ctx.fill();
          break;
          
        case 'spawn_point':
          ctx.fillStyle = 'rgba(150, 0, 255, 0.3)';
          ctx.beginPath();
          ctx.arc(hazard.position.x, hazard.position.y, hazard.radius, 0, Math.PI * 2);
          ctx.fill();
          break;
      }
      
      ctx.restore();
    });

    // Render ambient overlays
    this.config.ambientEffects.forEach(effect => {
      if (effect.type === 'overlay') {
        ctx.save();
        ctx.fillStyle = effect.config.color;
        ctx.globalAlpha = effect.config.alpha || 0.1;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
      }
    });
  }

  public checkHazardCollision(position: Vector2): { inHazard: boolean; damage: number; slow: number } {
    let totalDamage = 0;
    let totalSlow = 0;
    let inHazard = false;

    this.hazards.forEach(hazard => {
      if (!hazard.active) return;

      const distance = position.distanceTo(hazard.position);
      if (distance <= hazard.radius) {
        inHazard = true;
        if (hazard.damage) totalDamage += hazard.damage;
        if (hazard.slowAmount) totalSlow += hazard.slowAmount;
      }
    });

    return { inHazard, damage: totalDamage, slow: totalSlow };
  }
}

export class BiomeManager {
  private biomes: Map<string, BiomeConfig> = new Map();
  private currentBiome: Biome | null = null;

  constructor() {
    this.initializeBiomes();
  }

  private initializeBiomes(): void {
    // Desert Biome
    this.biomes.set('desert', {
      id: 'desert',
      name: 'Brennende Wüste',
      description: 'Eine trostlose Wüste mit Sandstürmen und Hitzewellen',
      backgroundColor: '#d4a574',
      modifiers: {
        enemySpeedMultiplier: 0.9,
        enemyHealthMultiplier: 1.0,
        enemySpawnRateMultiplier: 1.1,
        playerSpeedMultiplier: 0.95,
        visibilityMultiplier: 0.85,
        scoreMultiplier: 1.2
      },
      hazards: [
        {
          id: 'sandstorm_1',
          type: 'slow_zone',
          position: new Vector2(400, 300),
          radius: 150,
          slowAmount: 0.3,
          active: true
        },
        {
          id: 'heatwave_1',
          type: 'damage_zone',
          position: new Vector2(800, 400),
          radius: 100,
          damage: 2,
          interval: 1,
          active: true
        }
      ],
      ambientEffects: [
        {
          type: 'particles',
          config: { particleType: 'sand', density: 0.5 }
        },
        {
          type: 'overlay',
          config: { color: '#ffaa00', alpha: 0.05 }
        }
      ]
    });

    // Arctic Biome
    this.biomes.set('arctic', {
      id: 'arctic',
      name: 'Frostiges Ödland',
      description: 'Eine gefrorene Eiswüste mit rutschigem Boden',
      backgroundColor: '#d0e8f2',
      modifiers: {
        enemySpeedMultiplier: 0.8,
        enemyHealthMultiplier: 1.2,
        enemySpawnRateMultiplier: 0.9,
        playerSpeedMultiplier: 1.1, // Rutschig = schneller
        visibilityMultiplier: 0.9,
        scoreMultiplier: 1.3
      },
      hazards: [
        {
          id: 'ice_patch_1',
          type: 'slow_zone',
          position: new Vector2(300, 200),
          radius: 120,
          slowAmount: 0,
          active: true
        },
        {
          id: 'blizzard_zone',
          type: 'environmental',
          position: new Vector2(600, 400),
          radius: 200,
          active: true
        }
      ],
      ambientEffects: [
        {
          type: 'particles',
          config: { particleType: 'snow', density: 0.8 }
        },
        {
          type: 'overlay',
          config: { color: '#ffffff', alpha: 0.08 }
        }
      ]
    });

    // Volcano Biome
    this.biomes.set('volcano', {
      id: 'volcano',
      name: 'Vulkanische Hölle',
      description: 'Ein aktiver Vulkan mit Lavaströmen und Meteorschauern',
      backgroundColor: '#2a0a0a',
      modifiers: {
        enemySpeedMultiplier: 1.0,
        enemyHealthMultiplier: 0.9,
        enemySpawnRateMultiplier: 1.2,
        playerSpeedMultiplier: 1.0,
        visibilityMultiplier: 0.7,
        scoreMultiplier: 1.5
      },
      hazards: [
        {
          id: 'lava_pool_1',
          type: 'damage_zone',
          position: new Vector2(500, 350),
          radius: 100,
          damage: 5,
          interval: 0.5,
          active: true
        },
        {
          id: 'lava_pool_2',
          type: 'damage_zone',
          position: new Vector2(900, 200),
          radius: 80,
          damage: 5,
          interval: 0.5,
          active: true
        },
        {
          id: 'meteor_zone',
          type: 'environmental',
          position: new Vector2(700, 500),
          radius: 50,
          active: true
        }
      ],
      ambientEffects: [
        {
          type: 'particles',
          config: { particleType: 'ash', density: 0.6 }
        },
        {
          type: 'overlay',
          config: { color: '#ff4400', alpha: 0.1 }
        }
      ]
    });
  }

  public setBiome(biomeId: string): boolean {
    const config = this.biomes.get(biomeId);
    if (!config) {
      console.error(`Biome '${biomeId}' not found`);
      return false;
    }

    this.currentBiome = new Biome(config);
    return true;
  }

  public getCurrentBiome(): Biome | null {
    return this.currentBiome;
  }

  public getBiomeConfig(biomeId: string): BiomeConfig | undefined {
    return this.biomes.get(biomeId);
  }

  public getAllBiomes(): BiomeConfig[] {
    return Array.from(this.biomes.values());
  }

  public selectRandomBiome(): string {
    const biomeIds = Array.from(this.biomes.keys());
    const randomId = biomeIds[Math.floor(Math.random() * biomeIds.length)];
    this.setBiome(randomId);
    return randomId;
  }

  public update(dt: number, canvasWidth: number, canvasHeight: number): void {
    if (this.currentBiome) {
      this.currentBiome.update(dt, canvasWidth, canvasHeight);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    if (this.currentBiome) {
      this.currentBiome.render(ctx);
    }
  }
}

