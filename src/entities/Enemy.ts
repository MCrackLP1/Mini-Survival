import { Entity } from "./Entity";
import { Vector2 } from "../core/Vector2";
import { Player } from "./Player";
import { Sprite } from "../core/Sprite";
import { Assets } from "../core/Assets";
import { EnemyProjectile } from "./EnemyProjectile";
import { GameConfig } from "../core/GameConfig";
import { Boundary } from "../core/Boundary";

export const EnemyType = {
  BASIC: "basic",
  FAST: "fast",
  TANK: "tank",
  SWARMER: "swarmer",
  SHOOTER: "shooter",
  BOMBER: "bomber",
  NECROMANCER: "necromancer",
  ASSASSIN: "assassin"
} as const;

export type EnemyType = typeof EnemyType[keyof typeof EnemyType];

export class Enemy extends Entity {
  id: string;
  speed: number;
  hp: number;
  maxHp: number;
  damage: number;
  target: Player;
  sprite: Sprite;
  type: EnemyType;
  xpValue: number;
  
  // Shooter specific
  fireRate: number = 2.0;
  timeSinceLastShot: number = 0;
  
  // Bomber specific
  explosionRadius?: number;
  explosionDamage?: number;
  
  // Necromancer specific
  summonInterval?: number;
  summonCount?: number;
  summonTimer: number = 0;
  
  // Assassin specific
  cloakDuration?: number;
  teleportRange?: number;
  isCloaked: boolean = false;
  cloakTimer: number = 0;
  hasTeleported: boolean = false;

  constructor(position: Vector2, type: EnemyType, target: Player, difficultyMultiplier: number = 1.0) {
    super(position, 12);
    this.id = Math.random().toString(36).substr(2, 9);
    this.target = target;
    this.type = type;
    
    // Get Base Stats from Config
    let stats;
    switch(type) {
        case EnemyType.FAST: stats = GameConfig.ENEMIES.FAST; break;
        case EnemyType.TANK: stats = GameConfig.ENEMIES.TANK; break;
        case EnemyType.SWARMER: stats = GameConfig.ENEMIES.SWARMER; break;
        case EnemyType.SHOOTER: stats = GameConfig.ENEMIES.SHOOTER; break;
        case EnemyType.BOMBER: stats = GameConfig.ENEMIES.BOMBER; break;
        case EnemyType.NECROMANCER: stats = GameConfig.ENEMIES.NECROMANCER; break;
        case EnemyType.ASSASSIN: stats = GameConfig.ENEMIES.ASSASSIN; break;
        case EnemyType.BASIC: 
        default:
            stats = GameConfig.ENEMIES.BASIC; break;
    }

    // Apply Scaling
    // HP and Damage scale with difficulty. Speed stays flat or scales very slowly (not implemented here to avoid uncontrollability)
    this.maxHp = Math.floor(stats.HP * difficultyMultiplier);
    this.hp = this.maxHp;
    this.damage = Math.floor(stats.DAMAGE * difficultyMultiplier);
    this.speed = stats.SPEED;
    this.radius = stats.RADIUS;
    this.xpValue = Math.ceil(stats.XP_VALUE * difficultyMultiplier); // More XP for harder enemies? Sure.
    
    // Type-specific properties
    if (type === EnemyType.BOMBER) {
        const bomberStats = stats as typeof GameConfig.ENEMIES.BOMBER;
        this.explosionRadius = bomberStats.EXPLOSION_RADIUS;
        this.explosionDamage = Math.floor(bomberStats.EXPLOSION_DAMAGE * difficultyMultiplier);
    }
    if (type === EnemyType.NECROMANCER) {
        const necroStats = stats as typeof GameConfig.ENEMIES.NECROMANCER;
        this.summonInterval = necroStats.SUMMON_INTERVAL;
        this.summonCount = necroStats.SUMMON_COUNT;
    }
    if (type === EnemyType.ASSASSIN) {
        const assassinStats = stats as typeof GameConfig.ENEMIES.ASSASSIN;
        this.cloakDuration = assassinStats.CLOAK_DURATION;
        this.teleportRange = assassinStats.TELEPORT_RANGE;
    }
    
    // Sprite Setup
    switch(type) {
        case EnemyType.FAST:
            this.sprite = new Sprite(Assets.bat(), 2);
            break;
        case EnemyType.TANK:
            this.sprite = new Sprite(Assets.golem(), 3);
            break;
        case EnemyType.SWARMER:
            this.sprite = new Sprite(Assets.swarmer(), 1.5); 
            break;
        case EnemyType.SHOOTER:
            this.sprite = new Sprite(Assets.shooter(), 2);
            break;
        case EnemyType.BOMBER:
            this.sprite = new Sprite(Assets.bomber(), 2.5);
            break;
        case EnemyType.NECROMANCER:
            this.sprite = new Sprite(Assets.necromancer(), 2.5);
            break;
        case EnemyType.ASSASSIN:
            this.sprite = new Sprite(Assets.assassin(), 2.2);
            break;
        case EnemyType.BASIC:
        default:
            this.sprite = new Sprite(Assets.goblin(), 2);
            break;
    }
    this.sprite.addAnimation("idle", [{x:0, y:0, w:16, h:16, duration: 100}]);
    this.sprite.play("idle");
  }

