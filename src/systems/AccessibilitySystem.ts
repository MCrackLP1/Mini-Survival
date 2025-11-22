export interface AccessibilityOptions {
  colorblindMode: 'off' | 'protanopia' | 'deuteranopia' | 'tritanopia';
  highContrast: boolean;
  reduceMotion: boolean;
  textSize: 'small' | 'medium' | 'large' | 'extra-large';
  enemyOutlines: boolean;
  pickupMagnet: boolean; // Auto-collect in larger radius
  autoAim: {
    enabled: boolean;
    strength: number; // 0-2, where 1 is normal
    predictive: boolean;
    priorityTargeting: 'nearest' | 'lowest_hp' | 'highest_threat';
  };
  difficulty: {
    damageReduction: number; // 0-50% less damage taken
    slowMotion: boolean; // Game runs at 75% speed
    extraLives: number; // Additional respawns per run
  };
  visualAssist: {
    damageIndicators: boolean; // Show damage direction
    dangerZones: boolean; // Highlight danger areas
    safeZones: boolean; // Show safe spots
    trajectoryLines: boolean; // Show projectile paths
  };
  audioAssist: {
    spatialAudio: boolean;
    enemyProximityWarning: boolean;
    bossWarning: boolean;
    pickupSound: boolean;
  };
}

export class AccessibilitySystem {
  private options: AccessibilityOptions;
  private colorblindFilters: Map<string, string>;

  constructor() {
    this.options = this.getDefaultOptions();
    this.colorblindFilters = new Map([
      ['protanopia', 'url(#protanopia-filter)'],
      ['deuteranopia', 'url(#deuteranopia-filter)'],
      ['tritanopia', 'url(#tritanopia-filter)']
    ]);
    
    this.load();
    this.apply();
  }

  private getDefaultOptions(): AccessibilityOptions {
    return {
      colorblindMode: 'off',
      highContrast: false,
      reduceMotion: false,
      textSize: 'medium',
      enemyOutlines: false,
      pickupMagnet: false,
      autoAim: {
        enabled: true,
        strength: 1,
        predictive: false,
        priorityTargeting: 'nearest'
      },
      difficulty: {
        damageReduction: 0,
        slowMotion: false,
        extraLives: 0
      },
      visualAssist: {
        damageIndicators: false,
        dangerZones: false,
        safeZones: false,
        trajectoryLines: false
      },
      audioAssist: {
        spatialAudio: true,
        enemyProximityWarning: false,
        bossWarning: true,
        pickupSound: true
      }
    };
  }

  public getOptions(): AccessibilityOptions {
    return { ...this.options };
  }

  public setOption<K extends keyof AccessibilityOptions>(
    key: K,
    value: AccessibilityOptions[K]
  ): void {
    this.options[key] = value;
    this.apply();
    this.save();
  }

  public setSubOption<K extends keyof AccessibilityOptions>(
    category: K,
    key: string,
    value: any
  ): void {
    if (typeof this.options[category] === 'object' && this.options[category] !== null) {
      (this.options[category] as any)[key] = value;
      this.apply();
      this.save();
    }
  }

  private apply(): void {
    this.applyColorblindFilter();
    this.applyHighContrast();
    this.applyReduceMotion();
    this.applyTextSize();
    this.createSVGFilters();
  }

  private applyColorblindFilter(): void {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    if (this.options.colorblindMode === 'off') {
      canvas.style.filter = '';
    } else {
      const filter = this.colorblindFilters.get(this.options.colorblindMode);
      if (filter) {
        canvas.style.filter = filter;
      }
    }
  }

  private applyHighContrast(): void {
    if (this.options.highContrast) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }

    // Add high contrast styles
    if (!document.getElementById('high-contrast-styles')) {
      const style = document.createElement('style');
      style.id = 'high-contrast-styles';
      style.textContent = `
        body.high-contrast {
          filter: contrast(1.5) brightness(1.1);
        }
        body.high-contrast .ui-element {
          border: 3px solid #fff !important;
          background: #000 !important;
        }
      `;
      document.head.appendChild(style);
    }
  }

  private applyReduceMotion(): void {
    if (this.options.reduceMotion) {
      document.body.classList.add('reduce-motion');
    } else {
      document.body.classList.remove('reduce-motion');
    }

    if (!document.getElementById('reduce-motion-styles')) {
      const style = document.createElement('style');
      style.id = 'reduce-motion-styles';
      style.textContent = `
        body.reduce-motion * {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      `;
      document.head.appendChild(style);
    }
  }

  private applyTextSize(): void {
    const root = document.documentElement;
    const sizes = {
      'small': '12px',
      'medium': '16px',
      'large': '20px',
      'extra-large': '24px'
    };
    
    root.style.fontSize = sizes[this.options.textSize];
  }

  private createSVGFilters(): void {
    // Check if filters already exist
    if (document.getElementById('colorblind-filters')) return;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'colorblind-filters';
    svg.style.position = 'absolute';
    svg.style.width = '0';
    svg.style.height = '0';
    
    svg.innerHTML = `
      <defs>
        <!-- Protanopia (Red-blind) -->
        <filter id="protanopia-filter">
          <feColorMatrix type="matrix" values="
            0.567, 0.433, 0,     0, 0
            0.558, 0.442, 0,     0, 0
            0,     0.242, 0.758, 0, 0
            0,     0,     0,     1, 0
          "/>
        </filter>
        
        <!-- Deuteranopia (Green-blind) -->
        <filter id="deuteranopia-filter">
          <feColorMatrix type="matrix" values="
            0.625, 0.375, 0,   0, 0
            0.7,   0.3,   0,   0, 0
            0,     0.3,   0.7, 0, 0
            0,     0,     0,   1, 0
          "/>
        </filter>
        
        <!-- Tritanopia (Blue-blind) -->
        <filter id="tritanopia-filter">
          <feColorMatrix type="matrix" values="
            0.95, 0.05,  0,     0, 0
            0,    0.433, 0.567, 0, 0
            0,    0.475, 0.525, 0, 0
            0,    0,     0,     1, 0
          "/>
        </filter>
      </defs>
    `;
    
    document.body.appendChild(svg);
  }

  // Gameplay assist methods
  public getPickupMagnetRadius(): number {
    return this.options.pickupMagnet ? 100 : 50; // Double radius
  }

  public getAutoAimStrength(): number {
    if (!this.options.autoAim.enabled) return 0;
    return this.options.autoAim.strength;
  }

  public shouldUsePredictiveAiming(): boolean {
    return this.options.autoAim.predictive;
  }

  public getTargetingPriority(): 'nearest' | 'lowest_hp' | 'highest_threat' {
    return this.options.autoAim.priorityTargeting;
  }

  public getDamageReduction(): number {
    return Math.min(0.5, this.options.difficulty.damageReduction / 100);
  }

  public getGameSpeedModifier(): number {
    return this.options.difficulty.slowMotion ? 0.75 : 1;
  }

  public getExtraLives(): number {
    return this.options.difficulty.extraLives;
  }

  public shouldShowEnemyOutlines(): boolean {
    return this.options.enemyOutlines;
  }

  public shouldShowDamageIndicators(): boolean {
    return this.options.visualAssist.damageIndicators;
  }

  public shouldShowDangerZones(): boolean {
    return this.options.visualAssist.dangerZones;
  }

  public shouldShowSafeZones(): boolean {
    return this.options.visualAssist.safeZones;
  }

  public shouldShowTrajectoryLines(): boolean {
    return this.options.visualAssist.trajectoryLines;
  }

  public shouldPlayProximityWarning(): boolean {
    return this.options.audioAssist.enemyProximityWarning;
  }

  public shouldPlayBossWarning(): boolean {
    return this.options.audioAssist.bossWarning;
  }

  // Visual helper methods
  public drawEnemyOutline(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number
  ): void {
    if (!this.options.enemyOutlines) return;

    ctx.save();
    ctx.strokeStyle = this.options.highContrast ? '#ff0' : '#f00';
    ctx.lineWidth = this.options.highContrast ? 4 : 2;
    ctx.beginPath();
    ctx.arc(x, y, radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  public drawDamageIndicator(
    ctx: CanvasRenderingContext2D,
    playerX: number,
    playerY: number,
    enemyX: number,
    enemyY: number
  ): void {
    if (!this.options.visualAssist.damageIndicators) return;

    ctx.save();
    
    // Calculate angle to enemy
    const dx = enemyX - playerX;
    const dy = enemyY - playerY;
    const angle = Math.atan2(dy, dx);
    
    // Draw arrow at edge of screen
    const distance = 100;
    const arrowX = playerX + Math.cos(angle) * distance;
    const arrowY = playerY + Math.sin(angle) * distance;
    
    ctx.translate(arrowX, arrowY);
    ctx.rotate(angle);
    
    ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    
    ctx.restore();
  }

  public drawDangerZone(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number
  ): void {
    if (!this.options.visualAssist.dangerZones) return;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
    ctx.lineWidth = 2;
    
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.restore();
  }

  public drawTrajectoryLine(
    ctx: CanvasRenderingContext2D,
    startX: number,
    startY: number,
    velocityX: number,
    velocityY: number,
    time: number = 1
  ): void {
    if (!this.options.visualAssist.trajectoryLines) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 0, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + velocityX * time, startY + velocityY * time);
    ctx.stroke();
    
    ctx.restore();
  }

  private save(): void {
    localStorage.setItem('accessibilityOptions', JSON.stringify(this.options));
  }

  private load(): void {
    const saved = localStorage.getItem('accessibilityOptions');
    if (saved) {
      try {
        const loaded = JSON.parse(saved);
        this.options = { ...this.options, ...loaded };
      } catch (e) {
        console.error('Failed to load accessibility options:', e);
      }
    }
  }

  public reset(): void {
    this.options = this.getDefaultOptions();
    this.apply();
    this.save();
  }
}

