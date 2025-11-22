import { Player } from "../entities/Player";
import type { Upgrade } from "../systems/UpgradeSystem";
import { Progression } from "../state/Progression";
import type { OnboardingChecklist } from "../systems/OnboardingChecklist";

export class GameUI {
  private levelDisplay: HTMLElement;
  private xpBar: HTMLElement;
  private goldDisplay: HTMLElement;
  private upgradeMenu: HTMLElement;
  private upgradeOptions: HTMLElement;
  private mainMenu: HTMLElement;
  private hud: HTMLElement;
  private waveTimerDisplay: HTMLElement; // New
  private waveMenu: HTMLElement; // New
  private abilityContainer: HTMLElement; // For ability cooldowns
  private weaponDisplay: HTMLElement; // For current weapon
  private synergyDisplay: HTMLElement; // For active synergies
  private countdownOverlay: HTMLElement; // For countdown
  
  private onUpgradeSelect: (upgrade: Upgrade) => void | Promise<void>;
  private onStartGame: () => void | Promise<void>;
  private progression: Progression;
  private onboardingChecklist?: OnboardingChecklist;

  constructor(progression: Progression, onUpgradeSelect: (upgrade: Upgrade) => void | Promise<void>, onStartGame: () => void | Promise<void>, onboardingChecklist?: OnboardingChecklist) {
    this.progression = progression;
    this.onUpgradeSelect = onUpgradeSelect;
    this.onStartGame = onStartGame;
    this.onboardingChecklist = onboardingChecklist;
    
    this.levelDisplay = document.getElementById("level-display")!;
    this.xpBar = document.getElementById("xp-bar")!;
    this.goldDisplay = document.getElementById("gold-display")!;
    this.upgradeMenu = document.getElementById("upgrade-menu")!;
    this.upgradeOptions = document.getElementById("upgrade-options")!;
    this.mainMenu = document.getElementById("main-menu")!;
    this.hud = document.getElementById("hud")!;
    
    // Create Timer Display - Top Center
    this.waveTimerDisplay = document.createElement("div");
    this.waveTimerDisplay.className = "hud-top-center pixel-panel-compact pixel-text-shadow";
    this.waveTimerDisplay.style.cssText = "display: none; color: var(--pixel-white); font-size: 24px; padding: 8px 24px;";
    document.getElementById("ui-layer")!.appendChild(this.waveTimerDisplay);
    
    // Create Wave Menu dynamically
    this.waveMenu = document.createElement("div");
    this.waveMenu.className = "pixel-panel";
    this.waveMenu.style.cssText = "display: none; pointer-events: auto; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); padding: 32px; text-align: center; color: var(--pixel-white); z-index: 300; min-width: 400px;";
    document.getElementById("ui-layer")!.appendChild(this.waveMenu);
    
    // Create Weapon Display - Bottom Left
    this.weaponDisplay = document.createElement("div");
    this.weaponDisplay.className = "hud-bottom-left pixel-panel-compact";
    this.weaponDisplay.style.cssText = "display: none; color: var(--pixel-white); min-width: 200px;";
    document.getElementById("ui-layer")!.appendChild(this.weaponDisplay);
    
    // Create Ability Container - Bottom Center
    this.abilityContainer = document.createElement("div");
    this.abilityContainer.className = "hud-bottom-center ability-grid";
    this.abilityContainer.style.cssText = "display: none; gap: 12px;";
    document.getElementById("ui-layer")!.appendChild(this.abilityContainer);
    
    // Create Synergy Display - Bottom Right
    this.synergyDisplay = document.createElement("div");
    this.synergyDisplay.className = "hud-bottom-right pixel-panel-compact";
    this.synergyDisplay.style.cssText = "display: none; color: var(--pixel-white); max-width: 250px;";
    document.getElementById("ui-layer")!.appendChild(this.synergyDisplay);
    
    // Create Countdown Overlay
    this.countdownOverlay = document.createElement("div");
    this.countdownOverlay.style.cssText = "display: none; pointer-events: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 250;";
    document.getElementById("ui-layer")!.appendChild(this.countdownOverlay);
    
    this.setupMainMenu();
  }
  
