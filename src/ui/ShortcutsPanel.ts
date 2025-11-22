export class ShortcutsPanel {
  private container: HTMLDivElement | null = null;
  private isVisible: boolean = false;
  
  constructor() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.toggle();
      }
    });
  }
  
  public toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }
  
  public show(): void {
    this.isVisible = true;
    
    this.container = document.createElement('div');
    this.container.style.cssText = `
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
      cursor: pointer;
    `;
    
    // Close when clicking on backdrop
    this.container.addEventListener('click', (e) => {
      if (e.target === this.container) {
        this.hide();
      }
    });
    
    this.container.innerHTML = `
      <div class="pixel-panel pixel-corner" style="padding: 40px; max-width: 800px; cursor: default;" onclick="event.stopPropagation()">
        <h2 class="pixel-text-glow-blue" style="font-size: 36px; margin-bottom: 24px; text-align: center;">
          STEUERUNG & SHORTCUTS
        </h2>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
          <div>
            <h3 class="pixel-text-glow-gold" style="font-size: 24px; margin-bottom: 12px;">BEWEGUNG</h3>
            <div class="shortcut-list">
              <div class="shortcut-item">
                <span class="key">WASD</span>
                <span class="desc">Bewegen</span>
              </div>
              <div class="shortcut-item">
                <span class="key">SPACE</span>
                <span class="desc">Dash</span>
              </div>
            </div>
            
            <h3 class="pixel-text-glow-gold" style="font-size: 24px; margin: 20px 0 12px;">FÄHIGKEITEN</h3>
            <div class="shortcut-list">
              <div class="shortcut-item">
                <span class="key">Q</span>
                <span class="desc">Fähigkeit 1</span>
              </div>
              <div class="shortcut-item">
                <span class="key">E</span>
                <span class="desc">Fähigkeit 2</span>
              </div>
              <div class="shortcut-item">
                <span class="key">R</span>
                <span class="desc">Fähigkeit 3</span>
              </div>
              <div class="shortcut-item">
                <span class="key">F</span>
                <span class="desc">Fähigkeit 4</span>
              </div>
            </div>
          </div>
          
          <div>
            <h3 class="pixel-text-glow-gold" style="font-size: 24px; margin-bottom: 12px;">WAFFEN</h3>
            <div class="shortcut-list">
              <div class="shortcut-item">
                <span class="key">1</span>
                <span class="desc">Pistol</span>
              </div>
              <div class="shortcut-item">
                <span class="key">2</span>
                <span class="desc">Shotgun</span>
              </div>
              <div class="shortcut-item">
                <span class="key">3</span>
                <span class="desc">Machine Gun</span>
              </div>
              <div class="shortcut-item">
                <span class="key">4</span>
                <span class="desc">Laser</span>
              </div>
              <div class="shortcut-item">
                <span class="key">5</span>
                <span class="desc">Rocket Launcher</span>
              </div>
            </div>
            
            <h3 class="pixel-text-glow-gold" style="font-size: 24px; margin: 20px 0 12px;">UI</h3>
            <div class="shortcut-list">
              <div class="shortcut-item">
                <span class="key">T</span>
                <span class="desc">Skill Tree (im Menü)</span>
              </div>
              <div class="shortcut-item">
                <span class="key">M</span>
                <span class="desc">Mini-Map ein/aus</span>
              </div>
              <div class="shortcut-item">
                <span class="key">ESC</span>
                <span class="desc">Dieses Menü</span>
              </div>
            </div>
          </div>
        </div>
        
        <div style="text-align: center; margin-top: 24px;">
          <button class="pixel-btn pixel-btn-primary" id="close-shortcuts">
            SCHLIESSEN (ESC)
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(this.container);
    
    // Close button
    document.getElementById('close-shortcuts')?.addEventListener('click', () => {
      this.hide();
    });
  }
  
  public hide(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
    this.isVisible = false;
  }
}

