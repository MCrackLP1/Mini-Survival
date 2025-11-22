export interface GameOverStats {
  wavesCompleted: number;
  survivalTime: number;
  kills: number;
  finalLevel: number;
  goldEarned: number;
  damageDealt: number;
  damageTaken: number;
  perfectWaves: number;
  achievementsUnlocked: any[];
}

export class GameOverUI {
  public show(stats: GameOverStats, onReturn: () => void): void {
    const container = document.createElement('div');
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.95);
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: pixelFadeIn 0.3s steps(2);
      pointer-events: auto;
    `;
    
    container.innerHTML = `
      <div class="pixel-panel pixel-corner" style="padding: 40px; min-width: 600px;">
        <h2 class="pixel-text-glow-red" style="font-size: 48px; margin-bottom: 24px; text-align: center;">
          GAME OVER
        </h2>
        
        <div class="stats-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
          <div class="stat-box">
            <div class="stat-label">WELLEN ÜBERLEBT:</div>
            <div class="stat-value pixel-text-glow-blue">${stats.wavesCompleted}</div>
          </div>
          
          <div class="stat-box">
            <div class="stat-label">ÜBERLEBENSZEIT:</div>
            <div class="stat-value pixel-text-glow-blue">${this.formatTime(stats.survivalTime)}</div>
          </div>
          
          <div class="stat-box">
            <div class="stat-label">KILLS:</div>
            <div class="stat-value pixel-text-glow-red">${stats.kills}</div>
          </div>
          
          <div class="stat-box">
            <div class="stat-label">LEVEL ERREICHT:</div>
            <div class="stat-value pixel-text-glow-gold">${stats.finalLevel}</div>
          </div>
          
          <div class="stat-box">
            <div class="stat-label">GOLD VERDIENT:</div>
            <div class="stat-value pixel-text-glow-gold">${stats.goldEarned}</div>
          </div>
          
          <div class="stat-box">
            <div class="stat-label">SCHADEN DEALT:</div>
            <div class="stat-value pixel-text-glow-red">${this.formatNumber(stats.damageDealt)}</div>
          </div>
          
          <div class="stat-box">
            <div class="stat-label">SCHADEN TAKEN:</div>
            <div class="stat-value pixel-text-glow-red">${stats.damageTaken}</div>
          </div>
          
          <div class="stat-box">
            <div class="stat-label">PERFEKTE WELLEN:</div>
            <div class="stat-value pixel-text-glow-gold">${stats.perfectWaves}</div>
          </div>
        </div>
        
        ${stats.achievementsUnlocked.length > 0 ? `
          <div class="achievements-unlocked" style="margin-bottom: 24px; padding: 16px; background: var(--pixel-gray-darker); border: 2px solid var(--pixel-yellow);">
            <div class="pixel-text-glow-gold" style="font-size: 24px; margin-bottom: 12px;">
              🏆 NEUE ACHIEVEMENTS UNLOCKED:
            </div>
            ${stats.achievementsUnlocked.map(ach => `
              <div style="font-size: 18px; margin: 4px 0;">
                • ${ach.name}
              </div>
            `).join('')}
          </div>
        ` : ''}
        
        <div style="text-align: center;">
          <button class="pixel-btn pixel-btn-primary" id="return-menu">
            ZURÜCK ZUM MENÜ
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(container);
    
    const handleReturn = () => {
      container.remove();
      document.removeEventListener('keydown', escapeHandler);
      onReturn();
    };
    
    // Button Click Handler
    document.getElementById('return-menu')?.addEventListener('click', handleReturn);
    
    // ESC Key Handler
    const escapeHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleReturn();
      }
    };
    document.addEventListener('keydown', escapeHandler);
  }
  
  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  
  private formatNumber(num: number): string {
    return num.toLocaleString('de-DE');
  }
}