  private setupMainMenu() {
      const startBtn = document.getElementById("start-btn")!;
      const hpBtn = document.getElementById("upgrade-hp-btn")!;
      const dmgBtn = document.getElementById("upgrade-dmg-btn")!;
      const goldLabel = document.getElementById("menu-gold")!;
      const settingsBtn = document.getElementById("settings-btn")!;
      
      const updateMenuLabels = () => {
          goldLabel.textContent = `💰 GOLD: ${this.progression.stats.gold}`;
          hpBtn.innerHTML = `
            <div style="font-size: 1.2em; margin-bottom: 6px;">▲ MAX HEALTH</div>
            <div style="font-size: 0.9em; opacity: 0.9;">${this.progression.getHpUpgradeCost()} GOLD • LEVEL ${this.progression.stats.hpLevel}</div>
          `;
          dmgBtn.innerHTML = `
            <div style="font-size: 1.2em; margin-bottom: 6px;">⚔ DAMAGE</div>
            <div style="font-size: 0.9em; opacity: 0.9;">${this.progression.getDamageUpgradeCost()} GOLD • LEVEL ${this.progression.stats.damageLevel}</div>
          `;
      };
      
      startBtn.onclick = async () => {
          await this.onStartGame();
          this.showGame();
      };
      
      hpBtn.onclick = () => {
          if (this.progression.upgradeHp()) {
              updateMenuLabels();
              // Update checklist - first permanent upgrade
              if (this.onboardingChecklist) {
                this.onboardingChecklist.complete('first_upgrade');
                // Update checklist display
                if (typeof window !== 'undefined' && (window as any).updateOnboardingChecklist) {
                  (window as any).updateOnboardingChecklist();
                }
              }
          }
      };
      
      dmgBtn.onclick = () => {
          if (this.progression.upgradeDamage()) {
              updateMenuLabels();
              // Update checklist - first permanent upgrade
              if (this.onboardingChecklist) {
                this.onboardingChecklist.complete('first_upgrade');
                // Update checklist display
                if (typeof window !== 'undefined' && (window as any).updateOnboardingChecklist) {
                  (window as any).updateOnboardingChecklist();
                }
              }
          }
      };
      
      updateMenuLabels();
  }
  
  setOnboardingChecklist(checklist: OnboardingChecklist) {
      this.onboardingChecklist = checklist;
  }

  showMenu() {
      // Fade out current elements
      this.hud.style.opacity = "0";
      this.upgradeMenu.style.opacity = "0";
      this.waveMenu.style.opacity = "0";
      
      setTimeout(() => {
        this.mainMenu.style.display = "flex";
        this.hud.style.display = "none";
        this.upgradeMenu.style.display = "none";
        this.waveMenu.style.display = "none";
        
        // Hide all game-related UI elements
        this.waveTimerDisplay.style.display = "none";
        this.weaponDisplay.style.display = "none";
        this.abilityContainer.style.display = "none";
        this.synergyDisplay.style.display = "none";
        
        // Fade in menu
        this.mainMenu.style.opacity = "0";
        this.mainMenu.style.transition = "opacity 0.4s ease-out";
        
        requestAnimationFrame(() => {
          this.mainMenu.style.opacity = "1";
        });
        
        const goldLabel = document.getElementById("menu-gold")!;
          goldLabel.textContent = `GOLD: ${this.progression.stats.gold}`;
      }, 150);
  }
  
  showGame() {
      // Quick fade-out transition
      this.mainMenu.style.opacity = "0";
      this.mainMenu.style.transition = "opacity 0.3s ease-in";
      
      setTimeout(() => {
        this.mainMenu.style.display = "none";
        this.hud.style.display = "block";
        
        // Show all game-related UI elements
        this.waveTimerDisplay.style.display = "block";
        this.weaponDisplay.style.display = "block";
        this.abilityContainer.style.display = "flex";
        this.synergyDisplay.style.display = "block";
        
        // Fade in HUD
        this.hud.style.opacity = "0";
        this.hud.style.transition = "opacity 0.3s ease-out";
        
        requestAnimationFrame(() => {
          this.hud.style.opacity = "1";
        });
      }, 300);
  }
  
