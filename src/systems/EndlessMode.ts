export interface EndlessModeConfig {
  startingDifficulty: number;
  difficultyScaling: {
    enemyHealth: (time: number) => number;
    enemyDamage: (time: number) => number;
    enemySpeed: (time: number) => number;
    spawnRate: (time: number) => number;
  };
  rewards: {
    perMinute: number;
    perKill: (enemy: any) => number;
    perMilestone: (minutes: number) => number;
  };
  milestones: EndlessMilestone[];
}

export interface EndlessMilestone {
  minute: number;
  name: string;
  description: string;
  reward: {
    type: 'gold' | 'power_up' | 'unlock';
    value: any;
  };
}

export class EndlessMode {
  private startTime: number = 0;
  private currentTime: number = 0;
  private isActive: boolean = false;
  private config: EndlessModeConfig;
  private completedMilestones: Set<number> = new Set();
  private score: number = 0;
  private kills: number = 0;

  constructor() {
    this.config = this.getDefaultConfig();
  }

  private getDefaultConfig(): EndlessModeConfig {
    return {
      startingDifficulty: 1,
      difficultyScaling: {
        enemyHealth: (time) => {
          // Zeit in Minuten
          const minutes = time / 60;
          // Exponentielles Wachstum mit Soft-Cap
          if (minutes < 10) {
            return 1 + minutes * 0.1; // +10% pro Minute
          } else if (minutes < 30) {
            return 2 + (minutes - 10) * 0.05; // +5% pro Minute
          } else {
            return 3 + (minutes - 30) * 0.02; // +2% pro Minute
          }
        },
        enemyDamage: (time) => {
          const minutes = time / 60;
          if (minutes < 10) {
            return 1 + minutes * 0.08; // +8% pro Minute
          } else if (minutes < 30) {
            return 1.8 + (minutes - 10) * 0.04;
          } else {
            return 2.6 + (minutes - 30) * 0.01;
          }
        },
        enemySpeed: (time) => {
          const minutes = time / 60;
          // Geschwindigkeit skaliert langsamer
          return 1 + Math.min(minutes * 0.005, 0.5); // Max +50%
        },
        spawnRate: (time) => {
          const minutes = time / 60;
          // Mehr Spawn-Rate bedeutet kürzere Intervalle
          // Also ist ein höherer Wert = mehr Feinde
          return Math.max(0.1, 1 - minutes * 0.01); // Wird schneller
        }
      },
      rewards: {
        perMinute: 100,
        perKill: (enemy) => {
          const baseGold = enemy.goldValue || 1;
          return Math.floor(baseGold * (1 + this.getTimeInMinutes() * 0.1));
        },
        perMilestone: (minutes) => minutes * 1000
      },
      milestones: [
        {
          minute: 5,
          name: 'Erste Prüfung',
          description: '5 Minuten überlebt!',
          reward: { type: 'gold', value: 500 }
        },
        {
          minute: 10,
          name: 'Veteran',
          description: '10 Minuten durchgehalten!',
          reward: { type: 'gold', value: 1000 }
        },
        {
          minute: 15,
          name: 'Ausdauerkämpfer',
          description: '15 Minuten Überlebenskampf!',
          reward: { type: 'gold', value: 2000 }
        },
        {
          minute: 20,
          name: 'Legendär',
          description: '20 Minuten - Du bist eine Legende!',
          reward: { type: 'gold', value: 3000 }
        },
        {
          minute: 30,
          name: 'Unsterblich',
          description: '30 Minuten! Bist du überhaupt noch menschlich?',
          reward: { type: 'gold', value: 5000 }
        },
        {
          minute: 45,
          name: 'Göttlich',
          description: '45 Minuten - Du bist ein Gott!',
          reward: { type: 'gold', value: 10000 }
        },
        {
          minute: 60,
          name: 'Transzendent',
          description: 'Eine ganze Stunde! Unglaublich!',
          reward: { type: 'unlock', value: 'endless_master_skin' }
        }
      ]
    };
  }

  public start(): void {
    this.isActive = true;
    this.startTime = Date.now();
    this.currentTime = 0;
    this.completedMilestones.clear();
    this.score = 0;
    this.kills = 0;
  }

  public stop(): void {
    this.isActive = false;
  }

  public update(dt: number): void {
    if (!this.isActive) return;

    this.currentTime += dt;
    this.checkMilestones();
  }

  private checkMilestones(): void {
    const minutes = this.getTimeInMinutes();

    this.config.milestones.forEach(milestone => {
      if (minutes >= milestone.minute && !this.completedMilestones.has(milestone.minute)) {
        this.completedMilestones.add(milestone.minute);
        this.onMilestoneReached(milestone);
      }
    });
  }

  private onMilestoneReached(milestone: EndlessMilestone): void {
    console.log(`🏆 Milestone reached: ${milestone.name}`);
    // Hier könnte ein Event gefeuert werden für UI-Benachrichtigungen
    window.dispatchEvent(new CustomEvent('endless_milestone', { 
      detail: milestone 
    }));
  }

  public getTimeInMinutes(): number {
    return this.currentTime / 60;
  }

  public getTimeInSeconds(): number {
    return this.currentTime;
  }

