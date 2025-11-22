import { Enemy, EnemyType } from "./Enemy";
import { Vector2 } from "../core/Vector2";
import { Player } from "./Player";
import { EnemyProjectile } from "./EnemyProjectile";
import { Sprite } from "../core/Sprite";
import { Assets } from "../core/Assets";
import { ParticleSystem } from "../core/ParticleSystem";
import { ScreenShake } from "../core/ScreenShake";
import { AudioManager } from "../core/AudioManager";

export interface BossPhase {
  healthThreshold: number; // 0-1, where 1 is full health
  name: string;
  attackPatterns: string[];
}

export interface BossAttack {
  name: string;
  cooldown: number;
  execute: () => void;
}

export const BossType = {
  DEVOURER: "devourer",
  PHANTOM_QUEEN: "phantom_queen",
  MECHANICAL_GUARDIAN: "mechanical_guardian"
} as const;

export type BossType = typeof BossType[keyof typeof BossType];

export class Boss extends Enemy {
  bossType: BossType;
  phases: BossPhase[] = [];
  currentPhase: number = 0;
  attackCooldown: number = 0;
  currentAttackPattern: number = 0;
  
  // UI Elements
  showHealthBar: boolean = true;
  displayName: string;
  
  // Phase transition
  isTransitioning: boolean = false;
  transitionTime: number = 0;
  
  // Special attack properties
  attackTimer: number = 0;
  specialProjectiles: EnemyProjectile[] = [];
  
  // Boss specific
  shieldActive: boolean = false;
  teleportCooldown: number = 0;
  summonCooldown: number = 0;
  laserActive: boolean = false;
  laserAngle: number = 0;
  selfDestructTimer: number = -1;
  
  constructor(position: Vector2, bossType: BossType, target: Player, waveNumber: number) {
    // Bosses are tankier versions of enemies
    super(position, EnemyType.TANK, target, 1.0);
    
    this.bossType = bossType;
    
    // Override stats based on boss type and wave
    this.setupBoss(bossType, waveNumber);
    
    // Increase size
    this.radius *= 2;
    
    // Setup sprite with larger scale
    switch(bossType) {
      case BossType.DEVOURER:
        this.sprite = new Sprite(Assets.devourer(), 5);
        this.displayName = "Der Verschlinger";
        break;
      case BossType.PHANTOM_QUEEN:
        this.sprite = new Sprite(Assets.phantomQueen(), 4);
        this.displayName = "Phantomkönigin";
        break;
      case BossType.MECHANICAL_GUARDIAN:
        this.sprite = new Sprite(Assets.mechanicalGuardian(), 6);
        this.displayName = "Mechanischer Wächter";
        break;
    }
    
    this.sprite.addAnimation("idle", [{x:0, y:0, w:16, h:16, duration: 100}]);
    this.sprite.play("idle");
    
    // Boss announcement
    const particles = ParticleSystem.getInstance();
    const shake = ScreenShake.getInstance();
    const audio = AudioManager.getInstance();
    
    particles.emit("levelUp", this.position);
    shake.largeShake();
    audio.playSound('wave_complete'); // Use as boss spawn sound for now
  }
  
