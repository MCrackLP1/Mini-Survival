import { Entity } from './Entity';
import { Vector2 } from '../core/Vector2';

export interface CharacterStats {
  health: number;
  damage: number;
  fireRate: number;
  moveSpeed: number;
  critChance: number;
  critDamage: number;
}

export interface CharacterAbility {
  name: string;
  description: string;
  cooldown: number;
  duration?: number;
  execute: (character: Character) => void;
}

export abstract class Character extends Entity {
  public baseStats: CharacterStats;
  public statMultipliers: Partial<CharacterStats>;
  public specialAbility: CharacterAbility;
  public abilityTimer: number = 0;
  public abilityActive: boolean = false;
  
  constructor(
    position: Vector2,
    public name: string,
    public description: string,
    stats: CharacterStats,
    multipliers: Partial<CharacterStats> = {}
  ) {
    super(position);
    this.baseStats = { ...stats };
    this.statMultipliers = multipliers;
    this.health = this.getMaxHealth();
    this.maxHealth = this.getMaxHealth();
  }
  
  getMaxHealth(): number {
    return this.baseStats.health * (this.statMultipliers.health || 1);
  }
  
  getDamage(): number {
    return this.baseStats.damage * (this.statMultipliers.damage || 1);
  }
  
  getFireRate(): number {
    return this.baseStats.fireRate * (this.statMultipliers.fireRate || 1);
  }
  
  getMoveSpeed(): number {
    return this.baseStats.moveSpeed * (this.statMultipliers.moveSpeed || 1);
  }
  
  getCritChance(): number {
    return this.baseStats.critChance * (this.statMultipliers.critChance || 1);
  }
  
  getCritDamage(): number {
    return this.baseStats.critDamage * (this.statMultipliers.critDamage || 1);
  }
  
  useAbility(): void {
    if (this.abilityTimer <= 0 && !this.abilityActive) {
      this.specialAbility.execute(this);
      this.abilityTimer = this.specialAbility.cooldown;
    }
  }
  
  update(dt: number): void {
    super.update(dt);
    
    if (this.abilityTimer > 0) {
      this.abilityTimer -= dt;
    }
    
    if (this.abilityActive && this.specialAbility.duration) {
      this.specialAbility.duration -= dt;
      if (this.specialAbility.duration <= 0) {
        this.abilityActive = false;
      }
    }
  }
}

// Soldatin Sarah - Balanced
export class SoldierSarah extends Character {
  constructor(position: Vector2) {
    super(
      position,
      'Soldatin Sarah',
      'Ausgeglichene Kämpferin mit taktischem Fokus',
      {
        health: 100,
        damage: 1,
        fireRate: 0.5,
        moveSpeed: 200,
        critChance: 0.1,
        critDamage: 2
      }
    );
    
    this.specialAbility = {
      name: 'Taktischer Fokus',
      description: '+50% Genauigkeit und +25% Kritische Trefferchance für 3s',
      cooldown: 10,
      duration: 3,
      execute: (character: Character) => {
        character.abilityActive = true;
        // Erhöhe temporär Crit-Chance
        const originalCrit = character.statMultipliers.critChance || 1;
        character.statMultipliers.critChance = (originalCrit) * 1.25;
        
        // Nach 3 Sekunden zurücksetzen
        setTimeout(() => {
          character.statMultipliers.critChance = originalCrit;
          character.abilityActive = false;
        }, 3000);
      }
    };
  }
}

// Techniker Tom - High Fire Rate, Slow Movement
export class EngineerTom extends Character {
  public drones: Drone[] = [];
  
  constructor(position: Vector2) {
    super(
      position,
      'Techniker Tom',
      'Technik-Experte mit Drohnen-Unterstützung',
      {
        health: 90,
        damage: 0.8,
        fireRate: 0.4, // 20% schneller
        moveSpeed: 180, // 10% langsamer
        critChance: 0.05,
        critDamage: 1.5
      },
      {
        fireRate: 0.8, // 20% Bonus
        moveSpeed: 0.9 // 10% Malus
      }
    );
    
    this.specialAbility = {
      name: 'Drohnen-Unterstützung',
      description: 'Beschwört 2 Kampfdrohnen für 10s',
      cooldown: 20,
      duration: 10,
      execute: (character: EngineerTom) => {
        character.abilityActive = true;
        // Erstelle 2 Drohnen
        for (let i = 0; i < 2; i++) {
          const angle = (Math.PI * 2 / 2) * i;
          const drone = new Drone(character, angle);
          character.drones.push(drone);
        }
        
        // Nach 10 Sekunden entfernen
        setTimeout(() => {
          character.drones = [];
          character.abilityActive = false;
        }, 10000);
      }
    };
  }
  