  public getFormattedTime(): string {
    const totalSeconds = Math.floor(this.currentTime);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  public getDifficultyMultipliers(): {
    health: number;
    damage: number;
    speed: number;
    spawnRate: number;
  } {
    return {
      health: this.config.difficultyScaling.enemyHealth(this.currentTime),
      damage: this.config.difficultyScaling.enemyDamage(this.currentTime),
      speed: this.config.difficultyScaling.enemySpeed(this.currentTime),
      spawnRate: this.config.difficultyScaling.spawnRate(this.currentTime)
    };
  }

  public addKill(enemy: any): void {
    this.kills++;
    const reward = this.config.rewards.perKill(enemy);
    this.score += reward;
  }

  public getScore(): number {
    return this.score;
  }

  public getKills(): number {
    return this.kills;
  }

  public getStats(): {
    time: string;
    kills: number;
    score: number;
    difficulty: string;
    milestonesReached: number;
  } {
    const difficulty = this.getDifficultyLevel();
    
    return {
      time: this.getFormattedTime(),
      kills: this.kills,
      score: this.score,
      difficulty,
      milestonesReached: this.completedMilestones.size
    };
  }

  private getDifficultyLevel(): string {
    const minutes = this.getTimeInMinutes();
    
    if (minutes < 5) return 'Einfach';
    if (minutes < 10) return 'Normal';
    if (minutes < 15) return 'Schwer';
    if (minutes < 20) return 'Sehr Schwer';
    if (minutes < 30) return 'Extrem';
    if (minutes < 45) return 'Alptraum';
    if (minutes < 60) return 'Unmöglich';
    return 'Transzendent';
  }

  public isActive(): boolean {
    return this.isActive;
  }

  public getNextMilestone(): EndlessMilestone | null {
    const minutes = this.getTimeInMinutes();
    
    for (const milestone of this.config.milestones) {
      if (minutes < milestone.minute) {
        return milestone;
      }
    }
    
    return null;
  }

  public getProgressToNextMilestone(): number {
    const nextMilestone = this.getNextMilestone();
    if (!nextMilestone) return 1;

    // Find previous milestone
    let prevMinute = 0;
    for (const milestone of this.config.milestones) {
      if (milestone.minute < nextMilestone.minute && milestone.minute > prevMinute) {
        prevMinute = milestone.minute;
      }
    }

    const minutes = this.getTimeInMinutes();
    const progress = (minutes - prevMinute) / (nextMilestone.minute - prevMinute);
    return Math.min(1, Math.max(0, progress));
  }

  public reset(): void {
    this.startTime = 0;
    this.currentTime = 0;
    this.isActive = false;
    this.completedMilestones.clear();
    this.score = 0;
    this.kills = 0;
  }

  // Leaderboard support
  public getFinalScore(): {
    time: number;
    kills: number;
    score: number;
    difficulty: number;
    totalScore: number;
  } {
    const timeBonus = Math.floor(this.currentTime * 10);
    const killBonus = this.kills * 100;
    const difficultyBonus = Math.floor(this.getTimeInMinutes() * 500);
    
    return {
      time: this.currentTime,
      kills: this.kills,
      score: this.score,
      difficulty: difficultyBonus,
      totalScore: this.score + timeBonus + killBonus + difficultyBonus
    };
  }
}

// Endless Mode UI Helper
export class EndlessModeUI {
  private endlessMode: EndlessMode;
  private container: HTMLDivElement | null = null;

  constructor(endlessMode: EndlessMode) {
    this.endlessMode = endlessMode;
  }

  public show(): void {
    if (this.container) return;

    this.container = document.createElement('div');
    this.container.id = 'endless-mode-ui';
    this.container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 20px;
      border-radius: 10px;
      border: 2px solid #4a9eff;
      font-family: monospace;
      min-width: 250px;
      z-index: 100;
    `;

    document.body.appendChild(this.container);
    this.update();
  }

  public hide(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }

  public update(): void {
    if (!this.container) return;

    const stats = this.endlessMode.getStats();
    const multipliers = this.endlessMode.getDifficultyMultipliers();
    const nextMilestone = this.endlessMode.getNextMilestone();
    const progress = this.endlessMode.getProgressToNextMilestone();

    this.container.innerHTML = `
      <h3 style="margin: 0 0 15px 0; color: #4a9eff; text-align: center;">
        ⏱️ ENDLESS MODE
      </h3>
      
      <div style="margin-bottom: 10px;">
        <strong>Time:</strong> ${stats.time}
      </div>
      
      <div style="margin-bottom: 10px;">
        <strong>Kills:</strong> ${stats.kills}
      </div>
      
      <div style="margin-bottom: 10px;">
        <strong>Score:</strong> ${stats.score}
      </div>
      
      <div style="margin-bottom: 15px;">
        <strong>Difficulty:</strong> <span style="color: #ff4a4a;">${stats.difficulty}</span>
      </div>
      
      <div style="border-top: 1px solid #4a9eff; padding-top: 10px; margin-bottom: 10px;">
        <strong>Multipliers:</strong>
        <div style="font-size: 12px; margin-top: 5px;">
          HP: ${multipliers.health.toFixed(2)}x<br>
          DMG: ${multipliers.damage.toFixed(2)}x<br>
          Speed: ${multipliers.speed.toFixed(2)}x
        </div>
      </div>
      
      ${nextMilestone ? `
        <div style="border-top: 1px solid #4a9eff; padding-top: 10px;">
          <strong>Next Milestone:</strong>
          <div style="font-size: 12px; margin: 5px 0;">${nextMilestone.name}</div>
          <div style="background: rgba(255, 255, 255, 0.1); height: 10px; border-radius: 5px; overflow: hidden;">
            <div style="background: #4a9eff; height: 100%; width: ${progress * 100}%; transition: width 0.3s ease;"></div>
          </div>
          <div style="font-size: 11px; margin-top: 3px; color: #aaa;">
            ${nextMilestone.minute} min (${Math.floor(progress * 100)}%)
          </div>
        </div>
      ` : `
        <div style="border-top: 1px solid #4a9eff; padding-top: 10px; text-align: center;">
          <strong style="color: #ffd700;">🏆 ALL MILESTONES COMPLETE!</strong>
        </div>
      `}
    `;
  }
}

