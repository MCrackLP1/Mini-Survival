/**
 * Professional Scene Transition System
 * Handles animated transitions between game scenes with loading animations
 */

export type TransitionStyle = 'fade' | 'slide' | 'wipe' | 'zoom';

export interface TransitionOptions {
  duration?: number; // in seconds
  style?: TransitionStyle;
  color?: string;
  showLoading?: boolean;
  loadingText?: string;
  onHalfway?: () => void; // Called when transition is halfway (scene switch point)
}

export class SceneTransition {
  private static instance: SceneTransition;
  private container: HTMLElement | null = null;
  private isTransitioning: boolean = false;
  private currentStyle: HTMLStyleElement | null = null;

  private constructor() {
    this.createContainer();
    this.addStyles();
  }

  static getInstance(): SceneTransition {
    if (!SceneTransition.instance) {
      SceneTransition.instance = new SceneTransition();
    }
    return SceneTransition.instance;
  }

  private createContainer(): void {
    this.container = document.createElement('div');
    this.container.id = 'scene-transition';
    this.container.style.display = 'none';
    document.body.appendChild(this.container);
  }

  private addStyles(): void {
    this.currentStyle = document.createElement('style');
    this.currentStyle.textContent = `
      #scene-transition {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 9999;
        pointer-events: none;
      }

      #scene-transition.active {
        pointer-events: all;
      }

      .transition-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: #000;
      }

      /* Fade Transition - Pixel Style */
      .transition-fade-in {
        animation: fadeIn 0.3s steps(3) forwards;
      }

      .transition-fade-out {
        animation: fadeOut 0.3s steps(3) forwards;
      }

      @keyframes fadeIn {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }

      @keyframes fadeOut {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }

      /* Slide Transition - Pixel Style */
      .transition-slide-in {
        animation: slideIn 0.4s steps(6) forwards;
      }

      .transition-slide-out {
        animation: slideOut 0.4s steps(6) forwards;
      }

      @keyframes slideIn {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(0);
        }
      }

      @keyframes slideOut {
        from {
          transform: translateX(0);
        }
        to {
          transform: translateX(100%);
        }
      }

      /* Wipe Transition - Pixel Style */
      .transition-wipe-in {
        clip-path: circle(0% at 50% 50%);
        animation: wipeIn 0.5s steps(8) forwards;
      }

      .transition-wipe-out {
        clip-path: circle(150% at 50% 50%);
        animation: wipeOut 0.5s steps(8) forwards;
      }

      @keyframes wipeIn {
        to {
          clip-path: circle(150% at 50% 50%);
        }
      }

      @keyframes wipeOut {
        to {
          clip-path: circle(0% at 50% 50%);
        }
      }

      /* Zoom Transition - Pixel Style */
      .transition-zoom-in {
        opacity: 0;
        transform: scale(3);
        animation: zoomIn 0.4s steps(5) forwards;
      }

      .transition-zoom-out {
        opacity: 1;
        transform: scale(1);
        animation: zoomOut 0.4s steps(5) forwards;
      }

      @keyframes zoomIn {
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      @keyframes zoomOut {
        to {
          opacity: 0;
          transform: scale(0);
        }
      }

      /* Loading Animation */
      .loading-container {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        text-align: center;
        color: var(--pixel-white);
        z-index: 10;
        font-family: 'VT323', monospace;
      }

      .loading-spinner {
        width: 80px;
        height: 80px;
        border: 4px solid var(--pixel-gray-dark);
        border-top: 4px solid var(--pixel-cyan);
        margin: 0 auto 30px;
        animation: spin 1s steps(8) infinite;
        image-rendering: pixelated;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      .loading-text {
        font-family: 'VT323', monospace;
        font-size: 32px;
        color: var(--pixel-cyan);
        text-shadow: 2px 2px 0 var(--pixel-black);
        margin-bottom: 20px;
        animation: pixelBlink 1s steps(1) infinite;
      }

      @keyframes pulse {
        0%, 100% {
          opacity: 1;
        }
        50% {
          opacity: 0.6;
        }
      }

      .loading-dots::after {
        content: '';
        animation: dots 1.5s steps(4, end) infinite;
      }

      @keyframes dots {
        0%, 20% {
          content: '';
        }
        40% {
          content: '.';
        }
        60% {
          content: '..';
        }
        80%, 100% {
          content: '...';
        }
      }

      /* Progress Bar - Pixel Style */
      .loading-progress {
        width: 300px;
        height: 12px;
        background: var(--pixel-gray-darker);
        border: 2px solid var(--pixel-white);
        margin: 0 auto;
        overflow: hidden;
        position: relative;
        box-shadow: inset 2px 2px 0 var(--pixel-black);
      }

      .loading-progress-bar {
        height: 100%;
        background: var(--pixel-cyan);
        width: 0%;
        animation: progressBar 2s steps(20) forwards;
      }

      @keyframes progressBar {
        0% {
          width: 0%;
        }
        50% {
          width: 60%;
        }
        100% {
          width: 100%;
        }
      }

      /* Particles */
      .transition-particles {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        pointer-events: none;
      }

      .transition-particle {
        position: absolute;
        width: 4px;
        height: 4px;
        background: var(--pixel-cyan);
        opacity: 0.6;
        animation: particleFloat 3s steps(30) infinite;
      }

      @keyframes particleFloat {
        0%, 100% {
          transform: translateY(0) translateX(0);
          opacity: 0;
        }
        10% {
          opacity: 1;
        }
        90% {
          opacity: 1;
        }
        100% {
          transform: translateY(-100vh) translateX(50px);
          opacity: 0;
        }
      }

      /* Scanline effect - Pixel Style */
      .scanline {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 4px;
        background: var(--pixel-cyan);
        animation: scanline 2s steps(50) infinite;
        opacity: 0.6;
      }

      @keyframes scanline {
        0% {
          top: 0%;
        }
        100% {
          top: 100%;
        }
      }

      /* Tips - Pixel Style */
      .loading-tip {
        font-family: 'VT323', monospace;
        margin-top: 30px;
        font-size: 18px;
        color: var(--pixel-gray-lighter);
        max-width: 400px;
        margin-left: auto;
        margin-right: auto;
        text-shadow: 1px 1px 0 var(--pixel-black);
      }
    `;
    document.head.appendChild(this.currentStyle);
  }

