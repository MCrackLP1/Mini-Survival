export interface SkillNode {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'offense' | 'defense' | 'utility';
  tier: number;
  maxLevel: number;
  currentLevel: number;
  cost: (level: number) => number;
  requires?: string[]; // IDs anderer Skills
  effect: SkillEffect;
}

export interface SkillEffect {
  type: 'stat' | 'ability' | 'passive';
  stat?: string;
  value: (level: number) => number;
  description: string;
}

export class SkillTree {
  private skills: Map<string, SkillNode> = new Map();
  private unlockedSkills: Set<string> = new Set();

  constructor() {
    this.initializeSkills();
    this.load();
  }

  private initializeSkills(): void {
    const skillDefinitions: SkillNode[] = [
      // === OFFENSE TREE ===
      {
        id: 'dmg_1',
        name: 'Waffenmeisterschaft I',
        description: '+5% Schaden pro Stufe',
        icon: '⚔️',
        category: 'offense',
        tier: 1,
        maxLevel: 5,
        currentLevel: 0,
        cost: (level) => 100 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'damage',
          value: (level) => 0.05 * level,
          description: '+5% Schaden'
        }
      },
      {
        id: 'crit_chance',
        name: 'Präzisionsschüsse',
        description: '+2% Krit-Chance pro Stufe',
        icon: '🎯',
        category: 'offense',
        tier: 1,
        maxLevel: 10,
        currentLevel: 0,
        cost: (level) => 200 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'critChance',
          value: (level) => 0.02 * level,
          description: '+2% Kritische Trefferchance'
        }
      },
      {
        id: 'dmg_2',
        name: 'Waffenmeisterschaft II',
        description: '+10% Schaden pro Stufe',
        icon: '⚔️⚔️',
        category: 'offense',
        tier: 2,
        maxLevel: 5,
        currentLevel: 0,
        requires: ['dmg_1'],
        cost: (level) => 300 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'damage',
          value: (level) => 0.1 * level,
          description: '+10% Schaden'
        }
      },
      {
        id: 'crit_damage',
        name: 'Tödliche Treffer',
        description: '+20% Krit-Schaden pro Stufe',
        icon: '💥',
        category: 'offense',
        tier: 2,
        maxLevel: 5,
        currentLevel: 0,
        requires: ['crit_chance'],
        cost: (level) => 250 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'critDamage',
          value: (level) => 0.2 * level,
          description: '+20% Kritischer Schaden'
        }
      },
      {
        id: 'fire_rate',
        name: 'Schnellfeuer',
        description: '+10% Feuerrate pro Stufe',
        icon: '🔫',
        category: 'offense',
        tier: 2,
        maxLevel: 5,
        currentLevel: 0,
        requires: ['dmg_1'],
        cost: (level) => 200 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'fireRate',
          value: (level) => 0.1 * level,
          description: '+10% Feuerrate'
        }
      },
      {
        id: 'pierce',
        name: 'Durchschlagskraft',
        description: 'Projektile durchdringen 1 zusätzlichen Feind pro Stufe',
        icon: '🎭',
        category: 'offense',
        tier: 3,
        maxLevel: 3,
        currentLevel: 0,
        requires: ['dmg_2'],
        cost: (level) => 500 * (level + 1),
        effect: {
          type: 'passive',
          value: (level) => level,
          description: 'Projektile durchdringen Feinde'
        }
      },
      {
        id: 'vampirism',
        name: 'Vampirismus',
        description: '+5% Lifesteal pro Stufe',
        icon: '🩸',
        category: 'offense',
        tier: 3,
        maxLevel: 4,
        currentLevel: 0,
        requires: ['dmg_2'],
        cost: (level) => 400 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'lifesteal',
          value: (level) => 0.05 * level,
          description: 'Heile % des verursachten Schadens'
        }
      },

      // === DEFENSE TREE ===
      {
        id: 'hp_1',
        name: 'Vitalität I',
        description: '+10% Max HP pro Stufe',
        icon: '❤️',
        category: 'defense',
        tier: 1,
        maxLevel: 10,
        currentLevel: 0,
        cost: (level) => 80 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'health',
          value: (level) => 0.1 * level,
          description: '+10% Maximales Leben'
        }
      },
      {
        id: 'armor',
        name: 'Panzerung',
        description: '+5 Rüstung pro Stufe (reduziert Schaden)',
        icon: '🛡️',
        category: 'defense',
        tier: 1,
        maxLevel: 10,
        currentLevel: 0,
        cost: (level) => 120 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'armor',
          value: (level) => 5 * level,
          description: 'Reduziert eingehenden Schaden'
        }
      },
      {
        id: 'hp_2',
        name: 'Vitalität II',
        description: '+15% Max HP pro Stufe',
        icon: '❤️❤️',
        category: 'defense',
        tier: 2,
        maxLevel: 5,
        currentLevel: 0,
        requires: ['hp_1'],
        cost: (level) => 200 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'health',
          value: (level) => 0.15 * level,
          description: '+15% Maximales Leben'
        }
      },
      {
        id: 'regeneration',
        name: 'Regeneration',
        description: 'Regeneriere 0.5% Max HP pro Sekunde pro Stufe',
        icon: '💚',
        category: 'defense',
        tier: 2,
        maxLevel: 5,
        currentLevel: 0,
        requires: ['hp_1'],
        cost: (level) => 300 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'regeneration',
          value: (level) => 0.005 * level,
          description: 'Passive HP-Regeneration'
        }
      },
      {
        id: 'shield_mastery',
        name: 'Schildmeisterschaft',
        description: '+50% Schild-Kapazität pro Stufe',
        icon: '🔰',
        category: 'defense',
        tier: 3,
        maxLevel: 3,
        currentLevel: 0,
        requires: ['armor', 'hp_2'],
        cost: (level) => 500 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'shieldCapacity',
          value: (level) => 0.5 * level,
          description: 'Stärkere Schilde'
        }
      },
      {
        id: 'second_chance',
        name: 'Zweite Chance',
        description: '1 zusätzliches Leben pro Run pro Stufe',
        icon: '👼',
        category: 'defense',
        tier: 3,
        maxLevel: 2,
        currentLevel: 0,
        requires: ['hp_2'],
        cost: (level) => 1000 * (level + 1),
        effect: {
          type: 'passive',
          value: (level) => level,
          description: 'Respawn einmal pro Run'
        }
      },

      // === UTILITY TREE ===
      {
        id: 'speed_1',
        name: 'Beweglichkeit I',
        description: '+5% Bewegungsgeschwindigkeit pro Stufe',
        icon: '⚡',
        category: 'utility',
        tier: 1,
        maxLevel: 10,
        currentLevel: 0,
        cost: (level) => 100 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'moveSpeed',
          value: (level) => 0.05 * level,
          description: '+5% Bewegungsgeschwindigkeit'
        }
      },
      {
        id: 'pickup_radius',
        name: 'Magnetismus',
        description: '+20% Aufsammel-Radius pro Stufe',
        icon: '🧲',
        category: 'utility',
        tier: 1,
        maxLevel: 5,
        currentLevel: 0,
        cost: (level) => 50 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'pickupRadius',
          value: (level) => 0.2 * level,
          description: 'Größerer Pickup-Radius'
        }
      },
      {
        id: 'luck',
        name: 'Glück',
        description: '+10% bessere Drops pro Stufe',
        icon: '🍀',
        category: 'utility',
        tier: 1,
        maxLevel: 10,
        currentLevel: 0,
        cost: (level) => 150 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'luck',
          value: (level) => 0.1 * level,
          description: 'Mehr Gold und XP'
        }
      },
      {
        id: 'speed_2',
        name: 'Beweglichkeit II',
        description: '+10% Bewegungsgeschwindigkeit pro Stufe',
        icon: '⚡⚡',
        category: 'utility',
        tier: 2,
        maxLevel: 5,
        currentLevel: 0,
        requires: ['speed_1'],
        cost: (level) => 250 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'moveSpeed',
          value: (level) => 0.1 * level,
          description: '+10% Bewegungsgeschwindigkeit'
        }
      },
      {
        id: 'cooldown_reduction',
        name: 'Cooldown-Reduktion',
        description: '-10% Fähigkeiten-Cooldown pro Stufe',
        icon: '⏱️',
        category: 'utility',
        tier: 2,
        maxLevel: 5,
        currentLevel: 0,
        requires: ['speed_1'],
        cost: (level) => 300 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'cooldownReduction',
          value: (level) => 0.1 * level,
          description: 'Fähigkeiten laden schneller'
        }
      },
      {
        id: 'xp_boost',
        name: 'Schnelles Lernen',
        description: '+15% XP-Gewinn pro Stufe',
        icon: '📚',
        category: 'utility',
        tier: 2,
        maxLevel: 5,
        currentLevel: 0,
        requires: ['luck'],
        cost: (level) => 200 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'xpMultiplier',
          value: (level) => 0.15 * level,
          description: 'Mehr XP von Feinden'
        }
      },
      {
        id: 'dash_upgrade',
        name: 'Verbesserter Dash',
        description: '-20% Dash-Cooldown pro Stufe',
        icon: '💨',
        category: 'utility',
        tier: 3,
        maxLevel: 3,
        currentLevel: 0,
        requires: ['speed_2', 'cooldown_reduction'],
        cost: (level) => 400 * (level + 1),
        effect: {
          type: 'passive',
          value: (level) => 0.2 * level,
          description: 'Häufigere Dashes'
        }
      },
      {
        id: 'treasure_hunter',
        name: 'Schatzjäger',
        description: '+25% Gold-Gewinn pro Stufe',
        icon: '💰',
        category: 'utility',
        tier: 3,
        maxLevel: 4,
        currentLevel: 0,
        requires: ['luck'],
        cost: (level) => 500 * (level + 1),
        effect: {
          type: 'stat',
          stat: 'goldMultiplier',
          value: (level) => 0.25 * level,
          description: 'Mehr Gold von Feinden'
        }
      }
    ];

    skillDefinitions.forEach(skill => {
      this.skills.set(skill.id, skill);
    });
  }

  public getSkill(id: string): SkillNode | undefined {
    return this.skills.get(id);
  }

  public getSkillsByCategory(category: 'offense' | 'defense' | 'utility'): SkillNode[] {
    return Array.from(this.skills.values()).filter(
      skill => skill.category === category
    );
  }

  public getSkillsByTier(tier: number): SkillNode[] {
    return Array.from(this.skills.values())
      .filter(skill => skill.tier === tier)
      .sort((a, b) => a.category.localeCompare(b.category));
  }

  public canUnlock(skillId: string): boolean {
    const skill = this.skills.get(skillId);
    if (!skill) return false;

    // Maximales Level erreicht?
    if (skill.currentLevel >= skill.maxLevel) return false;

    // Anforderungen erfüllt?
    if (skill.requires && skill.requires.length > 0) {
      return skill.requires.every(reqId => {
        const reqSkill = this.skills.get(reqId);
        return reqSkill && reqSkill.currentLevel >= reqSkill.maxLevel;
      });
    }

    return true;
  }

  public upgrade(skillId: string, gold: number): { success: boolean; newGold: number } {
    const skill = this.skills.get(skillId);
    if (!skill) return { success: false, newGold: gold };

    if (!this.canUnlock(skillId)) {
      return { success: false, newGold: gold };
    }

    const cost = skill.cost(skill.currentLevel);
    if (gold < cost) {
      return { success: false, newGold: gold };
    }

    skill.currentLevel++;
    this.unlockedSkills.add(skillId);
    this.save();

    return { success: true, newGold: gold - cost };
  }

  public getStatBonus(stat: string): number {
    let bonus = 0;
    
    this.skills.forEach(skill => {
      if (skill.currentLevel > 0 && skill.effect.stat === stat) {
        bonus += skill.effect.value(skill.currentLevel);
      }
    });

    return bonus;
  }

  public getAllStatBonuses(): Map<string, number> {
    const bonuses = new Map<string, number>();

    this.skills.forEach(skill => {
      if (skill.currentLevel > 0 && skill.effect.stat) {
        const current = bonuses.get(skill.effect.stat) || 0;
        bonuses.set(skill.effect.stat, current + skill.effect.value(skill.currentLevel));
      }
    });

    return bonuses;
  }

  public save(): void {
    const data: any = {};
    this.skills.forEach((skill, id) => {
      if (skill.currentLevel > 0) {
        data[id] = skill.currentLevel;
      }
    });
    localStorage.setItem('skillTree', JSON.stringify(data));
  }

  public load(): void {
    const saved = localStorage.getItem('skillTree');
    if (saved) {
      const data = JSON.parse(saved);
      Object.keys(data).forEach(id => {
        const skill = this.skills.get(id);
        if (skill) {
          skill.currentLevel = data[id];
          this.unlockedSkills.add(id);
        }
      });
    }
  }

  public reset(): void {
    this.skills.forEach(skill => {
      skill.currentLevel = 0;
    });
    this.unlockedSkills.clear();
    this.save();
  }

  public getTotalSkillPoints(): number {
    let total = 0;
    this.skills.forEach(skill => {
      total += skill.currentLevel;
    });
    return total;
  }
}
