// Interface for upgradeable player properties
export interface UpgradeablePlayer {
  speedMultiplier: number;
  damageMultiplier: number;
  fireRateMultiplier: number;
  projectileSpeedMultiplier: number;
  maxHp: number;
  hp: number;
  projectileCount: number;
  pierce: number;
  lifestealChance: number;
  projectilesExplosive?: boolean;
  hasBloodFrenzy?: boolean;
  bloodFrenzyStacks?: number;
  shieldStrength?: number;
  dashCooldownReduction?: number;
}

export interface StatChange {
  stat: string;
  before: number;
  after: number;
  change: string;
}

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  apply: (player: UpgradeablePlayer) => void;
  statChanges?: StatChange[];
  synergiesWith?: string[];
  synergyHint?: string;
  showSynergyHint?: boolean;
}

export interface Synergy {
  id: string;
  name: string;
  description: string;
  requires: string[]; // Upgrade IDs required
  effect: string;
  isActive?: boolean;
  apply?: (player: UpgradeablePlayer) => void;
}

export class UpgradeSystem {
  private appliedUpgrades: Set<string> = new Set();
  private activeSynergies: Set<string> = new Set();
  
  private synergies: Synergy[] = [
    {
      id: "explosive_rounds",
      name: "Explosive Rounds",
      description: "Multishot + Pierce = Projektile explodieren",
      requires: ["multishot", "pierce"],
      effect: "Projektile explodieren beim letzten Durchschlag",
      apply: (p) => {
        // Make all projectiles explosive
        p.projectilesExplosive = true;
      }
    },
    {
      id: "lightning_dash", 
      name: "Lightning Dash",
      description: "Speed + Dash = Blitze beim Dashen",
      requires: ["speed_up", "dash_upgrade"],
      effect: "Dash erzeugt Blitze die Feinde betäuben"
    },
    {
      id: "blood_frenzy",
      name: "Blood Frenzy", 
      description: "Vampirism + Damage = Lifesteal steigert sich",
      requires: ["lifesteal", "dmg_up"],
      effect: "+2% Lifesteal pro Kill für 5 Sekunden",
      apply: (p) => {
        p.hasBloodFrenzy = true;
      }
    },
    {
      id: "bullet_storm",
      name: "Bullet Storm",
      description: "Rapid Fire + Multishot = Kugelhagel",
      requires: ["fire_rate", "multishot"],
      effect: "Doppelte Projektile bei voller Feuerrate",
      apply: (p) => {
        p.projectileCount += 2;
      }
    },
    {
      id: "tank_mode",
      name: "Tank Mode",
      description: "Health + Shield = Unaufhaltbar",
      requires: ["health_up", "shield_upgrade"],
      effect: "+50% Schildstärke und Regeneration",
      apply: (p) => {
        const defaultStrength = 100; // GameConfig.ABILITIES.DEFAULT_SHIELD_STRENGTH
        p.shieldStrength = (p.shieldStrength || defaultStrength) * 1.5;
      }
    }
  ];
  
  private upgrades: Upgrade[] = [
    {
      id: "speed_up",
      name: "Speed Up",
      description: "Increase movement speed by 10%",
      apply: (p) => (p.speedMultiplier *= 1.1),
      synergiesWith: ["dash_upgrade"],
      synergyHint: "Kombiniert mit Enhanced Dash für blitzschnelle Mobilität!"
    },
    {
      id: "dmg_up",
      name: "Damage Up",
      description: "Increase damage by 20%",
      apply: (p) => (p.damageMultiplier *= 1.2),
      synergiesWith: ["lifesteal"],
      synergyHint: "Mit Vampirism wird jeder Treffer noch wertvoller!"
    },
    {
      id: "fire_rate",
      name: "Rapid Fire",
      description: "Shoot 15% faster",
      apply: (p) => (p.fireRateMultiplier *= 0.85), // Lower is faster (delay)
      synergiesWith: ["multishot"],
      synergyHint: "Kombiniert mit Multishot für massiven Kugelhagel!"
    },
    {
      id: "health_up",
      name: "Health Boost",
      description: "Heal 50 HP and increase Max HP",
      apply: (p) => {
        p.maxHp += 20; // This setter updates baseHp
        p.hp = Math.min(p.hp + 50, p.maxHp);
      },
      synergiesWith: ["shield_upgrade"],
      synergyHint: "Mit Reinforced Shield wirst du unaufhaltbar!"
    },
    {
      id: "projectile_speed",
      name: "Faster Bullets",
      description: "Projectiles fly faster",
      apply: (p) => (p.projectileSpeedMultiplier *= 1.2),
      synergiesWith: ["pierce"],
      synergyHint: "Schnelle Projektile durchschlagen noch mehr Feinde!"
    },
    {
        id: "multishot",
        name: "Multishot",
        description: "+1 Projectile",
        apply: (p) => (p.projectileCount += 1),
        synergiesWith: ["pierce", "fire_rate"],
        synergyHint: "Mit Pierce Shot für massiven Flächenschaden!"
    },
    {
        id: "pierce",
        name: "Piercing Shot",
        description: "Projectiles pass through +1 enemy",
        apply: (p) => (p.pierce += 1),
        synergiesWith: ["multishot", "projectile_speed"],
        synergyHint: "Kombiniert mit Multishot durchdringen mehrere Kugeln alle Feinde!"
    },
    {
        id: "lifesteal",
        name: "Vampirism",
        description: "+5% Chance to heal on hit",
        apply: (p) => (p.lifestealChance += 0.05),
        synergiesWith: ["dmg_up"],
        synergyHint: "Mehr Schaden = mehr Heilung. Perfekte Kombination!"
    },
    {
        id: "dash_upgrade",
        name: "Enhanced Dash",
        description: "Dash cooldown -1s",
        apply: (p) => {
          // This would need to be implemented in ability system
          p.dashCooldownReduction = (p.dashCooldownReduction || 0) + 1;
        },
        synergiesWith: ["speed_up"],
        synergyHint: "Mit Speed Up bist du nahezu unberührbar!"
    },
    {
        id: "shield_upgrade", 
        name: "Reinforced Shield",
        description: "Shield absorbs +50 damage",
        apply: (p) => {
          // Import GameConfig dynamically to avoid circular dependency
          const defaultStrength = 100; // GameConfig.ABILITIES.DEFAULT_SHIELD_STRENGTH
          p.shieldStrength = (p.shieldStrength || defaultStrength) + 50;
        },
        synergiesWith: ["health_up"],
        synergyHint: "Kombiniert mit Health Boost für maximale Verteidigung!"
    }
  ];