// Settings UI
export class AccessibilitySettingsUI {
  private accessibility: AccessibilitySystem;
  private container: HTMLDivElement | null = null;

  constructor(accessibility: AccessibilitySystem) {
    this.accessibility = accessibility;
  }

  public show(): void {
    if (this.container) {
      this.container.style.display = 'flex';
      return;
    }

    this.createUI();
  }

  public hide(): void {
    if (this.container) {
      this.container.style.display = 'none';
    }
  }

  private createUI(): void {
    this.container = document.createElement('div');
    this.container.className = 'accessibility-settings';
    
    const options = this.accessibility.getOptions();
    
    this.container.innerHTML = `
      <div class="settings-overlay">
        <div class="settings-container">
          <h2>♿ Barrierefreiheit</h2>
          
          <div class="settings-section">
            <h3>Visuelle Hilfen</h3>
            
            <label>
              Farbenblindheit-Modus:
              <select id="colorblind-mode">
                <option value="off">Aus</option>
                <option value="protanopia">Protanopie (Rotblind)</option>
                <option value="deuteranopia">Deuteranopie (Grünblind)</option>
                <option value="tritanopia">Tritanopie (Blaublind)</option>
              </select>
            </label>
            
            <label>
              <input type="checkbox" id="high-contrast" ${options.highContrast ? 'checked' : ''}>
              Hoher Kontrast
            </label>
            
            <label>
              <input type="checkbox" id="enemy-outlines" ${options.enemyOutlines ? 'checked' : ''}>
              Feind-Umrisse
            </label>
            
            <label>
              Textgröße:
              <select id="text-size">
                <option value="small">Klein</option>
                <option value="medium">Mittel</option>
                <option value="large">Groß</option>
                <option value="extra-large">Sehr Groß</option>
              </select>
            </label>
          </div>
          
          <div class="settings-section">
            <h3>Gameplay-Hilfen</h3>
            
            <label>
              <input type="checkbox" id="pickup-magnet" ${options.pickupMagnet ? 'checked' : ''}>
              Aufsammel-Magnet (2x Radius)
            </label>
            
            <label>
              Auto-Aim Stärke:
              <input type="range" id="autoaim-strength" min="0" max="2" step="0.1" value="${options.autoAim.strength}">
              <span id="autoaim-value">${options.autoAim.strength}</span>
            </label>
            
            <label>
              Schadensreduktion:
              <input type="range" id="damage-reduction" min="0" max="50" step="5" value="${options.difficulty.damageReduction}">
              <span id="damage-reduction-value">${options.difficulty.damageReduction}%</span>
            </label>
            
            <label>
              <input type="checkbox" id="slow-motion" ${options.difficulty.slowMotion ? 'checked' : ''}>
              Zeitlupe (75% Geschwindigkeit)
            </label>
          </div>
          
          <div class="settings-section">
            <h3>Bewegung & Animation</h3>
            
            <label>
              <input type="checkbox" id="reduce-motion" ${options.reduceMotion ? 'checked' : ''}>
              Bewegung reduzieren
            </label>
          </div>
          
          <button id="save-accessibility-settings" class="save-btn">Speichern</button>
          <button id="close-accessibility-settings" class="close-btn">Schließen</button>
        </div>
      </div>
    `;

    document.body.appendChild(this.container);
    this.addStyles();
    this.attachEventListeners();
  }