  update(dt: number): EnemyProjectile | null {
    let dir: Vector2;
    let projectile: EnemyProjectile | null = null;
    
    if (this.type === EnemyType.SHOOTER) {
        const dist = this.position.distanceTo(this.target.position);
        if (dist < 250 && dist > 150) {
            // Hold position
            dir = new Vector2(0, 0);
        } else if (dist <= 150) {
            // Flee
            dir = this.position.sub(this.target.position).normalize();
        } else {
            // Chase
            dir = this.target.position.sub(this.position).normalize();
        }
        
        // Shoot
        this.timeSinceLastShot += dt;
        if (this.timeSinceLastShot >= this.fireRate) {
            this.timeSinceLastShot = 0;
            const shotDir = this.target.position.sub(this.position).normalize();
            projectile = new EnemyProjectile(this.position.copy(), shotDir.scale(100), this.damage); 
        }
        
    } else if (this.type === EnemyType.ASSASSIN) {
        const dist = this.position.distanceTo(this.target.position);
        
        // Assassin behavior: cloak when close, then teleport behind player
        if (dist < 150 && !this.hasTeleported && !this.isCloaked) {
            this.isCloaked = true;
            this.cloakTimer = 0;
        }
        
        if (this.isCloaked) {
            this.cloakTimer += dt;
            if (this.cloakTimer >= (this.cloakDuration || 2) && !this.hasTeleported) {
                // Teleport behind player
                const behindAngle = Math.atan2(this.target.position.y - this.position.y, this.target.position.x - this.position.x) + Math.PI;
                const teleportDist = this.teleportRange || 200;
                this.position = new Vector2(
                    this.target.position.x + Math.cos(behindAngle) * teleportDist * 0.5,
                    this.target.position.y + Math.sin(behindAngle) * teleportDist * 0.5
                );
                this.isCloaked = false;
                this.hasTeleported = true;
            }
            dir = new Vector2(0, 0); // Stand still while cloaked
        } else {
            dir = this.target.position.sub(this.position).normalize();
        }
        
    } else if (this.type === EnemyType.NECROMANCER) {
        const dist = this.position.distanceTo(this.target.position);
        
        // Stay at medium range
        if (dist < 200) {
            dir = this.position.sub(this.target.position).normalize();
        } else if (dist > 300) {
            dir = this.target.position.sub(this.position).normalize();
        } else {
            dir = new Vector2(0, 0);
            
            // Summon logic
            this.summonTimer += dt;
            if (this.summonTimer >= (this.summonInterval || 3)) {
                this.summonTimer = 0;
                // Summoning will be handled in main.ts
            }
        }
        
    } else {
        dir = this.target.position.sub(this.position).normalize();
    }
    
    this.position = this.position.add(dir.scale(this.speed * dt));
    
    // Clamp to boundaries (softer clamping for enemies - they can go slightly outside)
    const boundary = Boundary.getInstance();
    this.position = boundary.clampPosition(this.position, this.radius);
    
    // Face direction
    const faceDir = this.target.position.sub(this.position);
    if (faceDir.x < 0) this.sprite.setFlipped(true);
    else if (faceDir.x > 0) this.sprite.setFlipped(false);
    
    this.sprite.update(dt);
    
    return projectile;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    
    // Draw shadow beneath enemy
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.beginPath();
    ctx.ellipse(this.position.x, this.position.y + this.radius + 1, this.radius * 0.7, this.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Type-specific glow effects
    if (this.type === EnemyType.BOMBER) {
      // Red pulsing glow for bomber
      const pulseIntensity = 0.2 + Math.sin(Date.now() * 0.01) * 0.1;
      ctx.shadowColor = "#ff3232";
      ctx.shadowBlur = 15;
      
      const gradient = ctx.createRadialGradient(
        this.position.x, this.position.y, 0,
        this.position.x, this.position.y, this.radius * 1.5
      );
      gradient.addColorStop(0, `rgba(255, 50, 50, ${pulseIntensity})`);
      gradient.addColorStop(1, "rgba(255, 50, 50, 0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y, this.radius * 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === EnemyType.NECROMANCER) {
      // Purple mystical glow
      ctx.shadowColor = "#a64aff";
      ctx.shadowBlur = 20;
      
      const gradient = ctx.createRadialGradient(
        this.position.x, this.position.y, 0,
        this.position.x, this.position.y, this.radius * 2
      );
      gradient.addColorStop(0, "rgba(166, 74, 255, 0.3)");
      gradient.addColorStop(1, "rgba(166, 74, 255, 0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y, this.radius * 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === EnemyType.ASSASSIN && !this.isCloaked) {
      // Dark energy glow for visible assassin
      ctx.shadowColor = "#8b00ff";
      ctx.shadowBlur = 12;
    } else if (this.type === EnemyType.TANK) {
      // Slight armor glow
      ctx.shadowColor = "#888";
      ctx.shadowBlur = 8;
    } else if (this.type === EnemyType.FAST) {
      // Speed trails effect
      ctx.shadowColor = "#ffff00";
      ctx.shadowBlur = 10;
    }
    
    ctx.restore();
    ctx.save();
    
    // Assassin cloaking effect with shimmer
    if (this.type === EnemyType.ASSASSIN && this.isCloaked) {
        ctx.globalAlpha = 0.2 + Math.sin(Date.now() * 0.008) * 0.1;
        ctx.shadowColor = "#a64aff";
        ctx.shadowBlur = 15;
    }
    
    this.sprite.draw(ctx, this.position);
    ctx.restore();
  }
  
  takeDamage(amount: number) {
      this.hp -= amount;
      if (this.hp <= 0) {
          this.markedForDeletion = true;
      }
  }
  
  // Returns true if this enemy needs special death handling
  needsSpecialDeathHandling(): boolean {
      return this.type === EnemyType.BOMBER || this.type === EnemyType.NECROMANCER;
  }
  
  // Get summon request for necromancer
  getSummonRequest(): boolean {
      return this.type === EnemyType.NECROMANCER && this.summonTimer >= (this.summonInterval || 3);
  }
}
