import { Player } from "../entities/Player";
import { Vector2 } from "./Vector2";
import { ParticleSystem } from "./ParticleSystem";
import { ScreenShake } from "./ScreenShake";
import { AudioManager } from "./AudioManager";

export interface Ability {
  id: string;
  name: string;
  description: string;
  cooldown: number;
  currentCooldown: number;
  duration?: number;
  icon?: string;
  key: string; // Keyboard key
  execute: (player: Player) => void;
  update?: (dt: number, player: Player) => void;
  onEnd?: (player: Player) => void;
}

export class AbilitySystem {
  private abilities: Map<string, Ability> = new Map();
  private activeAbilities: Map<string, { ability: Ability; timeRemaining: number }> = new Map();
  private particleSystem = ParticleSystem.getInstance();
  private screenShake = ScreenShake.getInstance();
  private audioManager = AudioManager.getInstance();
  
  constructor() {
    this.initializeAbilities();
  }
  
  private initializeAbilities() {
    // Dash Ability
    const dash: Ability = {
      id: "dash",
      name: "Dash",
      description: "Schnelle Bewegung mit kurzer Unverwundbarkeit",
      cooldown: 3,
      currentCooldown: 0,
      duration: 0.5,
      key: "Space",
      execute: (player: Player) => {
        // Set dash state on player
        player.isDashing = true;
        player.dashDirection = player.lastMoveDirection.copy();
        player.invulnerable = true;
        
        // Effects
        this.particleSystem.emit("dash", player.position);
        this.audioManager.playSound("dash");
        
        // Boost speed
        player.speedMultiplier *= 3;
      },
      update: (dt: number, player: Player) => {
        // Create trail effect
        if (Math.random() < 0.8) {
          this.particleSystem.emit("dash", player.position);
        }
      },
      onEnd: (player: Player) => {
        player.isDashing = false;
        player.invulnerable = false;
        player.speedMultiplier /= 3;
      }
    };
    
    // Time Warp Ability
    const timeWarp: Ability = {
      id: "timewarp",
      name: "Zeitverzerrung",
      description: "Verlangsamt die Zeit für Feinde",
      cooldown: 20,
      currentCooldown: 0,
      duration: 3,
      key: "Q",
      execute: (player: Player) => {
        // Global time scale effect
        player.timeWarpActive = true;
        
        // Visual effect
        this.particleSystem.emitCustom(player.position, {
          count: 50,
          lifetime: 3,
          speed: 100,
          speedVariance: 50,
          colors: ["#0ff", "#08f", "#04f"],
          size: 5,
          sizeVariance: 2,
          gravity: 0,
          fadeOut: true,
          spread: Math.PI * 2
        });
        
        this.audioManager.playSound("shield"); // Use shield sound for now
      },
      onEnd: (player: Player) => {
        player.timeWarpActive = false;
      }
    };
    
    // Energy Shield Ability
    const energyShield: Ability = {
      id: "shield",
      name: "Energieschild",
      description: "Absorbiert Schaden",
      cooldown: 15,
      currentCooldown: 0,
      duration: 5,
      key: "E",
      execute: (player: Player) => {
        player.shieldActive = true;
        player.shieldHp = player.shieldStrength || 100;
        
        // Visual effect
        this.screenShake.smallShake();
        this.audioManager.playSound("shield");
      },
      update: (dt: number, player: Player) => {
        // Shield particles
        const angle = Date.now() * 0.001;
        const offset = new Vector2(
          Math.cos(angle) * 30,
          Math.sin(angle) * 30
        );
        this.particleSystem.emitCustom(player.position.add(offset), {
          count: 1,
          lifetime: 0.5,
          speed: 0,
          colors: ["#0ff", "#08f"],
          size: 3,
          gravity: 0,
          fadeOut: true,
          spread: 0
        });
      },
      onEnd: (player: Player) => {
        player.shieldActive = false;
        player.shieldHp = 0;
      }
    };
    
    // Orbital Strike (Ultimate)
    const orbitalStrike: Ability = {
      id: "orbital",
      name: "Orbitalschlag",
      description: "Bombardement aus dem Orbit",
      cooldown: 30,
      currentCooldown: 0,
      key: "R",
      execute: (player: Player) => {
        // Schedule multiple explosions
        const strikes = 10;
        for (let i = 0; i < strikes; i++) {
          setTimeout(() => {
            // Random position around player
            const angle = Math.random() * Math.PI * 2;
            const distance = 100 + Math.random() * 200;
            const strikePos = new Vector2(
              player.position.x + Math.cos(angle) * distance,
              player.position.y + Math.sin(angle) * distance
            );
            
            // Visual warning
            this.particleSystem.emitCustom(strikePos, {
              count: 20,
              lifetime: 0.5,
              speed: 0,
              colors: ["#f00", "#ff0"],
              size: 2,
              gravity: 0,
              fadeOut: true,
              spread: 0
            });
            
            // Actual strike after delay
            setTimeout(() => {
              this.particleSystem.emit("explosion", strikePos);
              this.screenShake.mediumShake();
              this.audioManager.playExplosion();
              
              // Store strike position for damage calculation in main.ts
              player.orbitalStrikes.push({
                position: strikePos,
                radius: 100,
                damage: 200
              });
            }, 500);
          }, i * 300);
        }
      }
    };
    
    // Berserker Mode
    const berserker: Ability = {
      id: "berserker",
      name: "Berserker-Modus",
      description: "Verdoppelt Schaden und Feuerrate",
      cooldown: 25,
      currentCooldown: 0,
      duration: 5,
      key: "F",
      execute: (player: Player) => {
        player.berserkerActive = true;
        player.damageMultiplier *= 2;
        player.fireRateMultiplier *= 0.5; // Faster fire rate
        player.speedMultiplier *= 1.3;
        
        // Red aura effect
        this.screenShake.smallShake();
        this.audioManager.playSound("level_up");
      },
      update: (dt: number, player: Player) => {
        // Red particles around player
        this.particleSystem.emitCustom(player.position, {
          count: 2,
          lifetime: 0.5,
          speed: 50,
          colors: ["#f00", "#800", "#400"],
          size: 4,
          gravity: -50,
          fadeOut: true,
          spread: Math.PI * 2
        });
      },
      onEnd: (player: Player) => {
        player.berserkerActive = false;
        player.damageMultiplier /= 2;
        player.fireRateMultiplier /= 0.5;
        player.speedMultiplier /= 1.3;
      }
    };
    
    // Add abilities to map
    this.abilities.set(dash.id, dash);
    this.abilities.set(timeWarp.id, timeWarp);
    this.abilities.set(energyShield.id, energyShield);
    this.abilities.set(orbitalStrike.id, orbitalStrike);
    this.abilities.set(berserker.id, berserker);
  }
  
