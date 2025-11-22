import { createCharacter } from '../entities/Character';
import { Vector2 } from '../core/Vector2';

export interface CharacterData {
  id: string;
  name: string;
  description: string;
  stats: {
    health: string;
    damage: string;
    fireRate: string;
    moveSpeed: string;
  };
  difficulty: 'Easy' | 'Medium' | 'Hard';
  color: string;
  abilities?: string[];
  playstyle?: string;
}

export class CharacterSelect {
  private selectedIndex: number = 0;
  private isVisible: boolean = true;
  private onSelectCallback?: (characterType: string) => void;

  private characters: CharacterData[] = [
    {
      id: 'soldier',
      name: 'Soldatin Sarah',
      description: 'Ausgeglichene Kämpferin mit taktischem Fokus',
      stats: {
        health: '★★★☆☆',
        damage: '★★★☆☆',
        fireRate: '★★★☆☆',
        moveSpeed: '★★★☆☆'
      },
      difficulty: 'Easy',
      color: '#4a9eff',
      abilities: ['• Standard Shot', '• Tactical Dash (SPACE)', '• Shield Barrier (E)'],
      playstyle: 'Ausgeglichen, perfekt für Einsteiger. Gute Balance zwischen Angriff und Verteidigung.'
    },
    {
      id: 'engineer',
      name: 'Techniker Tom',
      description: 'Technik-Experte mit Drohnen-Unterstützung',
      stats: {
        health: '★★★☆☆',
        damage: '★★☆☆☆',
        fireRate: '★★★★☆',
        moveSpeed: '★★☆☆☆'
      },
      difficulty: 'Medium',
      color: '#ff9d4a',
      abilities: ['• Turret Deployment (Q)', '• Drone Support (E)', '• EMP Blast (R)'],
      playstyle: 'Technisch anspruchsvoll. Setzt auf automatische Geschütze und Unterstützung.'
    },
    {
      id: 'ninja',
      name: 'Ninja Nora',
      description: 'Schnelle Assassine mit mehrfachen Dashes',
      stats: {
        health: '★★☆☆☆',
        damage: '★★★☆☆',
        fireRate: '★★★★☆',
        moveSpeed: '★★★★★'
      },
      difficulty: 'Hard',
      color: '#a64aff',
      abilities: ['• Shadow Strike (Q)', '• Triple Dash (SPACE)', '• Smoke Bomb (E)'],
      playstyle: 'Hochmobil aber fragil. Erfordert präzise Ausweichmanöver und gutes Timing.'
    },
    {
      id: 'berserker',
      name: 'Berserker Bob',
      description: 'Nahkampf-Spezialist mit Blutrausch',
      stats: {
        health: '★★★★☆',
        damage: '★★★★★',
        fireRate: '★★☆☆☆',
        moveSpeed: '★★☆☆☆'
      },
      difficulty: 'Medium',
      color: '#ff4a4a',
      abilities: ['• Berserker Rage (Q)', '• Charge (SPACE)', '• War Cry (R)'],
      playstyle: 'Nahkampf-fokussiert mit hohem Risiko und hoher Belohnung. Wird stärker bei niedrigem Leben.'
    }
  ];

  constructor() {
    this.createUI();
    this.attachEventListeners();
  }

  private renderBar(value: number, max: number): string {
    const percentage = Math.max(0, Math.min(100, (value / max) * 100));
    const filled = Math.max(0, Math.min(5, Math.round(percentage / 20))); // 5 blocks, clamped to 0-5
    return '█'.repeat(filled) + '░'.repeat(5 - filled);
  }

  private getActualStats(charId: string): { health: number; damage: number; fireRate: number; speed: number } {
    // Use fallback values directly instead of trying to create character
    // (createCharacter may not work properly in this context)
    const stats: Record<string, any> = {
      'soldier': { health: 60, damage: 15, fireRate: 1.0, speed: 200 },
      'engineer': { health: 60, damage: 12, fireRate: 1.2, speed: 180 },
      'ninja': { health: 40, damage: 15, fireRate: 1.2, speed: 250 },
      'berserker': { health: 80, damage: 25, fireRate: 0.8, speed: 180 }
    };
    
    return stats[charId] || { health: 60, damage: 15, fireRate: 1.0, speed: 200 };
  }

