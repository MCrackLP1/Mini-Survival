export interface ChallengeModifier {
  id: string;
  name: string;
  description: string;
  icon: string;
  effects: {
    playerHealth?: number;
    playerDamage?: number;
    playerSpeed?: number;
    enemyCount?: number;
    enemySpeed?: number;
    enemyHealth?: number;
    gameSpeed?: number;
    visibility?: number;
  };
  scoreMultiplier: number;
  rewardMultiplier: number;
}

export interface DailyChallenge {
  id: string;
  date: string; // ISO date string
  name: string;
  description: string;
  modifiers: string[]; // IDs der Modifier
  targetWave: number;
  rewards: ChallengeReward[];
  completed: boolean;
  bestScore?: number;
}

export interface ChallengeReward {
  type: 'gold' | 'character' | 'weapon' | 'skin';
  amount?: number;
  unlock?: string;
}

export class DailyChallengesSystem {
  private modifiers: Map<string, ChallengeModifier> = new Map();
  private currentChallenge: DailyChallenge | null = null;
  private challengeHistory: Map<string, DailyChallenge> = new Map();

  constructor() {
    this.initializeModifiers();
    this.loadHistory();
    this.generateDailyChallenge();
  }

  private initializeModifiers(): void {
    const modifierDefinitions: ChallengeModifier[] = [
      {
        id: 'glass_cannon',
        name: 'Glaskanone',
        description: 'Halbierte Leben, verdoppelter Schaden',
        icon: '💥',
        effects: {
          playerHealth: 0.5,
          playerDamage: 2.0
        },
        scoreMultiplier: 1.5,
        rewardMultiplier: 1.5
      },
      {
        id: 'slow_mo',
        name: 'Zeitlupe',
        description: 'Spiel läuft in halber Geschwindigkeit',
        icon: '🐌',
        effects: {
          gameSpeed: 0.5
        },
        scoreMultiplier: 1.3,
        rewardMultiplier: 1.3
      },
      {
        id: 'swarm',
        name: 'Schwarm',
        description: 'Dreifache Feindanzahl, doppelte XP',
        icon: '🦗',
        effects: {
          enemyCount: 3.0
        },
        scoreMultiplier: 2.0,
        rewardMultiplier: 2.0
      },
      {
        id: 'darkness',
        name: 'Dunkelheit',
        description: 'Reduzierte Sicht, Feinde leuchten',
        icon: '🌑',
        effects: {
          visibility: 0.3
        },
        scoreMultiplier: 1.4,
        rewardMultiplier: 1.4
      },
      {
        id: 'speed_demon',
        name: 'Geschwindigkeitsdämon',
        description: 'Alle sind 50% schneller',
        icon: '⚡',
        effects: {
          playerSpeed: 1.5,
          enemySpeed: 1.5
        },
        scoreMultiplier: 1.3,
        rewardMultiplier: 1.3
      },
      {
        id: 'tank_mode',
        name: 'Panzer-Modus',
        description: 'Feinde haben doppelte Leben',
        icon: '🛡️',
        effects: {
          enemyHealth: 2.0
        },
        scoreMultiplier: 1.6,
        rewardMultiplier: 1.6
      },
      {
        id: 'one_hit_wonder',
        name: 'Ein-Treffer-Wunder',
        description: 'Du stirbst in einem Treffer, tötest aber auch in einem',
        icon: '☠️',
        effects: {
          playerHealth: 0.01,
          playerDamage: 999
        },
        scoreMultiplier: 2.5,
        rewardMultiplier: 2.5
      },
      {
        id: 'pacifist_run',
        name: 'Pazifist',
        description: 'Kein Schaden möglich, sammle nur XP',
        icon: '☮️',
        effects: {
          playerDamage: 0
        },
        scoreMultiplier: 3.0,
        rewardMultiplier: 3.0
      },
      {
        id: 'boss_rush',
        name: 'Boss-Ansturm',
        description: 'Boss jede 2. Welle',
        icon: '👑',
        effects: {},
        scoreMultiplier: 2.0,
        rewardMultiplier: 2.0
      },
      {
        id: 'explosive_finale',
        name: 'Explosives Finale',
        description: 'Alle Feinde explodieren beim Tod',
        icon: '💣',
        effects: {},
        scoreMultiplier: 1.8,
        rewardMultiplier: 1.8
      }
    ];

    modifierDefinitions.forEach(mod => {
      this.modifiers.set(mod.id, mod);
    });
  }

  private generateDailyChallenge(): void {
    const today = new Date().toISOString().split('T')[0];
    
    // Prüfe ob bereits eine Challenge für heute existiert
    if (this.challengeHistory.has(today)) {
      this.currentChallenge = this.challengeHistory.get(today)!;
      return;
    }

    // Generiere neue Challenge basierend auf dem aktuellen Datum (deterministic)
    const seed = this.dateToSeed(today);
    const rng = this.seededRandom(seed);

    // Wähle 1-3 Modifier
    const modifierCount = 1 + Math.floor(rng() * 3);
    const availableModifiers = Array.from(this.modifiers.keys());
    const selectedModifiers: string[] = [];

    for (let i = 0; i < modifierCount; i++) {
      const index = Math.floor(rng() * availableModifiers.length);
      selectedModifiers.push(availableModifiers[index]);
      availableModifiers.splice(index, 1);
    }

    // Berechne Gesamt-Multiplikatoren
    let totalScoreMultiplier = 1;
    let totalRewardMultiplier = 1;
    selectedModifiers.forEach(modId => {
      const mod = this.modifiers.get(modId);
      if (mod) {
        totalScoreMultiplier *= mod.scoreMultiplier;
        totalRewardMultiplier *= mod.rewardMultiplier;
      }
    });

    // Ziel-Welle basierend auf Schwierigkeit
    const targetWave = 5 + Math.floor(rng() * 20);

    // Erstelle Challenge
    this.currentChallenge = {
      id: `daily_${today}`,
      date: today,
      name: this.generateChallengeName(selectedModifiers),
      description: 'Überlebe bis Wave ' + targetWave + ' mit speziellen Modifikatoren',
      modifiers: selectedModifiers,
      targetWave,
      rewards: [
        {
          type: 'gold',
          amount: Math.floor(500 * totalRewardMultiplier)
        }
      ],
      completed: false
    };

    // Speichere
    this.challengeHistory.set(today, this.currentChallenge);
    this.saveHistory();
  }

