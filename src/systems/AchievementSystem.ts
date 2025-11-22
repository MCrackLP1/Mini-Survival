export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'combat' | 'survival' | 'collection' | 'special';
  condition: (stats: GameStats) => boolean;
  reward: AchievementReward;
  unlocked: boolean;
  unlockedAt?: number;
}

export interface AchievementReward {
  type: 'gold' | 'character' | 'skin' | 'weapon' | 'title';
  amount?: number;
  unlock?: string;
}

export interface GameStats {
  totalKills: number;
  killsByType: Map<string, number>;
  damageDealt: number;
  damageTaken: number;
  criticalHits: number;
  highestWave: number;
  longestRun: number;
  totalPlaytime: number;
  deathCount: number;
  totalGoldEarned: number;
  totalGoldSpent: number;
  bossesKilled: number;
  perfectWaves: number; // Waves ohne Schaden
  weaponsUnlocked: number;
  charactersUnlocked: number;
}

export class AchievementSystem {
  private achievements: Achievement[] = [];
  private stats: GameStats;
  private listeners: ((achievement: Achievement) => void)[] = [];

  constructor() {
    this.stats = this.loadStats();
    this.initializeAchievements();
  }

  private initializeAchievements(): void {
    this.achievements = [
      // Kampf-Achievements
      {
        id: 'first_blood',
        name: 'Erstes Blut',
        description: 'Besiege deinen ersten Feind',
        icon: '⚔️',
        category: 'combat',
        condition: (stats) => stats.totalKills >= 1,
        reward: { type: 'gold', amount: 100 },
        unlocked: false
      },
      {
        id: 'centurion',
        name: 'Hundertschaft',
        description: 'Besiege 100 Feinde in einem Run',
        icon: '💯',
        category: 'combat',
        condition: (stats) => stats.totalKills >= 100,
        reward: { type: 'gold', amount: 500 },
        unlocked: false
      },
      {
        id: 'genocide',
        name: 'Genozid',
        description: 'Besiege 10.000 Feinde insgesamt',
        icon: '☠️',
        category: 'combat',
        condition: (stats) => stats.totalKills >= 10000,
        reward: { type: 'character', unlock: 'berserker' },
        unlocked: false
      },
      {
        id: 'critical_master',
        name: 'Kritischer Meister',
        description: 'Lande 1.000 kritische Treffer',
        icon: '🎯',
        category: 'combat',
        condition: (stats) => stats.criticalHits >= 1000,
        reward: { type: 'gold', amount: 1000 },
        unlocked: false
      },
      {
        id: 'boss_slayer',
        name: 'Boss-Jäger',
        description: 'Besiege 10 Bosse',
        icon: '👑',
        category: 'combat',
        condition: (stats) => stats.bossesKilled >= 10,
        reward: { type: 'weapon', unlock: 'plasma_rifle' },
        unlocked: false
      },

      // Überlebens-Achievements
      {
        id: 'survivor',
        name: 'Überlebender',
        description: 'Erreiche Wave 10',
        icon: '🛡️',
        category: 'survival',
        condition: (stats) => stats.highestWave >= 10,
        reward: { type: 'gold', amount: 1000 },
        unlocked: false
      },
      {
        id: 'veteran',
        name: 'Veteran',
        description: 'Erreiche Wave 25',
        icon: '🏆',
        category: 'survival',
        condition: (stats) => stats.highestWave >= 25,
        reward: { type: 'character', unlock: 'ninja' },
        unlocked: false
      },
      {
        id: 'legend',
        name: 'Legende',
        description: 'Erreiche Wave 50',
        icon: '⭐',
        category: 'survival',
        condition: (stats) => stats.highestWave >= 50,
        reward: { type: 'skin', unlock: 'golden_armor' },
        unlocked: false
      },
      {
        id: 'untouchable',
        name: 'Unberührbar',
        description: 'Überlebe eine Welle ohne Schaden',
        icon: '👻',
        category: 'survival',
        condition: (stats) => stats.perfectWaves >= 1,
        reward: { type: 'gold', amount: 750 },
        unlocked: false
      },
      {
        id: 'iron_man',
        name: 'Eisenmann',
        description: 'Überlebe 30 Minuten in einem Run',
        icon: '🦾',
        category: 'survival',
        condition: (stats) => stats.longestRun >= 1800000, // 30 min in ms
        reward: { type: 'title', unlock: 'Der Unsterbliche' },
        unlocked: false
      },

      // Sammel-Achievements
      {
        id: 'gold_digger',
        name: 'Goldgräber',
        description: 'Sammle 1.000 Gold in einem Run',
        icon: '💰',
        category: 'collection',
        condition: (stats) => stats.totalGoldEarned >= 1000,
        reward: { type: 'gold', amount: 500 },
        unlocked: false
      },
      {
        id: 'treasure_hunter',
        name: 'Schatzmeister',
        description: 'Sammle 100.000 Gold insgesamt',
        icon: '💎',
        category: 'collection',
        condition: (stats) => stats.totalGoldEarned >= 100000,
        reward: { type: 'gold', amount: 5000 },
        unlocked: false
      },
      {
        id: 'arsenal',
        name: 'Vollständige Sammlung',
        description: 'Schalte alle Waffen frei',
        icon: '🔫',
        category: 'collection',
        condition: (stats) => stats.weaponsUnlocked >= 5,
        reward: { type: 'weapon', unlock: 'ultimate_weapon' },
        unlocked: false
      },

      // Spezial-Achievements
      {
        id: 'phoenix',
        name: 'Phönix',
        description: 'Stirb 100 mal und stehe wieder auf',
        icon: '🔥',
        category: 'special',
        condition: (stats) => stats.deathCount >= 100,
        reward: { type: 'skin', unlock: 'phoenix_wings' },
        unlocked: false
      },
      {
        id: 'perfectionist',
        name: 'Perfektionist',
        description: 'Überlebe 5 Wellen ohne Schaden zu nehmen',
        icon: '✨',
        category: 'special',
        condition: (stats) => stats.perfectWaves >= 5,
        reward: { type: 'title', unlock: 'Der Perfekte' },
        unlocked: false
      },
      {
        id: 'big_spender',
        name: 'Großer Spender',
        description: 'Gib 50.000 Gold aus',
        icon: '💸',
        category: 'special',
        condition: (stats) => stats.totalGoldSpent >= 50000,
        reward: { type: 'gold', amount: 10000 },
        unlocked: false
      }
    ];

    // Lade gespeicherte Achievements
    this.loadAchievements();
  }