  update(dt: number): void {
    super.update(dt);
    this.drones.forEach(drone => drone.update(dt));
  }
}

// Ninja Nora - Fast, Low HP
export class NinjaNora extends Character {
  public dashCharges: number = 3;
  private dashRechargeTimer: number = 0;
  
  constructor(position: Vector2) {
    super(
      position,
      'Ninja Nora',
      'Schnelle Assassine mit mehrfachen Dashes',
      {
        health: 70, // 30% weniger
        damage: 1,
        fireRate: 0.4,
        moveSpeed: 260, // 30% schneller
        critChance: 0.2, // Höhere Crit-Chance
        critDamage: 2.5
      },
      {
        health: 0.7,
        moveSpeed: 1.3
      }
    );
    
    this.specialAbility = {
      name: 'Schatten-Dash',
      description: '3 schnelle Dashes mit kurzer Unverwundbarkeit',
      cooldown: 15,
      execute: (character: NinjaNora) => {
        character.dashCharges = 3;
        character.abilityActive = true;
      }
    };
  }
  
  update(dt: number): void {
    super.update(dt);
    
    // Lade Dash-Charges wieder auf
    if (this.dashCharges < 3 && !this.abilityActive) {
      this.dashRechargeTimer += dt;
      if (this.dashRechargeTimer >= 5) {
        this.dashCharges++;
        this.dashRechargeTimer = 0;
      }
    }
  }
  
  performDash(): boolean {
    if (this.dashCharges > 0 && this.abilityActive) {
      this.dashCharges--;
      if (this.dashCharges === 0) {
        this.abilityActive = false;
      }
      return true;
    }
    return false;
  }
}

// Berserker Bob - Melee Focus
export class BerserkerBob extends Character {
  private isRaging: boolean = false;
  
  constructor(position: Vector2) {
    super(
      position,
      'Berserker Bob',
      'Nahkampf-Spezialist mit Blutrausch',
      {
        health: 120,
        damage: 1.5, // 50% mehr Nahkampfschaden
        fireRate: 0.6,
        moveSpeed: 180,
        critChance: 0.15,
        critDamage: 3 // Höherer Crit-Multiplikator
      },
      {
        damage: 0.7 // 30% weniger Fernkampfschaden (wird überschrieben bei Nahkampf)
      }
    );
    
    this.specialAbility = {
      name: 'Blutrausch',
      description: 'Bei niedrigem HP: +100% Schaden und 20% Lifesteal',
      cooldown: 30,
      duration: 8,
      execute: (character: BerserkerBob) => {
        character.isRaging = true;
        character.abilityActive = true;
        
        // Nach 8 Sekunden beenden
        setTimeout(() => {
          character.isRaging = false;
          character.abilityActive = false;
        }, 8000);
      }
    };
  }
  
  getDamage(): number {
    let damage = super.getDamage();
    
    // Bonus bei niedrigem HP oder während Blutrausch
    if (this.health < this.maxHealth * 0.3 || this.isRaging) {
      damage *= 2; // Verdoppelter Schaden
    }
    
    return damage;
  }
  
  getLifesteal(): number {
    // 20% Lifesteal während Blutrausch oder bei niedrigem HP
    if (this.isRaging || this.health < this.maxHealth * 0.3) {
      return 0.2;
    }
    return 0;
  }
}

// Hilfsklasse für Drohnen
class Drone {
  public position: Vector2;
  private angle: number;
  private orbitRadius: number = 80;
  private shootTimer: number = 0;
  
  constructor(private owner: Character, startAngle: number) {
    this.angle = startAngle;
    this.position = new Vector2(0, 0);
    this.updatePosition();
  }
  
  update(dt: number): void {
    // Rotiere um den Spieler
    this.angle += dt * 2;
    this.updatePosition();
    
    // Schieße periodisch
    this.shootTimer += dt;
    if (this.shootTimer >= 0.5) {
      this.shootTimer = 0;
      // Schuss-Logik wird im Hauptspiel implementiert
    }
  }
  
  private updatePosition(): void {
    this.position.x = this.owner.position.x + Math.cos(this.angle) * this.orbitRadius;
    this.position.y = this.owner.position.y + Math.sin(this.angle) * this.orbitRadius;
  }
}

// Character Factory
export function createCharacter(type: string, position: Vector2): Character {
  switch (type) {
    case 'soldier':
      return new SoldierSarah(position);
    case 'engineer':
      return new EngineerTom(position);
    case 'ninja':
      return new NinjaNora(position);
    case 'berserker':
      return new BerserkerBob(position);
    default:
      return new SoldierSarah(position); // Default
  }
}