  showWaveComplete(waveNumber: number, onNext: () => void) {
      this.waveMenu.style.cssText = "display: flex; flex-direction: column; align-items: center; pointer-events: auto; position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 400; background: rgba(0, 0, 0, 0.9);";
      
      this.waveMenu.innerHTML = `
        <div class="pixel-panel pixel-corner" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; padding: 40px 60px; min-width: 500px; pointer-events: auto;">
          <div style="font-size: 64px; margin-bottom: 24px; animation: pixelScaleIn 0.4s steps(4);">WAVE CLEAR!</div>
          <h2 class="pixel-text-glow-blue" style="font-size: 48px; margin: 0 0 24px 0; animation: pixelSlideDown 0.3s steps(3) 0.1s backwards;">WAVE ${waveNumber}</h2>
          <p class="pixel-text-glow-gold" style="font-size: 28px; margin-bottom: 12px; animation: pixelFadeIn 0.3s steps(2) 0.2s backwards;">[HP RESTORED]</p>
          <p class="pixel-text-shadow" style="font-size: 20px; margin-bottom: 32px; color: var(--pixel-gray-lighter); animation: pixelFadeIn 0.3s steps(2) 0.3s backwards;">PREPARE FOR NEXT CHALLENGE</p>
          <button id="next-wave-btn" class="pixel-btn pixel-btn-success pixel-pulse" style="padding: 16px 48px; font-size: 28px; letter-spacing: 2px; animation: pixelScaleIn 0.4s steps(4) 0.4s backwards; pointer-events: auto; cursor: pointer;">START WAVE ${waveNumber + 1}</button>
        </div>
      `;
      
      const handleNext = () => {
          this.waveMenu.style.opacity = "0";
          this.waveMenu.style.transition = "opacity 0.3s ease-in";
          setTimeout(() => {
              this.waveMenu.style.display = "none";
              onNext();
          }, 300);
          document.removeEventListener('keydown', escapeHandler);
      };
      
      const btn = this.waveMenu.querySelector("#next-wave-btn") as HTMLElement;
      btn.onclick = handleNext;
      
      // ESC Key Handler
      const escapeHandler = (e: KeyboardEvent) => {
        if (e.key === 'Escape' || e.key === 'Enter') {
          handleNext();
        }
      };
      document.addEventListener('keydown', escapeHandler);
  }

  updateSynergies(synergies: any[]) {
    if (synergies.length === 0) {
      this.synergyDisplay.innerHTML = "";
      return;
    }
    
    let html = '<div class="pixel-panel-compact" style="margin-bottom: 8px;"><div class="pixel-text-shadow" style="font-size: 18px; margin-bottom: 8px;">SYNERGIES:</div>';
    
    for (const synergy of synergies) {
      html += `
        <div style="margin-bottom: 8px; padding: 8px 12px; background: var(--pixel-gray-darker); border: var(--pixel-border-thin) solid var(--pixel-cyan);">
          <div class="pixel-text-glow-blue" style="font-size: 16px;">${synergy.name}</div>
          <div class="pixel-text-shadow" style="font-size: 14px; opacity: 0.9; margin-top: 2px;">${synergy.effect}</div>
        </div>
      `;
    }
    
    html += '</div>';
    this.synergyDisplay.innerHTML = html;
  }
  
  updateWeapon(weapon: any) {
    if (weapon) {
      this.weaponDisplay.innerHTML = `
        <div class="pixel-text-glow-blue" style="font-size: 22px; margin-bottom: 4px;">${weapon.name}</div>
        <div class="pixel-text-shadow" style="font-size: 16px; opacity: 0.9; margin-bottom: 6px;">${weapon.description}</div>
        <div class="pixel-text-shadow" style="font-size: 18px;">
          ${weapon.currentAmmo !== undefined ? `<span class="pixel-text-glow-gold">AMMO: ${weapon.currentAmmo}/${weapon.stats.ammoCapacity}</span>` : ''}
          ${weapon.reloadTimer > 0 ? `<span class="pixel-text-glow-red pixel-blink">RELOADING</span>` : ''}
        </div>
      `;
    }
  }
  