  private createUI(): void {
    const container = document.createElement('div');
    container.id = 'character-select';
    container.innerHTML = `
      <div class="character-select-overlay">
        <div class="character-select-container">
          <h1 class="pixel-text-glow-blue">SELECT CHARACTER</h1>
          
          <div class="characters-grid">
            ${this.characters.map((char, index) => {
              const actualStats = this.getActualStats(char.id);
              return `
              <div class="character-card ${index === 0 ? 'selected' : ''}" data-index="${index}">
                <div class="character-portrait" style="background: ${char.color};">
                  <div class="character-icon pixel-text-outline">${char.name.charAt(0)}</div>
                </div>
                
                <h2 class="pixel-text-shadow">${char.name}</h2>
                <p class="character-description pixel-text-shadow">${char.description}</p>
                
                <div class="character-stats">
                  <div class="stat">
                    <span>HEALTH:</span>
                    <span>${this.renderBar(actualStats.health || 60, 100)} ${actualStats.health || 60}</span>
                  </div>
                  <div class="stat">
                    <span>DAMAGE:</span>
                    <span>${this.renderBar(actualStats.damage || 15, 30)} ${actualStats.damage || 15}</span>
                  </div>
                  <div class="stat">
                    <span>FIRE RATE:</span>
                    <span>${this.renderBar(actualStats.fireRate || 1, 2)} ${(actualStats.fireRate || 1).toFixed(1)}/s</span>
                  </div>
                  <div class="stat">
                    <span>SPEED:</span>
                    <span>${this.renderBar(actualStats.speed || 200, 300)} ${actualStats.speed || 200}</span>
                  </div>
                </div>
                
                ${char.abilities ? `
                  <div class="character-abilities" style="margin-top: 12px; text-align: left; background: var(--pixel-gray-darker); padding: 10px; border: 2px solid var(--pixel-gray);">
                    <div style="font-size: 16px; color: var(--pixel-cyan); margin-bottom: 4px;">ABILITIES:</div>
                    ${char.abilities.map(ability => `<div style="font-size: 14px; margin: 2px 0; color: var(--pixel-gray-lighter);">${ability}</div>`).join('')}
                  </div>
                ` : ''}
                
                ${char.playstyle ? `
                  <div class="character-playstyle" style="margin-top: 12px; padding: 10px; background: var(--pixel-gray-darker); border: 2px solid var(--pixel-gray);">
                    <div style="font-size: 14px; line-height: 1.4; color: var(--pixel-gray-lighter);">${char.playstyle}</div>
                  </div>
                ` : ''}
                
                <div class="character-difficulty difficulty-${char.difficulty.toLowerCase()}" style="margin-top: 12px;">
                  ${char.difficulty.toUpperCase()}
                </div>
              </div>
            `;
            }).join('')}
          </div>
          
          <div class="character-controls">
            <div class="controls-hint pixel-text-shadow">
              <span>CLICK CHARACTER TO START  |  ARROWS: NAVIGATE  |  ENTER: CONFIRM</span>
            </div>
            <button id="select-character-btn" class="select-btn pixel-btn pixel-btn-primary pixel-pulse">START GAME</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(container);
    this.addStyles();
  }

  private addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      #character-select {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 1000;
      }

      .character-select-overlay {
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.97);
        display: flex;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.4s ease-out;
      }

      .character-select-container {
        max-width: 1200px;
        width: 90%;
        padding: 40px;
        color: var(--pixel-white);
        text-align: center;
        animation: pixelSlideRight 0.3s steps(3);
        font-family: 'VT323', monospace;
      }

      .character-select-container h1 {
        font-size: 56px;
        margin-bottom: 40px;
        letter-spacing: 3px;
      }

      .characters-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 30px;
        margin-bottom: 40px;
      }

      .character-card {
        background: var(--pixel-gray-dark);
        border: var(--pixel-border-width) solid var(--pixel-gray-light);
        padding: 25px;
        cursor: pointer;
        transition: none;
        position: relative;
        animation: pixelScaleIn 0.3s steps(4) backwards;
        box-shadow: 
          var(--pixel-border-width) var(--pixel-border-width) 0 var(--pixel-black),
          inset 2px 2px 0 var(--pixel-gray),
          inset -2px -2px 0 var(--pixel-black);
      }
      
      .character-card:nth-child(1) { animation-delay: 100ms; }
      .character-card:nth-child(2) { animation-delay: 150ms; }
      .character-card:nth-child(3) { animation-delay: 200ms; }
      .character-card:nth-child(4) { animation-delay: 250ms; }

      .character-card:hover {
        transform: translate(2px, 2px);
        border-color: var(--pixel-cyan);
        box-shadow: 
          2px 2px 0 var(--pixel-black),
          inset 2px 2px 0 var(--pixel-gray),
          inset -2px -2px 0 var(--pixel-black);
      }

      .character-card.selected {
        border-color: var(--pixel-cyan);
        animation: pixelColorPulse 2s steps(1) infinite;
        box-shadow: 
          var(--pixel-border-width) var(--pixel-border-width) 0 var(--pixel-black),
          inset 2px 2px 0 var(--pixel-gray),
          inset -2px -2px 0 var(--pixel-black);
      }

      .character-portrait {
        width: 120px;
        height: 120px;
        margin: 0 auto 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: var(--pixel-border-width) solid var(--pixel-black);
        box-shadow: 
          inset 2px 2px 0 rgba(255, 255, 255, 0.3),
          inset -2px -2px 0 rgba(0, 0, 0, 0.5);
      }

      .character-icon {
        font-size: 72px;
        color: var(--pixel-white);
      }

      .character-card h2 {
        font-size: 28px;
        margin-bottom: 10px;
        color: var(--pixel-white);
      }

      .character-description {
        font-size: 16px;
        color: var(--pixel-gray-lighter);
        margin-bottom: 20px;
        line-height: 1.4;
        min-height: 70px;
      }

      .character-stats {
        background: var(--pixel-gray-darker);
        border: 2px solid var(--pixel-gray);
        padding: 12px;
        margin-bottom: 15px;
        box-shadow: inset 2px 2px 0 var(--pixel-black);
      }

      .stat {
        display: flex;
        justify-content: space-between;
        margin-bottom: 6px;
        font-size: 16px;
      }

      .stat:last-child {
        margin-bottom: 0;
      }

      .stat span:first-child {
        color: var(--pixel-gray-lighter);
      }

      .stat span:last-child {
        color: var(--pixel-yellow);
      }

      .character-difficulty {
        display: inline-block;
        padding: 6px 16px;
        font-size: 14px;
        border: 2px solid;
        background: var(--pixel-gray-dark);
      }

      .difficulty-easy {
        border-color: var(--pixel-green);
        color: var(--pixel-green);
      }

      .difficulty-medium {
        border-color: var(--pixel-yellow);
        color: var(--pixel-yellow);
      }

      .difficulty-hard {
        border-color: var(--pixel-red);
        color: var(--pixel-red);
      }

      .character-controls {
        margin-top: 40px;
      }

      .controls-hint {
        margin-bottom: 20px;
        color: var(--pixel-gray-lighter);
        font-size: 18px;
      }

      .select-btn {
        padding: 16px 48px;
        font-size: 24px;
        letter-spacing: 2px;
        animation: pixelScaleIn 0.3s steps(4) backwards;
        animation-delay: 400ms;
      }

      .character-select-overlay.closing {
        animation: pixelFadeIn 0.2s steps(2) reverse forwards;
      }
    `;
    document.head.appendChild(style);
  }