  public updateStats(newStats: Partial<GameStats>): void {
    Object.assign(this.stats, newStats);
    this.checkAchievements();
    this.saveStats();
  }

  public incrementStat(stat: keyof GameStats, amount: number = 1): void {
    if (typeof this.stats[stat] === 'number') {
      (this.stats[stat] as number) += amount;
      this.checkAchievements();
      this.saveStats();
    }
  }

  private checkAchievements(): void {
    this.achievements.forEach(achievement => {
      if (!achievement.unlocked && achievement.condition(this.stats)) {
        this.unlockAchievement(achievement);
      }
    });
  }

  private unlockAchievement(achievement: Achievement): void {
    achievement.unlocked = true;
    achievement.unlockedAt = Date.now();
    
    // Belohnung gewähren
    this.grantReward(achievement.reward);
    
    // Benachrichtige Listener
    this.listeners.forEach(listener => listener(achievement));
    
    // Speichern
    this.saveAchievements();
    
    console.log(`🏆 Achievement unlocked: ${achievement.name}`);
  }

  private grantReward(reward: AchievementReward): void {
    switch (reward.type) {
      case 'gold':
        // Gold wird in der Progression verwaltet
        const currentGold = parseInt(localStorage.getItem('gold') || '0');
        localStorage.setItem('gold', (currentGold + (reward.amount || 0)).toString());
        break;
      case 'character':
      case 'weapon':
      case 'skin':
        // Schalte Content frei
        const unlocked = JSON.parse(localStorage.getItem('unlocked') || '[]');
        if (reward.unlock && !unlocked.includes(reward.unlock)) {
          unlocked.push(reward.unlock);
          localStorage.setItem('unlocked', JSON.stringify(unlocked));
        }
        break;
      case 'title':
        // Titel speichern
        const titles = JSON.parse(localStorage.getItem('titles') || '[]');
        if (reward.unlock && !titles.includes(reward.unlock)) {
          titles.push(reward.unlock);
          localStorage.setItem('titles', JSON.stringify(titles));
        }
        break;
    }
  }

  public onAchievementUnlocked(callback: (achievement: Achievement) => void): void {
    this.listeners.push(callback);
  }

  public getAchievements(category?: string): Achievement[] {
    if (category) {
      return this.achievements.filter(a => a.category === category);
    }
    return this.achievements;
  }

  public getProgress(achievementId: string): number {
    const achievement = this.achievements.find(a => a.id === achievementId);
    if (!achievement) return 0;

    // Berechne Fortschritt basierend auf der Bedingung
    // Dies ist eine vereinfachte Version - könnte komplexer sein
    if (achievement.unlocked) return 1;
    return 0;
  }

  public getStats(): GameStats {
    return { ...this.stats };
  }

  private saveAchievements(): void {
    const data = this.achievements.map(a => ({
      id: a.id,
      unlocked: a.unlocked,
      unlockedAt: a.unlockedAt
    }));
    localStorage.setItem('achievements', JSON.stringify(data));
  }

  private loadAchievements(): void {
    const saved = localStorage.getItem('achievements');
    if (saved) {
      const data = JSON.parse(saved);
      data.forEach((saved: any) => {
        const achievement = this.achievements.find(a => a.id === saved.id);
        if (achievement) {
          achievement.unlocked = saved.unlocked;
          achievement.unlockedAt = saved.unlockedAt;
        }
      });
    }
  }

  private saveStats(): void {
    const statsObj: any = { ...this.stats };
    // Convert Map to array for storage
    if (this.stats.killsByType instanceof Map) {
      statsObj.killsByType = Array.from(this.stats.killsByType.entries());
    }
    localStorage.setItem('gameStats', JSON.stringify(statsObj));
  }

  private loadStats(): GameStats {
    const saved = localStorage.getItem('gameStats');
    if (saved) {
      const data = JSON.parse(saved);
      // Convert array back to Map
      if (Array.isArray(data.killsByType)) {
        data.killsByType = new Map(data.killsByType);
      }
      return data;
    }
    
    return {
      totalKills: 0,
      killsByType: new Map(),
      damageDealt: 0,
      damageTaken: 0,
      criticalHits: 0,
      highestWave: 0,
      longestRun: 0,
      totalPlaytime: 0,
      deathCount: 0,
      totalGoldEarned: 0,
      totalGoldSpent: 0,
      bossesKilled: 0,
      perfectWaves: 0,
      weaponsUnlocked: 1, // Start mit einer Waffe
      charactersUnlocked: 1 // Start mit einem Charakter
    };
  }

  public reset(): void {
    this.achievements.forEach(a => {
      a.unlocked = false;
      a.unlockedAt = undefined;
    });
    this.saveAchievements();
  }
}
