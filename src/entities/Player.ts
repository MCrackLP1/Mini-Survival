import { Entity } from "./Entity";
import { Vector2 } from "../core/Vector2";
import { Input } from "../core/Input";
import { Enemy } from "./Enemy";
import { Projectile } from "./Projectile";
import { Sprite } from "../core/Sprite";
import { Assets } from "../core/Assets";
import { GameConfig, MathHelpers } from "../core/GameConfig";
import { Progression } from "../state/Progression";
import { WeaponSystem } from "../core/WeaponSystem";
import { Boundary } from "../core/Boundary";

export class Player extends Entity {
  private input: Input;
  private sprite: Sprite;
  weaponSystem: WeaponSystem;
  
  // Base stats (from Config + Meta Progression)
  private _baseHp: number;
  private _baseSpeed: number;
  private _baseDamage: number;
  
  // Multipliers (In-run upgrades)
  public damageMultiplier: number = 1;
  public speedMultiplier: number = 1;
  public fireRateMultiplier: number = 1;
  public projectileSpeedMultiplier: number = 1;
  
  // Dynamic Stats
  hp: number;
  xp: number = 0;
  level: number = 1;
  nextLevelXp: number;
  
  
  // New Stats
  projectileCount: number = 1;
  pierce: number = 0;
  lifestealChance: number = 0;
  
  // Ability System Properties
  isDashing: boolean = false;
  dashDirection: Vector2 = new Vector2(0, 0);
  invulnerable: boolean = false;
  lastMoveDirection: Vector2 = new Vector2(0, -1);
  timeWarpActive: boolean = false;
  shieldActive: boolean = false;
  shieldHp: number = 0;
  berserkerActive: boolean = false;
  orbitalStrikes: { position: Vector2; radius: number; damage: number }[] = [];
  
  // Synergy Properties
  projectilesExplosive: boolean = false;
  hasBloodFrenzy: boolean = false;
  bloodFrenzyStacks: number = 0;
  shieldStrength: number = GameConfig.ABILITIES.DEFAULT_SHIELD_STRENGTH;
  dashCooldownReduction: number = 0;

  constructor(position: Vector2, input: Input, progression: Progression) {
    super(position, 15);
    this.input = input;
    this.weaponSystem = new WeaponSystem();
    
    // Initialize Base Stats from Progression
    this._baseHp = progression.getStartHp();
    this._baseDamage = progression.getStartDamage();
    this._baseSpeed = progression.getMovementSpeed();
    
    this.hp = this.maxHp;
    this.nextLevelXp = MathHelpers.getXpForLevel(1); // Level 1 requirement

    this.sprite = new Sprite(Assets.player(), 2); // Scale 2x
    this.sprite.addAnimation("idle", [{x:0, y:0, w:16, h:16, duration: 1000}]);
    this.sprite.addAnimation("run", [
        {x:0, y:0, w:16, h:16, duration: 150},
        {x:16, y:0, w:16, h:16, duration: 150}
    ]);
    this.sprite.play("idle");
  }

  // Computed Properties
  get maxHp(): number {
      // HP upgrades in run could be handled here too if we had a multiplier, 
      // but usually HP upgrades are flat or heal. 
      // For now, maxHp is baseHp. If we add "Health Boost" as +20 MaxHP, we might need to track that separately.
      // Let's assume _baseHp updates if we get permanent upgrades? No, this is in-run.
      // Let's add a flat bonus tracker if needed.
      return this._baseHp; 
  }
  set maxHp(val: number) {
      this._baseHp = val; // Allow direct modification for simplicity in UpgradeSystem for now
  }

  get speed(): number {
      return this._baseSpeed * this.speedMultiplier;
  }

  get damage(): number {
      return this._baseDamage * this.damageMultiplier;
  }
  
  get fireRate(): number {
      return GameConfig.PLAYER.BASE_FIRE_RATE * this.fireRateMultiplier;
  }

  get projectileSpeed(): number {
      return GameConfig.PLAYER.BASE_PROJECTILE_SPEED * this.projectileSpeedMultiplier;
  }

