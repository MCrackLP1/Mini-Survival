import { Vector2 } from "./Vector2";

export class Boundary {
  private static instance: Boundary;
  
  private minX: number = 0;
  private minY: number = 0;
  private maxX: number = 0;
  private maxY: number = 0;
  private padding: number = 30; // Padding from screen edges
  
  private constructor() {}
  
  static getInstance(): Boundary {
    if (!Boundary.instance) {
      Boundary.instance = new Boundary();
    }
    return Boundary.instance;
  }
  
  /**
   * Update boundary based on screen size
   */
  updateBounds(width: number, height: number, padding: number = 30) {
    this.padding = padding;
    this.minX = padding;
    this.minY = padding;
    this.maxX = width - padding;
    this.maxY = height - padding;
  }
  
  /**
   * Clamp a position to stay within boundaries
   */
  clampPosition(position: Vector2, radius: number = 0): Vector2 {
    return new Vector2(
      Math.max(this.minX + radius, Math.min(this.maxX - radius, position.x)),
      Math.max(this.minY + radius, Math.min(this.maxY - radius, position.y))
    );
  }
  
  /**
   * Check if position is within boundaries
   */
  isInBounds(position: Vector2, radius: number = 0): boolean {
    return position.x >= this.minX + radius &&
           position.x <= this.maxX - radius &&
           position.y >= this.minY + radius &&
           position.y <= this.maxY - radius;
  }
  
  /**
   * Get boundary values
   */
  getBounds() {
    return {
      minX: this.minX,
      minY: this.minY,
      maxX: this.maxX,
      maxY: this.maxY,
      padding: this.padding,
      width: this.maxX - this.minX,
      height: this.maxY - this.minY
    };
  }
  
  /**
   * Draw visual boundary indicator
   */
  drawBoundary(ctx: CanvasRenderingContext2D) {
    ctx.save();
    
    // Draw subtle border line
    ctx.strokeStyle = "rgba(74, 158, 255, 0.3)";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 5]);
    ctx.strokeRect(this.minX, this.minY, this.maxX - this.minX, this.maxY - this.minY);
    ctx.setLineDash([]);
    
    // Draw corner indicators
    const cornerSize = 20;
    ctx.strokeStyle = "rgba(74, 158, 255, 0.5)";
    ctx.lineWidth = 3;
    
    // Top-left
    ctx.beginPath();
    ctx.moveTo(this.minX + cornerSize, this.minY);
    ctx.lineTo(this.minX, this.minY);
    ctx.lineTo(this.minX, this.minY + cornerSize);
    ctx.stroke();
    
    // Top-right
    ctx.beginPath();
    ctx.moveTo(this.maxX - cornerSize, this.minY);
    ctx.lineTo(this.maxX, this.minY);
    ctx.lineTo(this.maxX, this.minY + cornerSize);
    ctx.stroke();
    
    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(this.minX + cornerSize, this.maxY);
    ctx.lineTo(this.minX, this.maxY);
    ctx.lineTo(this.minX, this.maxY - cornerSize);
    ctx.stroke();
    
    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(this.maxX - cornerSize, this.maxY);
    ctx.lineTo(this.maxX, this.maxY);
    ctx.lineTo(this.maxX, this.maxY - cornerSize);
    ctx.stroke();
    
    ctx.restore();
  }
}