  private setupBoss(type: BossType, wave: number) {
    const baseHP = 500 + (wave * 100);
    const baseDamage = 20 + (wave * 5);
    
    switch(type) {
      case BossType.DEVOURER:
        this.maxHp = baseHP;
        this.hp = this.maxHp;
        this.damage = baseDamage;
        this.speed = 40;
        
        this.phases = [
          {
            healthThreshold: 1.0,
            name: "Phase 1: Hunger",
            attackPatterns: ["charge", "bite"]
          },
          {
            healthThreshold: 0.6,
            name: "Phase 2: Frenzy",
            attackPatterns: ["charge", "summon_minions", "bite"]
          },
          {
            healthThreshold: 0.3,
            name: "Phase 3: Desperation",
            attackPatterns: ["berserk_charge", "area_slam", "summon_minions"]
          }
        ];
        break;
        
      case BossType.PHANTOM_QUEEN:
        this.maxHp = baseHP * 0.8;
        this.hp = this.maxHp;
        this.damage = baseDamage * 0.8;
        this.speed = 60;
        
        this.phases = [
          {
            healthThreshold: 1.0,
            name: "Phase 1: Ethereal",
            attackPatterns: ["teleport", "projectile_burst"]
          },
          {
            healthThreshold: 0.5,
            name: "Phase 2: Illusions",
            attackPatterns: ["teleport", "summon_clones", "projectile_burst"]
          },
          {
            healthThreshold: 0.2,
            name: "Phase 3: Shadow Form",
            attackPatterns: ["rapid_teleport", "shadow_bolts", "invisibility"]
          }
        ];
        break;
        
      case BossType.MECHANICAL_GUARDIAN:
        this.maxHp = baseHP * 1.5;
        this.hp = this.maxHp;
        this.damage = baseDamage * 1.2;
        this.speed = 30;
        
        this.phases = [
          {
            healthThreshold: 1.0,
            name: "Phase 1: Defense Protocol",
            attackPatterns: ["laser_sweep", "missile_barrage"]
          },
          {
            healthThreshold: 0.7,
            name: "Phase 2: Offensive Mode",
            attackPatterns: ["laser_sweep", "homing_missiles", "shield"]
          },
          {
            healthThreshold: 0.3,
            name: "Phase 3: Self Destruct",
            attackPatterns: ["rapid_fire", "laser_spin", "self_destruct"]
          }
        ];
        break;
    }
    
    this.xpValue = 50 + (wave * 10);
  }
  
  update(dt: number): EnemyProjectile | null {
    const particles = ParticleSystem.getInstance();
    const shake = ScreenShake.getInstance();
    const audio = AudioManager.getInstance();
    
    // Check for phase transition
    const healthPercent = this.hp / this.maxHp;
    for (let i = this.phases.length - 1; i >= 0; i--) {
      if (healthPercent <= this.phases[i].healthThreshold && i > this.currentPhase) {
        this.transitionPhase(i);
        break;
      }
    }
    
    // Handle phase transition
    if (this.isTransitioning) {
      this.transitionTime += dt;
      if (this.transitionTime >= 2.0) {
        this.isTransitioning = false;
        this.transitionTime = 0;
      }
      
      // Visual effect during transition
      if (Math.floor(this.transitionTime * 10) % 2 === 0) {
        particles.emit("levelUp", this.position);
      }
      
      return null; // Don't attack during transition
    }
    
    // Self destruct countdown
    if (this.selfDestructTimer >= 0) {
      this.selfDestructTimer -= dt;
      
      if (this.selfDestructTimer <= 0) {
        // Explode!
        particles.emit("explosion", this.position);
        shake.largeShake();
        audio.playExplosion();
        
        // Deal massive damage in area
        const explosionRadius = 300;
        const explosionDamage = 100;
        
        if (this.position.distanceTo(this.target.position) <= explosionRadius) {
          this.target.takeDamage(explosionDamage);
        }
        
        this.hp = 0;
        this.markedForDeletion = true;
        return null;
      }
      
      // Warning effect
      if (Math.floor(this.selfDestructTimer * 4) % 2 === 0) {
        particles.emit("hit", this.position);
      }
    }
    
    // Update attack cooldown
    this.attackCooldown -= dt;
    
    // Execute attack pattern
    if (this.attackCooldown <= 0) {
      const currentPattern = this.phases[this.currentPhase].attackPatterns;
      const attackName = currentPattern[this.currentAttackPattern];
      
      this.executeAttack(attackName);
      
      this.currentAttackPattern = (this.currentAttackPattern + 1) % currentPattern.length;
      this.attackCooldown = 2.0; // Base cooldown between attacks
    }
    
    // Movement AI
    let moveDirection = new Vector2(0, 0);
    
    switch(this.bossType) {
      case BossType.DEVOURER:
        // Always chase player
        moveDirection = this.target.position.sub(this.position).normalize();
        break;
        
      case BossType.PHANTOM_QUEEN:
        // Keep distance
        const queenDist = this.position.distanceTo(this.target.position);
        if (queenDist < 200) {
          moveDirection = this.position.sub(this.target.position).normalize();
        } else if (queenDist > 300) {
          moveDirection = this.target.position.sub(this.position).normalize();
        }
        break;
        
      case BossType.MECHANICAL_GUARDIAN:
        // Slow movement, mostly stationary
        if (this.position.distanceTo(this.target.position) > 400) {
          moveDirection = this.target.position.sub(this.position).normalize();
        }
        break;
    }
    
    // Apply movement
    this.position = this.position.add(moveDirection.scale(this.speed * dt));
    
    // Update sprite
    if (moveDirection.x < 0) this.sprite.setFlipped(true);
    else if (moveDirection.x > 0) this.sprite.setFlipped(false);
    
    this.sprite.update(dt);
    
    return null; // Boss attacks are handled differently
  }
  