  private generateChallengeName(modifiers: string[]): string {
    const prefixes = ['Die Prüfung', 'Das Überleben', 'Der Kampf', 'Die Schlacht'];
    const suffixes = ['des Tages', 'der Helden', 'der Mutigen', 'der Starken'];
    
    const seed = modifiers.join('').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const rng = this.seededRandom(seed);
    
    const prefix = prefixes[Math.floor(rng() * prefixes.length)];
    const suffix = suffixes[Math.floor(rng() * suffixes.length)];
    
    return `${prefix} ${suffix}`;
  }

  private dateToSeed(dateStr: string): number {
    return dateStr.split('-').reduce((acc, part) => acc + parseInt(part), 0);
  }

  private seededRandom(seed: number): () => number {
    return () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
  }

  public getCurrentChallenge(): DailyChallenge | null {
    return this.currentChallenge;
  }

  public getModifier(id: string): ChallengeModifier | undefined {
    return this.modifiers.get(id);
  }

  public getActiveModifiers(): ChallengeModifier[] {
    if (!this.currentChallenge) return [];
    
    return this.currentChallenge.modifiers
      .map(id => this.modifiers.get(id))
      .filter(mod => mod !== undefined) as ChallengeModifier[];
  }

  public getCombinedEffects(): any {
    const combined: any = {
      playerHealth: 1,
      playerDamage: 1,
      playerSpeed: 1,
      enemyCount: 1,
      enemySpeed: 1,
      enemyHealth: 1,
      gameSpeed: 1,
      visibility: 1
    };

    this.getActiveModifiers().forEach(mod => {
      Object.keys(mod.effects).forEach(key => {
        const value = (mod.effects as any)[key];
        if (value !== undefined) {
          combined[key] *= value;
        }
      });
    });

    return combined;
  }

  public getTotalMultipliers(): { score: number; reward: number } {
    let score = 1;
    let reward = 1;

    this.getActiveModifiers().forEach(mod => {
      score *= mod.scoreMultiplier;
      reward *= mod.rewardMultiplier;
    });

    return { score, reward };
  }

  public completeChallenge(wave: number, score: number): boolean {
    if (!this.currentChallenge) return false;
    
    if (wave >= this.currentChallenge.targetWave) {
      this.currentChallenge.completed = true;
      this.currentChallenge.bestScore = Math.max(
        this.currentChallenge.bestScore || 0,
        score
      );
      this.saveHistory();
      return true;
    }
    
    return false;
  }

  public isActive(): boolean {
    return this.currentChallenge !== null;
  }

  public getCompletedChallenges(): number {
    let count = 0;
    this.challengeHistory.forEach(challenge => {
      if (challenge.completed) count++;
    });
    return count;
  }

  public getStreak(): number {
    // Zähle aufeinanderfolgenden Tage mit abgeschlossenen Challenges
    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 365; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const challenge = this.challengeHistory.get(dateStr);
      if (challenge && challenge.completed) {
        streak++;
      } else {
        break;
      }
    }
    
    return streak;
  }

  private saveHistory(): void {
    const data: any = {};
    this.challengeHistory.forEach((challenge, date) => {
      data[date] = {
        id: challenge.id,
        completed: challenge.completed,
        bestScore: challenge.bestScore
      };
    });
    localStorage.setItem('dailyChallenges', JSON.stringify(data));
  }

  private loadHistory(): void {
    const saved = localStorage.getItem('dailyChallenges');
    if (saved) {
      const data = JSON.parse(saved);
      Object.keys(data).forEach(date => {
        // Regeneriere Challenge für dieses Datum
        const seed = this.dateToSeed(date);
        const rng = this.seededRandom(seed);
        
        const modifierCount = 1 + Math.floor(rng() * 3);
        const availableModifiers = Array.from(this.modifiers.keys());
        const selectedModifiers: string[] = [];

        for (let i = 0; i < modifierCount; i++) {
          const index = Math.floor(rng() * availableModifiers.length);
          selectedModifiers.push(availableModifiers[index]);
          availableModifiers.splice(index, 1);
        }

        const targetWave = 5 + Math.floor(rng() * 20);

        const challenge: DailyChallenge = {
          id: data[date].id,
          date,
          name: this.generateChallengeName(selectedModifiers),
          description: 'Überlebe bis Wave ' + targetWave,
          modifiers: selectedModifiers,
          targetWave,
          rewards: [],
          completed: data[date].completed,
          bestScore: data[date].bestScore
        };

        this.challengeHistory.set(date, challenge);
      });
    }
  }
}