  private createLoadingElements(text: string): string {
    const tips = [
      "[TIP] USE DASH TO DODGE ENEMIES",
      "[TIP] COLLECT XP FOR LEVEL-UPS",
      "[TIP] BOSS WAVES EVERY 5 WAVES",
      "[TIP] COMBINE UPGRADES FOR SYNERGIES",
      "[TIP] MINIMAP SHOWS ENEMIES AND ITEMS",
      "[TIP] DIFFERENT WEAPONS DIFFERENT STRENGTHS",
      "[TIP] PERFECT WAVES GRANT BONUS REWARDS",
      "[TIP] SKILL TREE FOR PERMANENT UPGRADES"
    ];
    
    const randomTip = tips[Math.floor(Math.random() * tips.length)];

    return `
      <div class="loading-container">
        <div class="loading-spinner"></div>
        <div class="loading-text loading-dots">${text}</div>
        <div class="loading-progress">
          <div class="loading-progress-bar"></div>
        </div>
        <div class="loading-tip">${randomTip}</div>
      </div>
      <div class="scanline"></div>
    `;
  }

  private createParticles(count: number = 20): string {
    let particles = '<div class="transition-particles">';
    for (let i = 0; i < count; i++) {
      const left = Math.random() * 100;
      const delay = Math.random() * 3;
      const duration = 3 + Math.random() * 2;
      particles += `
        <div class="transition-particle" style="
          left: ${left}%;
          animation-delay: ${delay}s;
          animation-duration: ${duration}s;
        "></div>
      `;
    }
    particles += '</div>';
    return particles;
  }

  /**
   * Execute a transition between scenes
   */
  public async transition(options: TransitionOptions = {}): Promise<void> {
    if (this.isTransitioning || !this.container) {
      return;
    }

    const {
      duration = 1.0,
      style = 'fade',
      color = '#000000',
      showLoading = true,
      loadingText = 'Lädt',
      onHalfway
    } = options;

    this.isTransitioning = true;
    this.container.style.display = 'block';
    this.container.classList.add('active');

    // Create overlay with loading elements
    const overlay = document.createElement('div');
    overlay.className = 'transition-overlay';
    overlay.style.background = color;
    
    if (showLoading) {
      overlay.innerHTML = this.createLoadingElements(loadingText) + this.createParticles(30);
    }

    this.container.appendChild(overlay);

    // Transition in
    overlay.classList.add(`transition-${style}-in`);

    // Wait for halfway point
    await this.wait(duration / 2);

    // Execute halfway callback (scene switch)
    if (onHalfway) {
      onHalfway();
    }

    // Wait for the rest
    await this.wait(duration / 2);

    // Transition out
    overlay.classList.remove(`transition-${style}-in`);
    overlay.classList.add(`transition-${style}-out`);

    // Wait for transition to complete
    await this.wait(duration / 2);

    // Cleanup
    this.container.innerHTML = '';
    this.container.style.display = 'none';
    this.container.classList.remove('active');
    this.isTransitioning = false;
  }

  /**
   * Quick fade transition (shorter, no loading screen)
   */
  public async quickFade(onHalfway?: () => void): Promise<void> {
    return this.transition({
      duration: 0.6,
      style: 'fade',
      showLoading: false,
      onHalfway
    });
  }

  /**
   * Loading transition with custom text
   */
  public async loadingTransition(
    loadingText: string,
    onHalfway?: () => void,
    duration: number = 2.0
  ): Promise<void> {
    return this.transition({
      duration,
      style: 'wipe',
      showLoading: true,
      loadingText,
      onHalfway
    });
  }

  /**
   * Dramatic scene change (for major transitions like starting game)
   */
  public async dramaticTransition(onHalfway?: () => void): Promise<void> {
    return this.transition({
      duration: 2.5,
      style: 'zoom',
      showLoading: true,
      loadingText: 'Bereite dich vor',
      onHalfway
    });
  }

  private wait(seconds: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, seconds * 1000));
  }

  /**
   * Check if currently transitioning
   */
  public isActive(): boolean {
    return this.isTransitioning;
  }

  /**
   * Destroy the transition system
   */
  public destroy(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
    if (this.currentStyle) {
      this.currentStyle.remove();
      this.currentStyle = null;
    }
  }
}

