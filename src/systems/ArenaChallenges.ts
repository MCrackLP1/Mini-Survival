export interface ArenaWave {
  enemies: string[]; // Format: "type:count", e.g. "zombie:20"
  time: number; // Seconds to complete
  spawnPattern?: 'all_at_once' | 'gradual' | 'waves';
}

export interface ArenaModifier {
  id: string;
  name: string;
  description: string;
  effect: any;
}

export interface ArenaReward {
  type: 'gold' | 'unlock' | 'achievement';
  amount?: number;
  unlock?: string;
}

export interface ArenaChallenge {
  id: string;
  name: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert' | 'master';
  size: { width: number; height: number };
  waves: ArenaWave[];
  modifiers: string[]; // IDs of modifiers
  rewards: ArenaReward[];
  unlockRequirement?: string;
  bestTime?: number;
  completed: boolean;
}

export class ArenaChallengesSystem {
  private challenges: Map<string, ArenaChallenge> = new Map();
  private modifiers: Map<string, ArenaModifier> = new Map();
  private currentChallenge: ArenaChallenge | null = null;
  private currentWaveIndex: number = 0;
  private waveTimer: number = 0;
  private isActive: boolean = false;

  constructor() {
    this.initializeModifiers();
    this.initializeChallenges();
    this.load();
  }

  private initializeModifiers(): void {
    this.modifiers.set('no_healing', {
      id: 'no_healing',
      name: 'Kein Heilen',
      description: 'Keine Heilung möglich',
      effect: { canHeal: false }
    });

    this.modifiers.set('double_damage', {
      id: 'double_damage',
      name: 'Doppelter Schaden',
      description: 'Spieler und Feinde verursachen doppelten Schaden',
      effect: { playerDamage: 2, enemyDamage: 2 }
    });

    this.modifiers.set('time_limit', {
      id: 'time_limit',
      name: 'Zeitlimit',
      description: 'Strenge Zeitbegrenzung',
      effect: { strictTimer: true }
    });

    this.modifiers.set('limited_space', {
      id: 'limited_space',
      name: 'Begrenzter Raum',
      description: 'Kleinere Arena',
      effect: { areaMultiplier: 0.7 }
    });

    this.modifiers.set('no_pickups', {
      id: 'no_pickups',
      name: 'Keine Drops',
      description: 'Feinde lassen nichts fallen',
      effect: { noPickups: true }
    });

    this.modifiers.set('boss_frenzy', {
      id: 'boss_frenzy',
      name: 'Boss-Raserei',
      description: 'Alle Feinde haben Boss-Attribute',
      effect: { bossify: true }
    });
  }