  private calculateStatChanges(upgrade: Upgrade, player: UpgradeablePlayer): StatChange[] {
    const changes: StatChange[] = [];
    
    switch (upgrade.id) {
      case 'dmg_up':
        const currentDmg = player.damageMultiplier;
        const newDmg = currentDmg * 1.2;
        changes.push({
          stat: 'Damage',
          before: Math.round(currentDmg * 100) / 100,
          after: Math.round(newDmg * 100) / 100,
          change: '+20%'
        });
        break;
      case 'fire_rate':
        const currentRate = player.fireRateMultiplier;
        const newRate = currentRate * 0.85;
        changes.push({
          stat: 'Fire Rate',
          before: Math.round(currentRate * 100) / 100,
          after: Math.round(newRate * 100) / 100,
          change: '+15%'
        });
        break;
      case 'health_up':
        const currentHp = player.maxHp;
        const newHp = currentHp + 20;
        changes.push({
          stat: 'Max Health',
          before: currentHp,
          after: newHp,
          change: '+20 HP'
        });
        break;
      case 'speed_up':
        const currentSpeed = player.speedMultiplier;
        const newSpeed = currentSpeed * 1.1;
        changes.push({
          stat: 'Speed',
          before: Math.round(currentSpeed * 100) / 100,
          after: Math.round(newSpeed * 100) / 100,
          change: '+10%'
        });
        break;
      case 'projectile_speed':
        const currentProjSpeed = player.projectileSpeedMultiplier;
        const newProjSpeed = currentProjSpeed * 1.2;
        changes.push({
          stat: 'Bullet Speed',
          before: Math.round(currentProjSpeed * 100) / 100,
          after: Math.round(newProjSpeed * 100) / 100,
          change: '+20%'
        });
        break;
      case 'multishot':
        const currentCount = player.projectileCount;
        const newCount = currentCount + 1;
        changes.push({
          stat: 'Projectiles',
          before: currentCount,
          after: newCount,
          change: '+1'
        });
        break;
      case 'pierce':
        const currentPierce = player.pierce;
        const newPierce = currentPierce + 1;
        changes.push({
          stat: 'Pierce',
          before: currentPierce,
          after: newPierce,
          change: '+1'
        });
        break;
      case 'lifesteal':
        const currentLifesteal = player.lifestealChance * 100;
        const newLifesteal = (player.lifestealChance + 0.05) * 100;
        changes.push({
          stat: 'Lifesteal',
          before: Math.round(currentLifesteal),
          after: Math.round(newLifesteal),
          change: '+5%'
        });
        break;
    }
    
    return changes;
  }

  getOptions(count: number = 3, player?: UpgradeablePlayer): Upgrade[] {
    const shuffled = [...this.upgrades].sort(() => 0.5 - Math.random());
    const options = shuffled.slice(0, count);
    
    // Add stat changes and check for synergies if player is provided
    if (player) {
      return options.map(upgrade => {
        // Check if this upgrade has synergy with already applied upgrades
        const hasSynergy = upgrade.synergiesWith?.some(id => 
          this.appliedUpgrades.has(id)
        );
        
        return {
          ...upgrade,
          statChanges: this.calculateStatChanges(upgrade, player),
          showSynergyHint: hasSynergy && !!upgrade.synergyHint
        };
      });
    }
    
    return options;
  }
  
  applyUpgrade(upgradeId: string, player: UpgradeablePlayer): void {
    const upgrade = this.upgrades.find(u => u.id === upgradeId);
    if (!upgrade) return;
    
    // Apply the upgrade
    upgrade.apply(player);
    
    // Track applied upgrade
    this.appliedUpgrades.add(upgradeId);
    
    // Check for new synergies
    this.checkSynergies(player);
  }
  
  checkSynergies(player: UpgradeablePlayer): void {
    for (const synergy of this.synergies) {
      // Skip already active synergies
      if (this.activeSynergies.has(synergy.id)) continue;
      
      // Check if all required upgrades are applied
      const hasAllRequirements = synergy.requires.every(req => 
        this.appliedUpgrades.has(req)
      );
      
      if (hasAllRequirements) {
        // Activate synergy
        this.activeSynergies.add(synergy.id);
        synergy.isActive = true;
        
        // Apply synergy effect if it has one
        if (synergy.apply) {
          synergy.apply(player);
        }
        
        // Notify player (could trigger UI notification)
        console.log(`Synergy Activated: ${synergy.name} - ${synergy.effect}`);
      }
    }
  }
  
  getActiveSynergies(): Synergy[] {
    return this.synergies.filter(s => s.isActive);
  }
  
  hasSynergy(synergyId: string): boolean {
    return this.activeSynergies.has(synergyId);
  }
  
  reset() {
    this.appliedUpgrades.clear();
    this.activeSynergies.clear();
    this.synergies.forEach(s => s.isActive = false);
  }
}