  private transitionPhase(newPhase: number) {
    this.currentPhase = newPhase;
    this.isTransitioning = true;
    this.transitionTime = 0;
    this.attackCooldown = 2.5;
    
    const particles = ParticleSystem.getInstance();
    const shake = ScreenShake.getInstance();
    const audio = AudioManager.getInstance();
    
    // Big effect for phase transition
    particles.emit("explosion", this.position);
    shake.largeShake();
    audio.playSound('wave_complete');
    
    console.log(`Boss entering ${this.phases[newPhase].name}`);
  }
  
  private executeAttack(attackName: string) {
    const particles = ParticleSystem.getInstance();
    const audio = AudioManager.getInstance();
    
    switch(attackName) {
      case "charge":
        this.speed *= 3;
        setTimeout(() => this.speed /= 3, 1000);
        break;
        
      case "berserk_charge":
        this.speed *= 5;
        this.damage *= 2;
        setTimeout(() => {
          this.speed /= 5;
          this.damage /= 2;
        }, 1500);
        break;
        
      case "bite":
        // Increased damage for next collision
        this.damage *= 2;
        setTimeout(() => this.damage /= 2, 500);
        break;
        
      case "area_slam":
        // Create shockwave
        particles.emit("explosion", this.position);
        ScreenShake.getInstance().largeShake();
        audio.playExplosion();
        
        // Damage in area
        if (this.position.distanceTo(this.target.position) <= 150) {
          this.target.takeDamage(30);
        }
        break;
        
      case "summon_minions":
        // Summon will be handled in main.ts
        this.summonCooldown = 0;
        break;
        
      case "teleport":
      case "rapid_teleport":
        const angle = Math.random() * Math.PI * 2;
        const dist = 150 + Math.random() * 100;
        this.position = new Vector2(
          this.target.position.x + Math.cos(angle) * dist,
          this.target.position.y + Math.sin(angle) * dist
        );
        particles.emit("dash", this.position);
        break;
        
      case "projectile_burst":
        // Fire projectiles in all directions
        const projectileCount = 8;
        for (let i = 0; i < projectileCount; i++) {
          const angle = (Math.PI * 2 / projectileCount) * i;
          const velocity = new Vector2(Math.cos(angle), Math.sin(angle)).scale(150);
          this.specialProjectiles.push(
            new EnemyProjectile(this.position.copy(), velocity, this.damage)
          );
        }
        break;
        
      case "shadow_bolts":
        // Homing projectiles
        for (let i = 0; i < 3; i++) {
          const angle = Math.atan2(
            this.target.position.y - this.position.y,
            this.target.position.x - this.position.x
          ) + (Math.random() - 0.5) * 0.5;
          
          const velocity = new Vector2(Math.cos(angle), Math.sin(angle)).scale(100);
          const projectile = new EnemyProjectile(this.position.copy(), velocity, this.damage);
          projectile.isHoming = true;
          this.specialProjectiles.push(projectile);
        }
        break;
        
      case "laser_sweep":
      case "laser_spin":
        this.laserActive = true;
        this.laserAngle = Math.atan2(
          this.target.position.y - this.position.y,
          this.target.position.x - this.position.x
        );
        setTimeout(() => this.laserActive = false, 2000);
        break;
        
      case "missile_barrage":
      case "homing_missiles":
      case "rapid_fire":
        // Fire multiple projectiles over time
        const fireCount = attackName === "rapid_fire" ? 20 : 5;
        const fireDelay = attackName === "rapid_fire" ? 100 : 300;
        
        for (let i = 0; i < fireCount; i++) {
          setTimeout(() => {
            const angle = Math.atan2(
              this.target.position.y - this.position.y,
              this.target.position.x - this.position.x
            ) + (Math.random() - 0.5) * 0.3;
            
            const velocity = new Vector2(Math.cos(angle), Math.sin(angle)).scale(200);
            const projectile = new EnemyProjectile(this.position.copy(), velocity, this.damage);
            
            if (attackName === "homing_missiles") {
              projectile.isHoming = true;
            }
            
            this.specialProjectiles.push(projectile);
            audio.playSound('enemy_hit');
          }, i * fireDelay);
        }
        break;
        
      case "shield":
        this.shieldActive = true;
        setTimeout(() => this.shieldActive = false, 5000);
        break;
        
      case "self_destruct":
        if (this.selfDestructTimer < 0) {
          this.selfDestructTimer = 5; // 5 second countdown
          audio.playSound('wave_complete'); // Warning sound
        }
        break;
        
      case "invisibility":
        // This will be handled in draw method
        break;
        
      case "summon_clones":
        // This will be handled in main.ts
        break;
    }
  }
  
  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    
    // Draw large shadow beneath boss
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.ellipse(this.position.x, this.position.y + this.radius + 3, this.radius, this.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Boss aura/glow effect
    const pulseIntensity = 0.3 + Math.sin(Date.now() * 0.003) * 0.15;
    let auraColor = "rgba(255, 100, 100, ";
    
    switch(this.bossType) {
      case BossType.DEVOURER:
        auraColor = "rgba(255, 50, 50, ";
        break;
      case BossType.PHANTOM_QUEEN:
        auraColor = "rgba(166, 74, 255, ";
        break;
      case BossType.MECHANICAL_GUARDIAN:
        auraColor = "rgba(74, 158, 255, ";
        break;
    }
    
    const gradient = ctx.createRadialGradient(
      this.position.x, this.position.y, 0,
      this.position.x, this.position.y, this.radius * 2.5
    );
    gradient.addColorStop(0, auraColor + (pulseIntensity) + ")");
    gradient.addColorStop(0.5, auraColor + (pulseIntensity * 0.5) + ")");
    gradient.addColorStop(1, auraColor + "0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius * 2.5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
    ctx.save();
    
    // Invisibility effect for Phantom Queen
    if (this.bossType === BossType.PHANTOM_QUEEN && 
        this.currentPhase === 2 && 
        !this.isTransitioning) {
      ctx.globalAlpha = 0.3;
      ctx.shadowColor = "#a64aff";
      ctx.shadowBlur = 25;
    }
    
    // Shield effect with enhanced glow
    if (this.shieldActive) {
      ctx.shadowColor = "#0ff";
      ctx.shadowBlur = 30;
      ctx.strokeStyle = "#0ff";
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.7 + Math.sin(Date.now() * 0.005) * 0.2;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y, this.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      
      // Inner ring
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y, this.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    ctx.restore();
    ctx.save();
    
    // Self destruct warning with pulsing glow
    if (this.selfDestructTimer >= 0) {
      const countdown = Math.ceil(this.selfDestructTimer);
      ctx.shadowColor = "#ff0000";
      ctx.shadowBlur = 20;
      ctx.fillStyle = countdown <= 3 ? "#ff0000" : "#ff6b6b";
      ctx.font = "bold 32px Arial";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 4;
      ctx.strokeText(countdown.toString(), this.position.x, this.position.y - 40);
      ctx.fillText(countdown.toString(), this.position.x, this.position.y - 40);
    }
    
    ctx.restore();
    ctx.save();
    
    // Boss glow based on type
    if (this.bossType === BossType.DEVOURER) {
      ctx.shadowColor = "#ff3232";
      ctx.shadowBlur = 20;
    } else if (this.bossType === BossType.PHANTOM_QUEEN) {
      ctx.shadowColor = "#a64aff";
      ctx.shadowBlur = 25;
    } else if (this.bossType === BossType.MECHANICAL_GUARDIAN) {
      ctx.shadowColor = "#4a9eff";
      ctx.shadowBlur = 18;
    }
    
    // Draw sprite
    this.sprite.draw(ctx, this.position);
    
    ctx.restore();
    ctx.save();
    
    // Draw enhanced health bar with gradient and segments
    if (this.showHealthBar) {
      const barWidth = 120;
      const barHeight = 10;
      const barY = this.position.y - this.radius - 25;
      
      // Shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fillRect(this.position.x - barWidth/2 - 2, barY - 2, barWidth + 4, barHeight + 4);
      
      // Background
      ctx.fillStyle = "#1a1a1a";
      ctx.fillRect(this.position.x - barWidth/2, barY, barWidth, barHeight);
      
      // Health with gradient
      const healthPercent = this.hp / this.maxHp;
      const hpGradient = ctx.createLinearGradient(
        this.position.x - barWidth/2, barY,
        this.position.x + barWidth/2, barY
      );
      
      if (healthPercent > 0.6) {
        hpGradient.addColorStop(0, "#ff3232");
        hpGradient.addColorStop(1, "#ff6b6b");
      } else if (healthPercent > 0.3) {
        hpGradient.addColorStop(0, "#ff6b6b");
        hpGradient.addColorStop(1, "#ffaa00");
      } else {
        hpGradient.addColorStop(0, "#ff0000");
        hpGradient.addColorStop(1, "#aa0000");
        
        // Pulsing glow for low health
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 15;
      }
      
      ctx.fillStyle = hpGradient;
      ctx.fillRect(this.position.x - barWidth/2, barY, barWidth * healthPercent, barHeight);
      
      // Segments
      ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
      ctx.lineWidth = 2;
      ctx.strokeRect(this.position.x - barWidth/2, barY, barWidth, barHeight);
      
      // Name
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px Arial";
      ctx.textAlign = "center";
      ctx.fillText(this.displayName, this.position.x, barY - 5);
    }
    
    // Draw laser if active
    if (this.laserActive) {
      ctx.strokeStyle = "#f00";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(this.position.x, this.position.y);
      const laserLength = 500;
      ctx.lineTo(
        this.position.x + Math.cos(this.laserAngle) * laserLength,
        this.position.y + Math.sin(this.laserAngle) * laserLength
      );
      ctx.stroke();
      
      // Rotate laser for spin attack
      if (this.phases[this.currentPhase].attackPatterns.includes("laser_spin")) {
        this.laserAngle += 0.02;
      }
    }
    
    ctx.restore();
  }
  
  takeDamage(amount: number) {
    if (this.shieldActive) {
      amount *= 0.2; // 80% damage reduction with shield
    }
    
    super.takeDamage(amount);
    
    // Boss doesn't die immediately at 0 HP if self-destructing
    if (this.hp <= 0 && this.selfDestructTimer < 0) {
      this.markedForDeletion = true;
    }
  }
  
  // Get all special projectiles
  getSpecialProjectiles(): EnemyProjectile[] {
    const projectiles = [...this.specialProjectiles];
    this.specialProjectiles = [];
    return projectiles;
  }
  
  // Check if boss should summon
  shouldSummon(): boolean {
    return this.summonCooldown <= 0 && 
           this.phases[this.currentPhase].attackPatterns.includes("summon_minions");
  }
}

// Extend EnemyProjectile to support homing
declare module "./EnemyProjectile" {
  interface EnemyProjectile {
    isHoming?: boolean;
    target?: Player;
  }
}