  private initializeChallenges(): void {
    // Easy Challenges
    this.challenges.set('the_pit', {
      id: 'the_pit',
      name: 'Die Grube',
      description: 'Überlebe 3 Wellen in einer kleinen Arena',
      difficulty: 'easy',
      size: { width: 800, height: 600 },
      waves: [
        {
          enemies: ['basic:20'],
          time: 30,
          spawnPattern: 'gradual'
        },
        {
          enemies: ['basic:25', 'fast:5'],
          time: 45,
          spawnPattern: 'gradual'
        },
        {
          enemies: ['basic:30', 'fast:10'],
          time: 60,
          spawnPattern: 'all_at_once'
        }
      ],
      modifiers: ['limited_space'],
      rewards: [
        { type: 'gold', amount: 1000 }
      ],
      completed: false
    });

    this.challenges.set('speed_test', {
      id: 'speed_test',
      name: 'Geschwindigkeitstest',
      description: 'Besiege Feinde so schnell wie möglich',
      difficulty: 'easy',
      size: { width: 1000, height: 800 },
      waves: [
        {
          enemies: ['fast:30'],
          time: 45,
          spawnPattern: 'waves'
        },
        {
          enemies: ['fast:50'],
          time: 60,
          spawnPattern: 'waves'
        }
      ],
      modifiers: ['time_limit'],
      rewards: [
        { type: 'gold', amount: 1500 }
      ],
      completed: false
    });

    // Medium Challenges
    this.challenges.set('no_mercy', {
      id: 'no_mercy',
      name: 'Keine Gnade',
      description: 'Kämpfe ohne Heilung',
      difficulty: 'medium',
      size: { width: 900, height: 700 },
      waves: [
        {
          enemies: ['basic:30', 'tank:5'],
          time: 60,
          spawnPattern: 'gradual'
        },
        {
          enemies: ['basic:40', 'tank:10', 'fast:10'],
          time: 75,
          spawnPattern: 'gradual'
        },
        {
          enemies: ['tank:20', 'fast:20'],
          time: 90,
          spawnPattern: 'all_at_once'
        }
      ],
      modifiers: ['no_healing', 'limited_space'],
      rewards: [
        { type: 'gold', amount: 2500 },
        { type: 'unlock', unlock: 'berserker_skin' }
      ],
      unlockRequirement: 'the_pit',
      completed: false
    });

    this.challenges.set('glass_cannon', {
      id: 'glass_cannon',
      name: 'Glaskannone',
      description: 'Hoher Schaden, aber auch hohes Risiko',
      difficulty: 'medium',
      size: { width: 1000, height: 800 },
      waves: [
        {
          enemies: ['basic:40', 'bomber:5'],
          time: 60,
          spawnPattern: 'gradual'
        },
        {
          enemies: ['basic:50', 'bomber:10', 'fast:10'],
          time: 75,
          spawnPattern: 'waves'
        }
      ],
      modifiers: ['double_damage', 'no_healing'],
      rewards: [
        { type: 'gold', amount: 3000 }
      ],
      unlockRequirement: 'speed_test',
      completed: false
    });

    // Hard Challenges
    this.challenges.set('survival_trial', {
      id: 'survival_trial',
      name: 'Überlebensprüfung',
      description: 'Extreme Bedingungen, extreme Belohnungen',
      difficulty: 'hard',
      size: { width: 800, height: 600 },
      waves: [
        {
          enemies: ['basic:50', 'tank:10', 'fast:20'],
          time: 90,
          spawnPattern: 'all_at_once'
        },
        {
          enemies: ['tank:20', 'bomber:10', 'necromancer:5'],
          time: 120,
          spawnPattern: 'gradual'
        },
        {
          enemies: ['assassin:10', 'necromancer:5', 'bomber:15'],
          time: 90,
          spawnPattern: 'waves'
        }
      ],
      modifiers: ['no_healing', 'no_pickups', 'limited_space'],
      rewards: [
        { type: 'gold', amount: 5000 },
        { type: 'unlock', unlock: 'master_arena_skin' }
      ],
      unlockRequirement: 'no_mercy',
      completed: false
    });

    // Expert Challenges
    this.challenges.set('boss_gauntlet', {
      id: 'boss_gauntlet',
      name: 'Boss-Spießrutenlauf',
      description: 'Kämpfe gegen mehrere Bosse nacheinander',
      difficulty: 'expert',
      size: { width: 1200, height: 900 },
      waves: [
        {
          enemies: ['devourer:1'],
          time: 180,
          spawnPattern: 'all_at_once'
        },
        {
          enemies: ['phantom_queen:1'],
          time: 180,
          spawnPattern: 'all_at_once'
        },
        {
          enemies: ['mechanical_guardian:1'],
          time: 180,
          spawnPattern: 'all_at_once'
        }
      ],
      modifiers: ['no_healing', 'time_limit'],
      rewards: [
        { type: 'gold', amount: 10000 },
        { type: 'unlock', unlock: 'boss_slayer_title' },
        { type: 'achievement' }
      ],
      unlockRequirement: 'survival_trial',
      completed: false
    });

    // Master Challenge
    this.challenges.set('ultimate_test', {
      id: 'ultimate_test',
      name: 'Ultimative Prüfung',
      description: 'Nur für die Besten der Besten',
      difficulty: 'master',
      size: { width: 700, height: 500 },
      waves: [
        {
          enemies: ['basic:100', 'tank:20', 'fast:30', 'bomber:10'],
          time: 120,
          spawnPattern: 'all_at_once'
        },
        {
          enemies: ['assassin:20', 'necromancer:10', 'bomber:20'],
          time: 120,
          spawnPattern: 'gradual'
        },
        {
          enemies: ['devourer:1', 'phantom_queen:1'],
          time: 240,
          spawnPattern: 'all_at_once'
        }
      ],
      modifiers: ['no_healing', 'no_pickups', 'limited_space', 'time_limit', 'boss_frenzy'],
      rewards: [
        { type: 'gold', amount: 25000 },
        { type: 'unlock', unlock: 'ultimate_champion_skin' },
        { type: 'achievement' }
      ],
      unlockRequirement: 'boss_gauntlet',
      completed: false
    });
  }

  public getChallenge(id: string): ArenaChallenge | undefined {
    return this.challenges.get(id);
  }

  public getAllChallenges(): ArenaChallenge[] {
    return Array.from(this.challenges.values());
  }

  public getChallengesByDifficulty(difficulty: string): ArenaChallenge[] {
    return Array.from(this.challenges.values()).filter(
      c => c.difficulty === difficulty
    );
  }

  public getUnlockedChallenges(): ArenaChallenge[] {
    return Array.from(this.challenges.values()).filter(challenge => {
      if (!challenge.unlockRequirement) return true;
      const required = this.challenges.get(challenge.unlockRequirement);
      return required ? required.completed : false;
    });
  }

