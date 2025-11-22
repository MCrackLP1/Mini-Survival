import { Player } from "../entities/Player";
import { Projectile } from "../entities/Projectile";
import { Enemy } from "../entities/Enemy";
import { Vector2 } from "./Vector2";
import { AudioManager } from "./AudioManager";

export const WeaponType = {
  PISTOL: "pistol",
  SHOTGUN: "shotgun",
  MACHINEGUN: "machinegun",
  LASER: "laser",
  ROCKETLAUNCHER: "rocketlauncher"
} as const;

export type WeaponType = typeof WeaponType[keyof typeof WeaponType];

export interface WeaponStats {
  damage: number;
  fireRate: number; // Seconds between shots
  projectileSpeed: number;
  projectileCount?: number; // For shotgun
  spread?: number; // Degrees
  range?: number; // For limited range weapons
  ammoCapacity?: number; // For weapons with magazines
  reloadTime?: number;
  explosionRadius?: number; // For rocket launcher
  piercing?: number; // How many enemies can be pierced
}

export interface Weapon {
  type: WeaponType;
  name: string;
  description: string;
  stats: WeaponStats;
  currentAmmo?: number;
  reloadTimer?: number;
  specialProperties?: {
    continuous?: boolean; // For laser
    explosive?: boolean; // For rockets
    homing?: boolean;
  };
}

export class WeaponSystem {
  private weapons: Map<WeaponType, Weapon> = new Map();
  private currentWeapon: Weapon;
  private audioManager = AudioManager.getInstance();
  private timeSinceLastShot: number = 0;
  private laserActive: boolean = false;
  private laserTarget: Enemy | null = null;
  
  constructor() {
    this.initializeWeapons();
    this.currentWeapon = this.weapons.get(WeaponType.PISTOL)!;
  }
  
  private initializeWeapons() {
    // Pistol
    this.weapons.set(WeaponType.PISTOL, {
      type: WeaponType.PISTOL,
      name: "Pistole",
      description: "Standard-Waffe, ausgeglichen",
      stats: {
        damage: 10,
        fireRate: 0.5,
        projectileSpeed: 400,
        piercing: 0
      }
    });
    
    // Shotgun
    this.weapons.set(WeaponType.SHOTGUN, {
      type: WeaponType.SHOTGUN,
      name: "Schrotflinte",
      description: "Kurze Reichweite, hoher Schaden",
      stats: {
        damage: 5, // Per pellet
        fireRate: 1.2,
        projectileSpeed: 350,
        projectileCount: 7,
        spread: 30,
        range: 200,
        piercing: 0
      }
    });
    
    // Machine Gun
    this.weapons.set(WeaponType.MACHINEGUN, {
      type: WeaponType.MACHINEGUN,
      name: "Maschinengewehr",
      description: "Hohe Feuerrate, geringer Schaden",
      stats: {
        damage: 5,
        fireRate: 0.1,
        projectileSpeed: 500,
        spread: 10,
        ammoCapacity: 30,
        reloadTime: 2,
        piercing: 0
      },
      currentAmmo: 30,
      reloadTimer: 0
    });
    
    // Laser
    this.weapons.set(WeaponType.LASER, {
      type: WeaponType.LASER,
      name: "Laser",
      description: "Kontinuierlicher Energiestrahl",
      stats: {
        damage: 30, // DPS
        fireRate: 0, // Continuous
        projectileSpeed: 0, // Instant
        range: 350,
        piercing: 999 // Hits all enemies in line
      },
      specialProperties: {
        continuous: true
      }
    });
    
    // Rocket Launcher
    this.weapons.set(WeaponType.ROCKETLAUNCHER, {
      type: WeaponType.ROCKETLAUNCHER,
      name: "Raketenwerfer",
      description: "Explosive Geschosse mit Flächenschaden",
      stats: {
        damage: 100,
        fireRate: 3,
        projectileSpeed: 200,
        explosionRadius: 100,
        piercing: 0
      },
      specialProperties: {
        explosive: true,
        homing: true
      }
    });
  }
  