  update(dt: number, player: Player) {
    // Update cooldowns
    for (const ability of this.abilities.values()) {
      if (ability.currentCooldown > 0) {
        ability.currentCooldown -= dt;
      }
    }
    
    // Update active abilities
    for (const [id, active] of this.activeAbilities) {
      const { ability, timeRemaining } = active;
      
      // Update ability
      if (ability.update) {
        ability.update(dt, player);
      }
      
      // Update time
      active.timeRemaining -= dt;
      
      // End ability if time is up
      if (active.timeRemaining <= 0) {
        if (ability.onEnd) {
          ability.onEnd(player);
        }
        this.activeAbilities.delete(id);
      }
    }
  }
  
  canUse(abilityId: string): boolean {
    const ability = this.abilities.get(abilityId);
    if (!ability) return false;
    
    return ability.currentCooldown <= 0 && !this.activeAbilities.has(abilityId);
  }
  
  use(abilityId: string, player: Player): boolean {
    if (!this.canUse(abilityId)) return false;
    
    const ability = this.abilities.get(abilityId)!;
    
    // Execute ability
    ability.execute(player);
    
    // Set cooldown
    ability.currentCooldown = ability.cooldown;
    
    // Track active abilities with duration
    if (ability.duration) {
      this.activeAbilities.set(abilityId, {
        ability,
        timeRemaining: ability.duration
      });
    }
    
    return true;
  }
  
  getAbilities(): Ability[] {
    return Array.from(this.abilities.values());
  }
  
  getAbilityByKey(key: string): Ability | undefined {
    for (const ability of this.abilities.values()) {
      if (ability.key === key) {
        return ability;
      }
    }
    return undefined;
  }
  
  getCooldownPercent(abilityId: string): number {
    const ability = this.abilities.get(abilityId);
    if (!ability) return 0;
    
    return Math.max(0, 1 - (ability.currentCooldown / ability.cooldown));
  }
  
  isActive(abilityId: string): boolean {
    return this.activeAbilities.has(abilityId);
  }
  
  getActiveTimeRemaining(abilityId: string): number {
    const active = this.activeAbilities.get(abilityId);
    return active ? active.timeRemaining : 0;
  }
}

// Extend Player type
declare module "../entities/Player" {
  interface Player {
    isDashing?: boolean;
    dashDirection?: Vector2;
    invulnerable?: boolean;
    lastMoveDirection: Vector2;
    timeWarpActive?: boolean;
    shieldActive?: boolean;
    shieldHp?: number;
    berserkerActive?: boolean;
    orbitalStrikes: { position: Vector2; radius: number; damage: number }[];
  }
}