  updateAbilities(abilities: any[]) {
    this.abilityContainer.innerHTML = "";
    
    for (const ability of abilities) {
      const abilityDiv = document.createElement("div");
      abilityDiv.className = "ability-icon";
      if (ability.currentCooldown > 0) {
        abilityDiv.classList.add("on-cooldown");
      }
      
      // Key label
      const keyLabel = document.createElement("div");
      keyLabel.textContent = ability.key;
      keyLabel.className = "pixel-text-shadow";
      keyLabel.style.cssText = "font-size: 20px;";
      abilityDiv.appendChild(keyLabel);
      
      // Name
      const nameLabel = document.createElement("div");
      nameLabel.textContent = ability.name;
      nameLabel.className = "pixel-text-shadow";
      nameLabel.style.cssText = "font-size: 12px; margin-top: 2px;";
      abilityDiv.appendChild(nameLabel);
      
      // Cooldown overlay
      if (ability.currentCooldown > 0) {
        const cooldownOverlay = document.createElement("div");
        const cooldownPercent = ability.currentCooldown / ability.cooldown;
        cooldownOverlay.style.cssText = `
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: ${cooldownPercent * 100}%;
          background: var(--pixel-red-dark);
          pointer-events: none;
          opacity: 0.7;
        `;
        abilityDiv.appendChild(cooldownOverlay);
        
        // Cooldown text
        const cooldownText = document.createElement("div");
        cooldownText.textContent = Math.ceil(ability.currentCooldown).toString();
        cooldownText.className = "pixel-text-outline";
        cooldownText.style.cssText = `
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 28px;
          color: var(--pixel-white);
        `;
        abilityDiv.appendChild(cooldownText);
      }
      
      this.abilityContainer.appendChild(abilityDiv);
    }
  }

  update(player: Player, gold: number, waveTime?: number) {
    this.levelDisplay.textContent = `LVL: ${player.level}`;
    const xpPercent = (player.xp / player.nextLevelXp) * 100;
    this.xpBar.style.width = `${xpPercent}%`;
    
    // Change color when near level up
    if (xpPercent > 80) {
      this.xpBar.style.background = "var(--pixel-cyan-light)";
    } else {
      this.xpBar.style.background = "var(--pixel-cyan)";
    }
    
    this.goldDisplay.textContent = `GOLD: ${gold}`;
    
    if (waveTime !== undefined) {
        const isLowTime = waveTime < 10;
        this.waveTimerDisplay.textContent = `TIME: ${Math.ceil(waveTime)}S`;
        this.waveTimerDisplay.style.color = isLowTime ? 'var(--pixel-red-light)' : 'var(--pixel-white)';
        if (isLowTime) {
          this.waveTimerDisplay.className = "hud-top-center pixel-panel-compact pixel-text-glow-red pixel-blink";
        } else {
          this.waveTimerDisplay.className = "hud-top-center pixel-panel-compact pixel-text-shadow";
        }
    }
  }

  showUpgrades(upgrades: Upgrade[]) {
    this.showUpgradesWithCallback(upgrades, this.onUpgradeSelect);
  }
  
