export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  particleQuality: 'low' | 'medium' | 'high';
  screenShake: boolean;
  damageNumbers: boolean;
  autoPause: boolean;
}

export class SettingsUI {
  private container: HTMLDivElement | null = null;
  private settings: GameSettings;
  
  constructor() {
    this.settings = this.loadSettings();
  }
  
  public show(): void {
    this.container = document.createElement('div');
    this.container.className = 'settings-overlay';
    this.container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.95);
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    
    this.container.innerHTML = `
      <div class="pixel-panel pixel-corner" style="padding: 40px; min-width: 600px;">
        <h2 class="pixel-text-glow-blue" style="font-size: 36px; margin-bottom: 24px; text-align: center;">
          EINSTELLUNGEN
        </h2>
        
        <!-- Audio Settings -->
        <div class="settings-section">
          <h3 class="pixel-text-glow-gold" style="font-size: 24px; margin-bottom: 12px;">AUDIO</h3>
          
          <div class="setting-item">
            <label>Musik-Lautstärke:</label>
            <input type="range" id="music-volume" min="0" max="100" value="${this.settings.musicVolume}" />
            <span id="music-volume-value">${this.settings.musicVolume}%</span>
          </div>
          
          <div class="setting-item">
            <label>Sound-Effekte:</label>
            <input type="range" id="sfx-volume" min="0" max="100" value="${this.settings.sfxVolume}" />
            <span id="sfx-volume-value">${this.settings.sfxVolume}%</span>
          </div>
        </div>
        
        <!-- Graphics Settings -->
        <div class="settings-section">
          <h3 class="pixel-text-glow-gold" style="font-size: 24px; margin: 20px 0 12px;">GRAFIK</h3>
          
          <div class="setting-item">
            <label>Partikel-Effekte:</label>
            <select id="particle-quality">
              <option value="low" ${this.settings.particleQuality === 'low' ? 'selected' : ''}>Niedrig</option>
              <option value="medium" ${this.settings.particleQuality === 'medium' ? 'selected' : ''}>Mittel</option>
              <option value="high" ${this.settings.particleQuality === 'high' ? 'selected' : ''}>Hoch</option>
            </select>
          </div>
          
          <div class="setting-item">
            <label>Screen Shake:</label>
            <input type="checkbox" id="screen-shake" ${this.settings.screenShake ? 'checked' : ''} />
          </div>
        </div>
        
        <!-- Gameplay Settings -->
        <div class="settings-section">
          <h3 class="pixel-text-glow-gold" style="font-size: 24px; margin: 20px 0 12px;">GAMEPLAY</h3>
          
          <div class="setting-item">
            <label>Damage Numbers:</label>
            <input type="checkbox" id="damage-numbers" ${this.settings.damageNumbers ? 'checked' : ''} />
          </div>
          
          <div class="setting-item">
            <label>Auto-Pause bei Tod:</label>
            <input type="checkbox" id="auto-pause" ${this.settings.autoPause ? 'checked' : ''} />
          </div>
        </div>
        
        <!-- Buttons -->
        <div style="display: flex; gap: 16px; justify-content: center; margin-top: 24px;">
          <button class="pixel-btn pixel-btn-success" id="save-settings">
            SPEICHERN
          </button>
          <button class="pixel-btn" id="cancel-settings">
            ABBRECHEN
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(this.container);
    
    this.attachEventListeners();
  }
  
  private attachEventListeners(): void {
    // Volume sliders
    const musicVolume = document.getElementById('music-volume') as HTMLInputElement;
    const musicVolumeValue = document.getElementById('music-volume-value');
    musicVolume?.addEventListener('input', () => {
      if (musicVolumeValue) {
        musicVolumeValue.textContent = `${musicVolume.value}%`;
      }
    });
    
    const sfxVolume = document.getElementById('sfx-volume') as HTMLInputElement;
    const sfxVolumeValue = document.getElementById('sfx-volume-value');
    sfxVolume?.addEventListener('input', () => {
      if (sfxVolumeValue) {
        sfxVolumeValue.textContent = `${sfxVolume.value}%`;
      }
    });
    
    // Save button
    document.getElementById('save-settings')?.addEventListener('click', () => {
      this.saveSettings();
      this.hide();
    });
    
    // Cancel button
    document.getElementById('cancel-settings')?.addEventListener('click', () => {
      this.hide();
    });
  }
  
  private saveSettings(): void {
    const settings: GameSettings = {
      musicVolume: parseInt((document.getElementById('music-volume') as HTMLInputElement).value),
      sfxVolume: parseInt((document.getElementById('sfx-volume') as HTMLInputElement).value),
      particleQuality: (document.getElementById('particle-quality') as HTMLSelectElement).value as 'low' | 'medium' | 'high',
      screenShake: (document.getElementById('screen-shake') as HTMLInputElement).checked,
      damageNumbers: (document.getElementById('damage-numbers') as HTMLInputElement).checked,
      autoPause: (document.getElementById('auto-pause') as HTMLInputElement).checked,
    };
    
    localStorage.setItem('game_settings', JSON.stringify(settings));
    this.settings = settings;
    
    // Apply settings (would need to be connected to actual game systems)
    this.applySettings();
  }
  
  private loadSettings(): GameSettings {
    const saved = localStorage.getItem('game_settings');
    if (saved) {
      return JSON.parse(saved);
    }
    
    // Default settings
    return {
      musicVolume: 70,
      sfxVolume: 80,
      particleQuality: 'medium',
      screenShake: true,
      damageNumbers: true,
      autoPause: true
    };
  }
  
  private applySettings(): void {
    // This would connect to AudioManager, ParticleSystem, etc.
    // For now, just save to localStorage
    console.log('Settings applied:', this.settings);
  }
  
  public hide(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }
  
  public getSettings(): GameSettings {
    return this.settings;
  }
}