  public startChallenge(id: string): boolean {
    const challenge = this.challenges.get(id);
    if (!challenge) return false;

    // Check if unlocked
    if (challenge.unlockRequirement) {
      const required = this.challenges.get(challenge.unlockRequirement);
      if (!required || !required.completed) {
        return false;
      }
    }

    this.currentChallenge = challenge;
    this.currentWaveIndex = 0;
    this.waveTimer = challenge.waves[0].time;
    this.isActive = true;

    return true;
  }

  public update(dt: number): void {
    if (!this.isActive || !this.currentChallenge) return;

    this.waveTimer -= dt;

    if (this.waveTimer <= 0) {
      // Wave failed (time limit exceeded)
      this.failChallenge();
    }
  }

  public completeWave(): void {
    if (!this.currentChallenge) return;

    this.currentWaveIndex++;

    if (this.currentWaveIndex >= this.currentChallenge.waves.length) {
      // Challenge completed!
      this.completeChallenge();
    } else {
      // Start next wave
      this.waveTimer = this.currentChallenge.waves[this.currentWaveIndex].time;
    }
  }

  private completeChallenge(): void {
    if (!this.currentChallenge) return;

    this.currentChallenge.completed = true;
    
    // Update best time if applicable
    const totalTime = this.getTotalTime();
    if (!this.currentChallenge.bestTime || totalTime < this.currentChallenge.bestTime) {
      this.currentChallenge.bestTime = totalTime;
    }

    this.save();
    this.isActive = false;

    // Fire event
    window.dispatchEvent(new CustomEvent('arena_completed', {
      detail: {
        challenge: this.currentChallenge,
        time: totalTime
      }
    }));
  }

  private failChallenge(): void {
    this.isActive = false;

    window.dispatchEvent(new CustomEvent('arena_failed', {
      detail: {
        challenge: this.currentChallenge,
        wave: this.currentWaveIndex
      }
    }));
  }

  public getCurrentWave(): ArenaWave | null {
    if (!this.currentChallenge) return null;
    return this.currentChallenge.waves[this.currentWaveIndex];
  }

  public getWaveProgress(): { current: number; total: number; percentage: number } {
    if (!this.currentChallenge) {
      return { current: 0, total: 0, percentage: 0 };
    }

    return {
      current: this.currentWaveIndex + 1,
      total: this.currentChallenge.waves.length,
      percentage: ((this.currentWaveIndex + 1) / this.currentChallenge.waves.length) * 100
    };
  }

  public getWaveTimeRemaining(): number {
    return this.waveTimer;
  }

  public getTotalTime(): number {
    if (!this.currentChallenge) return 0;
    
    return this.currentChallenge.waves.reduce((total, wave) => total + wave.time, 0);
  }

  public getModifierEffects(): any {
    if (!this.currentChallenge) return {};

    const effects: any = {};
    
    this.currentChallenge.modifiers.forEach(modId => {
      const modifier = this.modifiers.get(modId);
      if (modifier) {
        Object.assign(effects, modifier.effect);
      }
    });

    return effects;
  }

  public isActive(): boolean {
    return this.isActive;
  }

  public getCurrentChallenge(): ArenaChallenge | null {
    return this.currentChallenge;
  }

  public getCompletionStats(): {
    completed: number;
    total: number;
    percentage: number;
    byDifficulty: Record<string, number>;
  } {
    let completed = 0;
    const byDifficulty: Record<string, number> = {
      easy: 0,
      medium: 0,
      hard: 0,
      expert: 0,
      master: 0
    };

    this.challenges.forEach(challenge => {
      if (challenge.completed) {
        completed++;
        byDifficulty[challenge.difficulty]++;
      }
    });

    return {
      completed,
      total: this.challenges.size,
      percentage: (completed / this.challenges.size) * 100,
      byDifficulty
    };
  }

  private save(): void {
    const data: any = {};
    
    this.challenges.forEach((challenge, id) => {
      data[id] = {
        completed: challenge.completed,
        bestTime: challenge.bestTime
      };
    });

    localStorage.setItem('arenaChallenges', JSON.stringify(data));
  }

  private load(): void {
    const saved = localStorage.getItem('arenaChallenges');
    if (!saved) return;

    try {
      const data = JSON.parse(saved);
      
      Object.keys(data).forEach(id => {
        const challenge = this.challenges.get(id);
        if (challenge) {
          challenge.completed = data[id].completed;
          challenge.bestTime = data[id].bestTime;
        }
      });
    } catch (e) {
      console.error('Failed to load arena challenges:', e);
    }
  }

  public reset(): void {
    this.challenges.forEach(challenge => {
      challenge.completed = false;
      challenge.bestTime = undefined;
    });
    this.save();
  }
}