  showUpgradesWithCallback(upgrades: Upgrade[], callback: (upgrade: Upgrade) => void | Promise<void>) {
    this.upgradeMenu.style.display = "flex";
    this.upgradeMenu.style.opacity = "0";
    this.upgradeOptions.innerHTML = ""; 

    upgrades.forEach((u, index) => {
        const btn = document.createElement("div");
        btn.className = "upgrade-card";
        btn.style.cssText = `
            padding: 24px 20px;
            cursor: pointer;
            min-width: 220px;
            max-width: 280px;
            text-align: center;
            transition: none;
            opacity: 0;
            animation: pixelScaleIn 0.3s steps(4) forwards;
            animation-delay: ${index * 100}ms;
        `;
        
        btn.innerHTML = `
            <div style="font-size: 48px; margin-bottom: 16px;">${this.getUpgradeIcon(u.id)}</div>
            <div class="pixel-text-glow-blue" style="font-size: 22px; margin-bottom: 12px;">${u.name}</div>
            
            ${u.statChanges && u.statChanges.length > 0 ? `
              <div class="stat-changes" style="margin-bottom: 12px; padding: 8px; background: var(--pixel-gray-darker); border: 2px solid var(--pixel-cyan);">
                ${u.statChanges.map(change => `
                  <div style="font-size: 16px; color: var(--pixel-green-light); margin: 4px 0;">
                    ${change.stat}: ${change.before} → ${change.after} (${change.change})
                  </div>
                `).join('')}
              </div>
            ` : ''}
            
            <div class="pixel-text-shadow" style="font-size: 16px; opacity: 0.95; line-height: 1.4; color: var(--pixel-gray-lighter);">${u.description}</div>
            
            ${u.showSynergyHint ? `
              <div class="synergy-hint pixel-text-glow-gold" style="
                margin-top: 12px; 
                padding: 10px; 
                background: var(--pixel-gray-darker); 
                border: 2px solid var(--pixel-yellow);
                animation: pixelPulse 2s infinite;
              ">
                ⚡ SYNERGY: ${u.synergyHint}
              </div>
            ` : ''}
            
            <div class="pixel-text-shadow" style="margin-top: 16px; padding-top: 12px; border-top: 2px solid var(--pixel-gray); font-size: 14px; opacity: 0.8;">CLICK TO SELECT</div>
        `;
        
        btn.onclick = async () => {
            // Visual feedback
            btn.style.transform = "translate(4px, 4px)";
            btn.style.borderColor = "var(--pixel-green)";
            
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // Close upgrade menu first to show game field
            this.upgradeMenu.style.opacity = "0";
            await new Promise(resolve => setTimeout(resolve, 200));
            this.upgradeMenu.style.display = "none";
            
            // Small delay to see the game field
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // Call upgrade callback (may be async with countdown)
            await callback(u);
        };
        
        btn.onmouseenter = () => {
            btn.style.borderColor = "var(--pixel-cyan)";
            btn.style.transform = "translate(2px, 2px)";
        };
        
        btn.onmouseleave = () => {
            btn.style.transform = "translate(0, 0)";
            btn.style.borderColor = "var(--pixel-gray-light)";
        };
        
        this.upgradeOptions.appendChild(btn);
    });
    
    // Fade in menu
    requestAnimationFrame(() => {
        this.upgradeMenu.style.opacity = "1";
        this.upgradeMenu.style.transition = "opacity 0.3s ease-out";
    });
  }
  
  private getUpgradeIcon(upgradeId: string): string {
    // Clear text labels for better readability
    const iconMap: Record<string, string> = {
      'dmg_up': 'DMG',
      'fire_rate': 'SPD',
      'health_up': 'HP',
      'speed_up': 'MV',
      'multishot': 'x3',
      'pierce': 'PRC',
      'lifesteal': 'LS',
      'projectile_speed': 'VEL',
      'dash_upgrade': 'DSH',
      'time_warp': 'TW',
      'shield_upgrade': 'SHD',
      'orbital': 'ORB',
      'berserker': 'BRK'
    };
    
    return iconMap[upgradeId] || '?';
  }
  
  async showCountdown(): Promise<void> {
    // Reset styles for reuse
    this.countdownOverlay.style.display = "block";
    this.countdownOverlay.style.opacity = "1";
    this.countdownOverlay.style.transition = "none";
    
    const numbers = [3, 2, 1, "GO!"];
    const colors = ["var(--pixel-yellow)", "var(--pixel-orange)", "var(--pixel-red)", "var(--pixel-green)"];
    
    for (let i = 0; i < numbers.length; i++) {
      const num = numbers[i];
      const color = colors[i];
      
      this.countdownOverlay.innerHTML = `
        <div class="pixel-text-outline" style="
          font-size: ${num === 'GO!' ? '128px' : '192px'};
          color: ${color};
          animation: countdownPulse 0.6s steps(4);
          line-height: 1;
          font-family: 'VT323', monospace;
        ">
          ${num}
        </div>
      `;
      
      await new Promise(resolve => setTimeout(resolve, 700));
    }
    
    // Fade out
    this.countdownOverlay.style.transition = "opacity 0.2s steps(2)";
    this.countdownOverlay.style.opacity = "0";
    
    await new Promise(resolve => setTimeout(resolve, 200));
    this.countdownOverlay.style.display = "none";
  }
}