  update(dt: number, player: Player, enemies: Enemy[]): Projectile[] {
    this.timeSinceLastShot += dt;
    
    // Handle reload for magazine-based weapons
    if (this.currentWeapon.stats.ammoCapacity && this.currentWeapon.currentAmmo !== undefined) {
      if (this.currentWeapon.currentAmmo <= 0 && this.currentWeapon.reloadTimer !== undefined) {
        this.currentWeapon.reloadTimer -= dt;
        if (this.currentWeapon.reloadTimer <= 0) {
          this.currentWeapon.currentAmmo = this.currentWeapon.stats.ammoCapacity;
          this.audioManager.playSound("upgrade_select"); // Reload sound
        }
        return []; // Can't shoot while reloading
      }
    }
    
    // Special handling for laser
    if (this.currentWeapon.type === WeaponType.LASER) {
      const nearestEnemy = this.findNearestEnemy(player, enemies);
      if (nearestEnemy && nearestEnemy.position.distanceTo(player.position) <= this.currentWeapon.stats.range!) {
        this.laserActive = true;
        this.laserTarget = nearestEnemy;
        
        // Apply laser damage
        nearestEnemy.takeDamage(this.currentWeapon.stats.damage * dt * player.damageMultiplier);
        
        // Hit all enemies in laser path
        const laserDir = nearestEnemy.position.sub(player.position).normalize();
        for (const enemy of enemies) {
          if (enemy === nearestEnemy) continue;
          
          // Check if enemy is in laser path (simplified)
          const toEnemy = enemy.position.sub(player.position);
          const projection = toEnemy.dot(laserDir);
          if (projection > 0 && projection < this.currentWeapon.stats.range!) {
            const distance = toEnemy.sub(laserDir.scale(projection)).magnitude();
            if (distance < enemy.radius) {
              enemy.takeDamage(this.currentWeapon.stats.damage * dt * player.damageMultiplier * 0.5); // Half damage for pierced enemies
            }
          }
        }
      } else {
        this.laserActive = false;
        this.laserTarget = null;
      }
      
      return []; // Laser doesn't create projectiles
    }
    
    // Normal projectile weapons
    const fireRate = this.currentWeapon.stats.fireRate * player.fireRateMultiplier;
    
    if (this.timeSinceLastShot >= fireRate) {
      const target = this.findNearestEnemy(player, enemies);
      if (!target) return [];
      
      this.timeSinceLastShot = 0;
      
      // Consume ammo if applicable
      if (this.currentWeapon.stats.ammoCapacity && this.currentWeapon.currentAmmo !== undefined) {
        this.currentWeapon.currentAmmo--;
        if (this.currentWeapon.currentAmmo <= 0) {
          this.currentWeapon.reloadTimer = this.currentWeapon.stats.reloadTime;
        }
      }
      
      // Play weapon sound
      switch (this.currentWeapon.type) {
        case WeaponType.SHOTGUN:
          this.audioManager.playSound("shotgun_blast");
          break;
        case WeaponType.MACHINEGUN:
          this.audioManager.playHit(); // Use hit sound for rapid fire
          break;
        case WeaponType.ROCKETLAUNCHER:
          this.audioManager.playSound("enemy_hit");
          break;
        default:
          this.audioManager.playSound("pistol_shot");
      }
      
      // Create projectiles based on weapon type
      const projectiles: Projectile[] = [];
      const baseDir = target.position.sub(player.position).normalize();
      
      const projectileCount = this.currentWeapon.stats.projectileCount || player.projectileCount;
      const spread = this.currentWeapon.stats.spread || 15;
      const spreadRad = spread * (Math.PI / 180);
      
      for (let i = 0; i < projectileCount; i++) {
        let angle: number;
        
        if (projectileCount === 1) {
          angle = Math.atan2(baseDir.y, baseDir.x);
        } else {
          // Fan pattern
          const startAngle = -((projectileCount - 1) * spreadRad) / 2;
          angle = Math.atan2(baseDir.y, baseDir.x) + startAngle + (i * spreadRad);
          
          // Add some randomness for machine gun
          if (this.currentWeapon.type === WeaponType.MACHINEGUN) {
            angle += (Math.random() - 0.5) * 0.2;
          }
        }
        
        const dir = new Vector2(Math.cos(angle), Math.sin(angle));
        const velocity = dir.scale(this.currentWeapon.stats.projectileSpeed * player.projectileSpeedMultiplier);
        
        const projectile = new Projectile(
          player.position.copy(),
          velocity,
          this.currentWeapon.stats.damage * player.damageMultiplier
        );
        
        // Apply weapon-specific properties
        projectile.pierce = this.currentWeapon.stats.piercing || player.pierce;
        
        if (this.currentWeapon.stats.range) {
          projectile.maxDistance = this.currentWeapon.stats.range;
        }
        
        if (this.currentWeapon.specialProperties?.explosive) {
          projectile.explosive = true;
          projectile.explosionRadius = this.currentWeapon.stats.explosionRadius;
        }
        
        if (this.currentWeapon.specialProperties?.homing) {
          projectile.isHoming = true;
          projectile.target = target;
        }
        
        // Apply explosive rounds synergy
        if (player.projectilesExplosive && !projectile.explosive) {
          projectile.explosive = true;
          projectile.explosionRadius = projectile.explosionRadius || 50;
        }
        
        projectiles.push(projectile);
      }
      
      return projectiles;
    }
    
    return [];
  }
  