  private attachEventListeners(): void {
    // Klick auf Charakterkarten
    const cards = document.querySelectorAll('.character-card');
    cards.forEach((card, index) => {
      // Einfacher Klick zum sofortigen Auswählen und Starten
      card.addEventListener('click', () => {
        this.selectCharacter(index);
        this.confirmSelection();
      });
    });

    // Select Button
    const selectBtn = document.getElementById('select-character-btn');
    selectBtn?.addEventListener('click', () => {
      this.confirmSelection();
    });

    // Tastatur-Steuerung
    document.addEventListener('keydown', (e) => {
      if (!this.isVisible) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.selectCharacter((this.selectedIndex - 1 + this.characters.length) % this.characters.length);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.selectCharacter((this.selectedIndex + 1) % this.characters.length);
      } else if (e.key === 'Enter') {
        this.confirmSelection();
      }
    });
  }

  private selectCharacter(index: number): void {
    this.selectedIndex = index;

    // Update UI
    const cards = document.querySelectorAll('.character-card');
    cards.forEach((card, i) => {
      if (i === index) {
        card.classList.add('selected');
      } else {
        card.classList.remove('selected');
      }
    });
  }

  private confirmSelection(): void {
    const selectedChar = this.characters[this.selectedIndex];
    this.hide();
    
    if (this.onSelectCallback) {
      this.onSelectCallback(selectedChar.id);
    }
  }

  public onSelect(callback: (characterType: string) => void): void {
    this.onSelectCallback = callback;
  }

  public show(): void {
    const element = document.getElementById('character-select');
    if (element) {
      element.style.display = 'block';
      this.isVisible = true;
    }
  }

  public hide(): void {
    const overlay = document.querySelector('.character-select-overlay') as HTMLElement;
    if (overlay) {
      overlay.classList.add('closing');
      
      // Add particle burst effect on selection
      const selectedCard = document.querySelector('.character-card.selected');
      if (selectedCard) {
        const rect = selectedCard.getBoundingClientRect();
        this.createSelectionBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
      
      setTimeout(() => {
        const element = document.getElementById('character-select');
        if (element) {
          element.style.display = 'none';
          this.isVisible = false;
        }
      }, 300);
    }
  }
  
  private createSelectionBurst(x: number, y: number): void {
    const burstContainer = document.createElement('div');
    burstContainer.style.cssText = `
      position: fixed;
      top: ${y}px;
      left: ${x}px;
      width: 0;
      height: 0;
      pointer-events: none;
      z-index: 10000;
    `;
    document.body.appendChild(burstContainer);
    
    // Create burst particles
    for (let i = 0; i < 30; i++) {
      const particle = document.createElement('div');
      const angle = (Math.PI * 2 / 30) * i;
      const velocity = 200 + Math.random() * 100;
      const tx = Math.cos(angle) * velocity;
      const ty = Math.sin(angle) * velocity;
      
      particle.style.cssText = `
        position: absolute;
        width: 8px;
        height: 8px;
        background: ${['#4a9eff', '#51cf66', '#ffd700', '#ff6b6b'][Math.floor(Math.random() * 4)]};
        border-radius: 50%;
        box-shadow: 0 0 10px currentColor;
        animation: burstParticle 0.6s ease-out forwards;
        transform: translate(${tx}px, ${ty}px) scale(0);
        opacity: 1;
      `;
      burstContainer.appendChild(particle);
    }
    
    setTimeout(() => burstContainer.remove(), 600);
  }

  public destroy(): void {
    const overlay = document.querySelector('.character-select-overlay') as HTMLElement;
    if (overlay) {
      overlay.classList.add('closing');
      setTimeout(() => {
        const element = document.getElementById('character-select');
        if (element) {
          element.remove();
        }
      }, 300);
    } else {
      const element = document.getElementById('character-select');
      if (element) {
        element.remove();
      }
    }
  }
}

