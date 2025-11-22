export interface TutorialStep {
  id: string;
  trigger: 'game_start' | 'first_enemy' | 'first_kill' | 'first_pickup' | 'first_damage' | 'level_up' | 'wave_complete' | 'manual';
  title: string;
  message: string;
  position: 'top' | 'center' | 'bottom';
  highlight?: string; // CSS selector or game element
  pauseGame: boolean;
  completeCondition?: string;
  nextStep?: string;
}

export class TutorialSystem {
  private steps: Map<string, TutorialStep> = new Map();
  private completedSteps: Set<string> = new Set();
  private currentStep: TutorialStep | null = null;
  private isActive: boolean = false;
  private container: HTMLDivElement | null = null;
  private onCompleteCallback?: (stepId: string) => void;
  private onSkipCallback?: () => void;

  constructor() {
    this.initializeSteps();
    this.load();
  }

  private initializeSteps(): void {
    const stepDefinitions: TutorialStep[] = [
      {
        id: 'welcome',
        trigger: 'game_start',
        title: '🎮 Willkommen bei Mini Survivor!',
        message: 'Überlebe Wellen von Feinden und werde stärker! Lass uns die Grundlagen lernen.',
        position: 'center',
        pauseGame: true
      },
      {
        id: 'movement',
        trigger: 'manual',
        title: '🏃 Bewegung',
        message: 'Bewege dich mit WASD oder den Pfeiltasten. Versuche dich zu bewegen!',
        position: 'bottom',
        pauseGame: true,
        completeCondition: 'player_moved',
        highlight: 'player'
      },
      {
        id: 'auto_aim',
        trigger: 'first_enemy',
        title: '🎯 Automatisches Zielen',
        message: 'Dein Charakter zielt und schießt automatisch auf den nächsten Feind. Du musst nur ausweichen!',
        position: 'top',
        pauseGame: false,
        highlight: 'nearest_enemy'
      },
      {
        id: 'first_kill',
        trigger: 'first_kill',
        title: '💀 Erster Kill!',
        message: 'Gut gemacht! Feinde lassen XP (blau) und Gold (gelb) fallen.',
        position: 'top',
        pauseGame: false
      },
      {
        id: 'pickups',
        trigger: 'first_pickup',
        title: '✨ Belohnungen sammeln',
        message: 'Sammle XP ein um aufzusteigen und Gold für permanente Upgrades!',
        position: 'bottom',
        pauseGame: false,
        highlight: 'pickup'
      },
      {
        id: 'abilities',
        trigger: 'manual',
        title: '⚡ Fähigkeiten',
        message: 'Nutze Fähigkeiten mit Q, E, R, F und Space. Diese haben Cooldowns, also setze sie weise ein!',
        position: 'center',
        pauseGame: true
      },
      {
        id: 'weapons',
        trigger: 'manual',
        title: '🔫 Waffen wechseln',
        message: 'Drücke 1-5 um zwischen verschiedenen Waffen zu wechseln. Jede hat einzigartige Eigenschaften!',
        position: 'center',
        pauseGame: true
      },
      {
        id: 'level_up',
        trigger: 'level_up',
        title: '📈 Level Up!',
        message: 'Du bist aufgestiegen! Wähle ein Upgrade um stärker zu werden.',
        position: 'center',
        pauseGame: false
      },
      {
        id: 'wave_complete',
        trigger: 'wave_complete',
        title: '🌊 Welle abgeschlossen!',
        message: 'Du hast eine Welle überlebt! Die Feinde werden stärker, aber du auch.',
        position: 'top',
        pauseGame: false
      },
      {
        id: 'boss_warning',
        trigger: 'manual',
        title: '👑 Boss-Warnung!',
        message: 'Ein mächtiger Boss erscheint! Diese haben mehrere Phasen und spezielle Angriffe. Sei vorsichtig!',
        position: 'center',
        pauseGame: true
      },
      {
        id: 'meta_progression',
        trigger: 'manual',
        title: '💎 Meta-Progression',
        message: 'Nach jedem Tod behältst du dein Gold. Nutze es für permanente Upgrades im Hauptmenü!',
        position: 'center',
        pauseGame: true
      }
    ];

    stepDefinitions.forEach(step => {
      this.steps.set(step.id, step);
    });
  }