  update(dt: number, enemies: Enemy[]): Projectile[] {
    const axis = this.input.getAxis();
    let move = new Vector2(axis.x, axis.y).normalize();
    
    // Store last movement direction
    if (move.magnitude() > 0) {
      this.lastMoveDirection = move.copy();
    }
    
    // Apply dash movement if active
    if (this.isDashing && this.dashDirection) {
      move = this.dashDirection.copy();
    }
    
    move = move.scale(this.speed * dt);
    this.position = this.position.add(move);
    
    // Clamp position to boundaries
    const boundary = Boundary.getInstance();
    this.position = boundary.clampPosition(this.position, this.radius);
    
    // Animation
    if (move.magnitude() > 0) {
        this.sprite.play("run");
        // Flip if moving left
        if (axis.x < 0) this.sprite.setFlipped(true);
        else if (axis.x > 0) this.sprite.setFlipped(false);
    } else {
        this.sprite.play("idle");
    }
    this.sprite.update(dt);

    // Use weapon system for shooting
    return this.weaponSystem.update(dt, this, enemies);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    
    // Draw shadow beneath player
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.beginPath();
    ctx.ellipse(this.position.x, this.position.y + this.radius + 2, this.radius * 0.8, this.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw glow effect
    if (!this.isDashing) {
      const gradient = ctx.createRadialGradient(
        this.position.x, this.position.y, 0,
        this.position.x, this.position.y, this.radius * 2
      );
      
      if (this.berserkerActive) {
        gradient.addColorStop(0, "rgba(255, 50, 50, 0.3)");
        gradient.addColorStop(1, "rgba(255, 50, 50, 0)");
      } else {
        gradient.addColorStop(0, "rgba(74, 158, 255, 0.2)");
        gradient.addColorStop(1, "rgba(74, 158, 255, 0)");
      }
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y, this.radius * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
    
    // Draw shield effect with glow
    if (this.shieldActive) {
      ctx.save();
      
      // Outer glow
      ctx.shadowColor = "#0ff";
      ctx.shadowBlur = 20;
      ctx.strokeStyle = "#0ff";
      ctx.globalAlpha = 0.5 + Math.sin(Date.now() * 0.005) * 0.2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y, this.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      
      // Inner glow
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.restore();
    }
    
    // Draw sprite with effects
    ctx.save();
    
    // Berserker effect (red tint with glow)
    if (this.berserkerActive) {
      ctx.shadowColor = "#ff3232";
      ctx.shadowBlur = 15;
      ctx.filter = "hue-rotate(-50deg) saturate(2) brightness(1.2)";
    }
    
    // Dash effect (afterimage with trail)
    if (this.isDashing) {
      ctx.shadowColor = "#4a9eff";
      ctx.shadowBlur = 25;
      ctx.globalAlpha = 0.8;
    }
    
    this.sprite.draw(ctx, this.position);
    ctx.restore();
    
    // Draw enhanced HP bar with gradient and glow
    const barWidth = 36;
    const barHeight = 5;
    const barY = this.position.y - 26;
    const hpPercent = Math.max(0, this.hp / this.maxHp);
    
    ctx.save();
    
    // Background with shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(this.position.x - barWidth/2 - 1, barY - 1, barWidth + 2, barHeight + 2);
    
    // HP gradient (green -> yellow -> red)
    const hpGradient = ctx.createLinearGradient(
      this.position.x - barWidth/2, barY,
      this.position.x + barWidth/2, barY
    );
    
    if (hpPercent > 0.6) {
      hpGradient.addColorStop(0, "#51cf66");
      hpGradient.addColorStop(1, "#40bf55");
    } else if (hpPercent > 0.3) {
      hpGradient.addColorStop(0, "#ffd93d");
      hpGradient.addColorStop(1, "#ffaa00");
    } else {
      hpGradient.addColorStop(0, "#ff6b6b");
      hpGradient.addColorStop(1, "#ff3232");
    }
    
    ctx.fillStyle = hpGradient;
    
    // Add glow to health bar
    if (hpPercent < 0.3) {
      ctx.shadowColor = "#ff3232";
      ctx.shadowBlur = 8;
    }
    
    ctx.fillRect(this.position.x - barWidth/2, barY, barWidth * hpPercent, barHeight);
    
    // Border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(this.position.x - barWidth/2, barY, barWidth, barHeight);
    
    ctx.restore();
    
    // Draw shield bar if active with glow
    if (this.shieldActive && this.shieldHp > 0) {
      const shieldPercent = this.shieldHp / 100;
      ctx.save();
      
      ctx.shadowColor = "#0ff";
      ctx.shadowBlur = 10;
      
      const shieldGradient = ctx.createLinearGradient(
        this.position.x - barWidth/2, barY - 6,
        this.position.x + barWidth/2, barY - 6
      );
      shieldGradient.addColorStop(0, "#0ff");
      shieldGradient.addColorStop(1, "#00aaff");
      
      ctx.fillStyle = shieldGradient;
      ctx.fillRect(this.position.x - barWidth/2, barY - 6, barWidth * shieldPercent, 4);
      
      ctx.strokeStyle = "rgba(0, 255, 255, 0.5)";
      ctx.lineWidth = 1;
      ctx.strokeRect(this.position.x - barWidth/2, barY - 6, barWidth, 4);
      
      ctx.restore();
    }
  }
  
  takeDamage(amount: number) {
    // Check invulnerability
    if (this.invulnerable) return;
    
    // Apply shield first
    if (this.shieldActive && this.shieldHp > 0) {
      const shieldDamage = Math.min(amount, this.shieldHp);
      this.shieldHp -= shieldDamage;
      amount -= shieldDamage;
      
      if (this.shieldHp <= 0) {
        this.shieldActive = false;
      }
    }
    
    // Apply remaining damage
    if (amount > 0) {
      this.hp -= amount;
      if (this.hp < 0) this.hp = 0;
    }
  }
  
  heal(amount: number) {
      this.hp = Math.min(this.hp + amount, this.maxHp);
  }
  
  gainXp(amount: number): boolean {
      this.xp += amount;
      if (this.xp >= this.nextLevelXp) {
          this.xp -= this.nextLevelXp;
          this.level++;
          this.nextLevelXp = MathHelpers.getXpForLevel(this.level);
          return true;
      }
      return false;
  }
}