  private findNearestEnemy(player: Player, enemies: Enemy[]): Enemy | null {
    let nearest: Enemy | null = null;
    let minDist = Infinity;
    
    for (const enemy of enemies) {
      const dist = player.position.distanceTo(enemy.position);
      if (dist < minDist) {
        minDist = dist;
        nearest = enemy;
      }
    }
    
    return nearest;
  }
  
  switchWeapon(type: WeaponType): boolean {
    const weapon = this.weapons.get(type);
    if (!weapon) return false;
    
    this.currentWeapon = weapon;
    this.timeSinceLastShot = 0;
    this.laserActive = false;
    this.audioManager.playSound("upgrade_select"); // Weapon switch sound
    
    return true;
  }
  
  getCurrentWeapon(): Weapon {
    return this.currentWeapon;
  }
  
  getWeaponList(): Weapon[] {
    return Array.from(this.weapons.values());
  }
  
  isLaserActive(): boolean {
    return this.laserActive;
  }
  
  getLaserTarget(): Enemy | null {
    return this.laserTarget;
  }
  
  drawLaser(ctx: CanvasRenderingContext2D, player: Player) {
    if (!this.laserActive || !this.laserTarget) return;
    
    ctx.save();
    ctx.strokeStyle = "#f00";
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.8;
    
    // Add glow effect
    ctx.shadowColor = "#f00";
    ctx.shadowBlur = 10;
    
    ctx.beginPath();
    ctx.moveTo(player.position.x, player.position.y);
    ctx.lineTo(this.laserTarget.position.x, this.laserTarget.position.y);
    ctx.stroke();
    
    // Add pulse effect
    const pulseWidth = 3 + Math.sin(Date.now() * 0.01) * 2;
    ctx.lineWidth = pulseWidth;
    ctx.strokeStyle = "#ff0";
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    
    ctx.restore();
  }
}

// Extend Projectile type
declare module "../entities/Projectile" {
  interface Projectile {
    maxDistance?: number;
    distanceTraveled?: number;
    explosive?: boolean;
    explosionRadius?: number;
    isHoming?: boolean;
    target?: Enemy;
  }
}