  public start(): void {
    if (!this.shouldShowTutorial()) return;
    
    this.isActive = true;
    this.showStep('welcome');
  }

  public trigger(triggerType: string): void {
    if (!this.isActive) return;

    // Finde nächsten nicht abgeschlossenen Schritt mit diesem Trigger
    this.steps.forEach((step, id) => {
      if (step.trigger === triggerType && !this.completedSteps.has(id)) {
        this.showStep(id);
      }
    });
  }

  public showStep(stepId: string): void {
    const step = this.steps.get(stepId);
    if (!step || this.completedSteps.has(stepId)) return;

    this.currentStep = step;
    this.createStepUI(step);

    if (step.pauseGame) {
      // Signal an Spiel zum Pausieren
      this.emit('pause', true);
    }
  }

  public completeCurrentStep(): void {
    if (!this.currentStep) return;

    this.completedSteps.add(this.currentStep.id);
    this.save();

    if (this.onCompleteCallback) {
      this.onCompleteCallback(this.currentStep.id);
    }

    // Entferne UI
    this.removeStepUI();

    // Unpause
    if (this.currentStep.pauseGame) {
      this.emit('pause', false);
    }

    // Zeige nächsten Schritt
    if (this.currentStep.nextStep) {
      this.showStep(this.currentStep.nextStep);
    }

    this.currentStep = null;
  }

  public skip(): void {
    this.isActive = false;
    this.completedSteps.clear();
    
    // Markiere alle Schritte als abgeschlossen
    this.steps.forEach((_, id) => {
      this.completedSteps.add(id);
    });
    
    this.save();
    this.removeStepUI();

    if (this.onSkipCallback) {
      this.onSkipCallback();
    }

    this.emit('pause', false);
  }

  private createStepUI(step: TutorialStep): void {
    // Entferne alte UI
    this.removeStepUI();

    this.container = document.createElement('div');
    this.container.className = `tutorial-overlay tutorial-${step.position}`;
    
    // Calculate progress
    const stepIds = Array.from(this.steps.keys());
    const currentIndex = stepIds.indexOf(step.id) + 1;
    const totalSteps = this.steps.size;
    
    this.container.innerHTML = `
      <div class="tutorial-content">
        <div class="tutorial-progress" style="font-size: 14px; opacity: 0.8; margin-bottom: 8px; text-align: center; color: #4a9eff;">
          TUTORIAL [${currentIndex}/${totalSteps}]
        </div>
        <h2 class="tutorial-title">${step.title}</h2>
        <p class="tutorial-message">${step.message}</p>
        <div class="tutorial-buttons">
          ${step.pauseGame ? `
            <button class="tutorial-btn tutorial-continue">Weiter</button>
          ` : ''}
          <button class="tutorial-btn tutorial-skip">Tutorial überspringen</button>
        </div>
      </div>
      ${step.pauseGame ? '<div class="tutorial-backdrop"></div>' : ''}
    `;

    document.body.appendChild(this.container);
    this.addTutorialStyles();

    // Event Listeners
    const continueBtn = this.container.querySelector('.tutorial-continue');
    continueBtn?.addEventListener('click', () => this.completeCurrentStep());

    const skipBtn = this.container.querySelector('.tutorial-skip');
    skipBtn?.addEventListener('click', () => {
      if (confirm('Möchtest du das Tutorial wirklich überspringen?')) {
        this.skip();
      }
    });
  }

  private removeStepUI(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }

  private addTutorialStyles(): void {
    if (document.getElementById('tutorial-styles')) return;

    const style = document.createElement('style');
    style.id = 'tutorial-styles';
    style.textContent = `
      .tutorial-overlay {
        position: fixed;
        left: 0;
        right: 0;
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.3s ease;
      }

      .tutorial-overlay.tutorial-top {
        top: 20px;
      }

      .tutorial-overlay.tutorial-center {
        top: 0;
        bottom: 0;
      }

      .tutorial-overlay.tutorial-bottom {
        bottom: 20px;
      }

      .tutorial-backdrop {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        z-index: -1;
      }

      .tutorial-content {
        background: linear-gradient(135deg, #1a1a2e, #16213e);
        border: 3px solid #4a9eff;
        border-radius: 15px;
        padding: 30px;
        max-width: 500px;
        box-shadow: 0 10px 40px rgba(74, 158, 255, 0.5);
        animation: scaleIn 0.3s ease;
      }

      .tutorial-title {
        margin: 0 0 15px 0;
        color: #4a9eff;
        font-size: 24px;
        text-align: center;
        text-shadow: 0 0 10px rgba(74, 158, 255, 0.5);
      }

      .tutorial-message {
        margin: 0 0 20px 0;
        color: #fff;
        font-size: 16px;
        line-height: 1.6;
        text-align: center;
      }

      .tutorial-buttons {
        display: flex;
        gap: 10px;
        justify-content: center;
      }

      .tutorial-btn {
        padding: 12px 24px;
        border: none;
        border-radius: 8px;
        font-size: 14px;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
      }

      .tutorial-continue {
        background: linear-gradient(135deg, #4a9eff, #357abd);
        color: white;
      }

      .tutorial-continue:hover {
        transform: scale(1.05);
        box-shadow: 0 5px 15px rgba(74, 158, 255, 0.5);
      }

      .tutorial-skip {
        background: rgba(255, 255, 255, 0.1);
        color: #aaa;
        border: 1px solid rgba(255, 255, 255, 0.2);
      }

      .tutorial-skip:hover {
        background: rgba(255, 255, 255, 0.2);
        color: #fff;
      }

      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes scaleIn {
        from {
          transform: scale(0.8);
          opacity: 0;
        }
        to {
          transform: scale(1);
          opacity: 1;
        }
      }
    `;
    document.head.appendChild(style);
  }

  private shouldShowTutorial(): boolean {
    // Zeige Tutorial nur beim ersten Mal
    return !localStorage.getItem('tutorial_completed');
  }

  public onComplete(callback: (stepId: string) => void): void {
    this.onCompleteCallback = callback;
  }

  public onSkip(callback: () => void): void {
    this.onSkipCallback = callback;
  }

  private emit(event: string, data: any): void {
    window.dispatchEvent(new CustomEvent(`tutorial_${event}`, { detail: data }));
  }

  public isStepCompleted(stepId: string): boolean {
    return this.completedSteps.has(stepId);
  }

  public getCurrentStep(): TutorialStep | null {
    return this.currentStep;
  }

  public getProgress(): number {
    const total = this.steps.size;
    const completed = this.completedSteps.size;
    return total > 0 ? completed / total : 0;
  }

  private save(): void {
    const data = {
      completed: Array.from(this.completedSteps),
      tutorialCompleted: this.completedSteps.size === this.steps.size
    };
    localStorage.setItem('tutorial', JSON.stringify(data));
    
    if (data.tutorialCompleted) {
      localStorage.setItem('tutorial_completed', 'true');
    }
  }

  private load(): void {
    const saved = localStorage.getItem('tutorial');
    if (saved) {
      const data = JSON.parse(saved);
      this.completedSteps = new Set(data.completed || []);
    }
  }

  public reset(): void {
    this.completedSteps.clear();
    localStorage.removeItem('tutorial');
    localStorage.removeItem('tutorial_completed');
    this.save();
  }
}
