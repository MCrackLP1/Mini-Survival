import type { Achievement } from '../systems/AchievementSystem';

export class AchievementNotification {
  private container: HTMLDivElement;
  private queue: Achievement[] = [];
  private isShowing: boolean = false;

  constructor() {
    this.container = this.createContainer();
    this.addStyles();
  }

  private createContainer(): HTMLDivElement {
    const container = document.createElement('div');
    container.id = 'achievement-notifications';
    document.body.appendChild(container);
    return container;
  }

  private addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      #achievement-notifications {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        pointer-events: none;
        font-family: 'VT323', monospace;
      }

      .achievement-notification {
        background: var(--pixel-yellow);
        border: var(--pixel-border-width) solid var(--pixel-yellow-light);
        padding: 16px;
        margin-bottom: 12px;
        min-width: 320px;
        box-shadow: 
          8px 8px 0 var(--pixel-black),
          inset 2px 2px 0 var(--pixel-yellow-light),
          inset -2px -2px 0 var(--pixel-yellow-dark);
        animation: pixelSlideLeft 0.3s steps(4), pixelPulse 0.4s steps(2) 0.3s;
        pointer-events: auto;
      }

      .achievement-notification.hiding {
        animation: pixelSlideLeft 0.3s steps(4) reverse forwards;
      }

      .achievement-header {
        display: flex;
        align-items: center;
        margin-bottom: 8px;
      }

      .achievement-icon {
        font-size: 48px;
        margin-right: 12px;
        text-shadow: 2px 2px 0 var(--pixel-black);
      }

      .achievement-title {
        font-size: 16px;
        color: var(--pixel-black);
        text-transform: uppercase;
        letter-spacing: 1px;
        text-shadow: 1px 1px 0 var(--pixel-yellow-light);
      }

      .achievement-name {
        font-size: 24px;
        color: var(--pixel-black);
        margin: 4px 0;
        text-shadow: 2px 2px 0 var(--pixel-yellow-light);
      }

      .achievement-description {
        font-size: 18px;
        color: var(--pixel-black);
        line-height: 1.3;
        opacity: 0.9;
      }

      .achievement-reward {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 2px solid var(--pixel-yellow-dark);
        font-size: 16px;
        color: var(--pixel-black);
      }

      .achievement-reward-icon {
        color: var(--pixel-black);
        margin-right: 4px;
      }

      .achievement-category {
        position: absolute;
        top: 8px;
        right: 8px;
        font-size: 14px;
        padding: 4px 10px;
        background: var(--pixel-yellow-dark);
        border: 2px solid var(--pixel-black);
        color: var(--pixel-white);
        text-transform: uppercase;
        text-shadow: 1px 1px 0 var(--pixel-black);
      }
    `;
    document.head.appendChild(style);
  }

  public show(achievement: Achievement): void {
    // Füge zur Queue hinzu
    this.queue.push(achievement);
    
    // Wenn gerade keine Notification angezeigt wird, starte
    if (!this.isShowing) {
      this.showNext();
    }
  }

  private async showNext(): Promise<void> {
    if (this.queue.length === 0) {
      this.isShowing = false;
      return;
    }

    this.isShowing = true;
    const achievement = this.queue.shift()!;

    // Erstelle Notification-Element
    const notification = this.createNotificationElement(achievement);
    this.container.appendChild(notification);

    // Spiele Sound ab (wenn verfügbar)
    this.playSound();

    // Zeige für 5 Sekunden
    await this.delay(5000);

    // Verstecke Animation
    notification.classList.add('hiding');
    await this.delay(500);

    // Entferne Element
    notification.remove();

    // Zeige nächste Notification
    this.showNext();
  }

  private createNotificationElement(achievement: Achievement): HTMLDivElement {
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';

    const rewardText = this.getRewardText(achievement.reward);

    notification.innerHTML = `
      <div class="achievement-category">${this.getCategoryName(achievement.category)}</div>
      <div class="achievement-header">
        <div class="achievement-icon">${achievement.icon}</div>
        <div>
          <div class="achievement-title">[ACHIEVEMENT UNLOCKED]</div>
        </div>
      </div>
      <div class="achievement-name">${achievement.name}</div>
      <div class="achievement-description">${achievement.description}</div>
      ${rewardText ? `
        <div class="achievement-reward">
          <span class="achievement-reward-icon">[+]</span>
          ${rewardText}
        </div>
      ` : ''}
    `;

    return notification;
  }

  private getRewardText(reward: any): string {
    switch (reward.type) {
      case 'gold':
        return `+${reward.amount} GOLD RECEIVED`;
      case 'character':
        return `NEW CHARACTER: ${reward.unlock}`;
      case 'weapon':
        return `NEW WEAPON: ${reward.unlock}`;
      case 'skin':
        return `NEW SKIN: ${reward.unlock}`;
      case 'title':
        return `NEW TITLE: "${reward.unlock}"`;
      default:
        return '';
    }
  }

  private getCategoryName(category: string): string {
    const names: Record<string, string> = {
      combat: 'COMBAT',
      survival: 'SURVIVAL',
      collection: 'COLLECT',
      special: 'SPECIAL'
    };
    return names[category] || category.toUpperCase();
  }

  private playSound(): void {
    // Placeholder für Sound
    // AudioManager.play('achievement_unlock');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