  private addStyles(): void {
    if (document.getElementById('accessibility-settings-styles')) return;

    const style = document.createElement('style');
    style.id = 'accessibility-settings-styles';
    style.textContent = `
      .accessibility-settings .settings-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
      }

      .accessibility-settings .settings-container {
        background: #1a1a2e;
        border: 3px solid #4a9eff;
        border-radius: 15px;
        padding: 30px;
        max-width: 600px;
        max-height: 90vh;
        overflow-y: auto;
        color: white;
      }

      .accessibility-settings h2 {
        color: #4a9eff;
        margin-bottom: 20px;
      }

      .accessibility-settings .settings-section {
        margin-bottom: 25px;
        padding-bottom: 15px;
        border-bottom: 1px solid rgba(74, 158, 255, 0.3);
      }

      .accessibility-settings h3 {
        color: #4a9eff;
        font-size: 18px;
        margin-bottom: 15px;
      }

      .accessibility-settings label {
        display: block;
        margin-bottom: 15px;
        font-size: 14px;
      }

      .accessibility-settings select,
      .accessibility-settings input[type="range"] {
        width: 100%;
        margin-top: 5px;
        padding: 8px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: white;
        border-radius: 5px;
      }

      .accessibility-settings button {
        padding: 12px 24px;
        margin: 10px 10px 0 0;
        border: none;
        border-radius: 8px;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
      }

      .accessibility-settings .save-btn {
        background: linear-gradient(135deg, #4a9eff, #357abd);
        color: white;
      }

      .accessibility-settings .close-btn {
        background: rgba(255, 255, 255, 0.1);
        color: #aaa;
      }
    `;
    document.head.appendChild(style);
  }

  private attachEventListeners(): void {
    // Save button
    document.getElementById('save-accessibility-settings')?.addEventListener('click', () => {
      this.saveSettings();
    });

    // Close button
    document.getElementById('close-accessibility-settings')?.addEventListener('click', () => {
      this.hide();
    });

    // Auto-aim strength slider
    const autoaimSlider = document.getElementById('autoaim-strength') as HTMLInputElement;
    autoaimSlider?.addEventListener('input', (e) => {
      const value = (e.target as HTMLInputElement).value;
      document.getElementById('autoaim-value')!.textContent = value;
    });

    // Damage reduction slider
    const damageSlider = document.getElementById('damage-reduction') as HTMLInputElement;
    damageSlider?.addEventListener('input', (e) => {
      const value = (e.target as HTMLInputElement).value;
      document.getElementById('damage-reduction-value')!.textContent = value + '%';
    });
  }

  private saveSettings(): void {
    // Collect all settings
    const colorblindMode = (document.getElementById('colorblind-mode') as HTMLSelectElement).value as any;
    const highContrast = (document.getElementById('high-contrast') as HTMLInputElement).checked;
    const enemyOutlines = (document.getElementById('enemy-outlines') as HTMLInputElement).checked;
    const textSize = (document.getElementById('text-size') as HTMLSelectElement).value as any;
    const pickupMagnet = (document.getElementById('pickup-magnet') as HTMLInputElement).checked;
    const autoaimStrength = parseFloat((document.getElementById('autoaim-strength') as HTMLInputElement).value);
    const damageReduction = parseInt((document.getElementById('damage-reduction') as HTMLInputElement).value);
    const slowMotion = (document.getElementById('slow-motion') as HTMLInputElement).checked;
    const reduceMotion = (document.getElementById('reduce-motion') as HTMLInputElement).checked;

    // Apply settings
    this.accessibility.setOption('colorblindMode', colorblindMode);
    this.accessibility.setOption('highContrast', highContrast);
    this.accessibility.setOption('enemyOutlines', enemyOutlines);
    this.accessibility.setOption('textSize', textSize);
    this.accessibility.setOption('pickupMagnet', pickupMagnet);
    this.accessibility.setOption('reduceMotion', reduceMotion);
    
    this.accessibility.setSubOption('autoAim', 'strength', autoaimStrength);
    this.accessibility.setSubOption('difficulty', 'damageReduction', damageReduction);
    this.accessibility.setSubOption('difficulty', 'slowMotion', slowMotion);

    alert('Einstellungen gespeichert!');
  }
}

