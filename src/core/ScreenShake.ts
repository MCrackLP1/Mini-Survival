import { Vector2 } from "./Vector2";

export class ScreenShake {
  private static instance: ScreenShake;
  
  private intensity: number = 0;
  private duration: number = 0;
  private currentTime: number = 0;
  private offset: Vector2;
  
  private constructor() {
    this.offset = new Vector2(0, 0);
  }
  
  static getInstance(): ScreenShake {
    if (!ScreenShake.instance) {
      ScreenShake.instance = new ScreenShake();
    }
    return ScreenShake.instance;
  }
  
  /**
   * Trigger a screen shake effect
   * @param intensity - How strong the shake is (pixels)
   * @param duration - How long the shake lasts (seconds)
   */
  shake(intensity: number, duration: number) {
    // If a stronger shake is triggered, override the current one
    if (intensity > this.intensity || this.currentTime >= this.duration) {
      this.intensity = intensity;
      this.duration = duration;
      this.currentTime = 0;
    }
  }
  
  /**
   * Small shake for regular hits
   */
  smallShake() {
    this.shake(3, 0.1);
  }
  
  /**
   * Medium shake for explosions or heavy hits
   */
  mediumShake() {
    this.shake(8, 0.2);
  }
  
  /**
   * Large shake for boss attacks or big explosions
   */
  largeShake() {
    this.shake(15, 0.3);
  }
  
  /**
   * Update the shake effect
   */
  update(dt: number) {
    if (this.currentTime < this.duration) {
      this.currentTime += dt;
      
      // Calculate shake progress (1 to 0)
      const progress = 1 - (this.currentTime / this.duration);
      
      // Apply easing to make the shake fade out smoothly
      const easedProgress = progress * progress;
      
      // Calculate random offset with decreasing intensity
      const currentIntensity = this.intensity * easedProgress;
      
      this.offset.x = (Math.random() - 0.5) * 2 * currentIntensity;
      this.offset.y = (Math.random() - 0.5) * 2 * currentIntensity;
    } else {
      // Reset offset when shake is done
      this.offset.x = 0;
      this.offset.y = 0;
    }
  }
  
  /**
   * Apply shake transform to canvas context
   */
  apply(ctx: CanvasRenderingContext2D) {
    if (this.currentTime < this.duration) {
      ctx.save();
      ctx.translate(this.offset.x, this.offset.y);
    }
  }
  
  /**
   * Reset transform after rendering
   */
  reset(ctx: CanvasRenderingContext2D) {
    if (this.currentTime < this.duration) {
      ctx.restore();
    }
  }
  
  /**
   * Get current shake offset (useful for UI elements that need to counter the shake)
   */
  getOffset(): Vector2 {
    return this.offset.copy();
  }
  
  /**
   * Check if shake is currently active
   */
  isShaking(): boolean {
    return this.currentTime < this.duration;
  }
}
