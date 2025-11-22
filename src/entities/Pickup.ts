import { Entity } from "./Entity";
import { Vector2 } from "../core/Vector2";
import { Player } from "./Player";

export const PickupType = {
  XP: "xp",
  GOLD: "gold"
} as const;

export type PickupType = typeof PickupType[keyof typeof PickupType];

export class Pickup extends Entity {
  type: PickupType;
  value: number;
  magnetized: boolean = false;
  magnetSpeed: number = 300;
  
  // Simple animation
  bobOffset: number = 0;

  constructor(position: Vector2, type: PickupType, value: number) {
    super(position, 6);
    this.type = type;
    this.value = value;
    // Random start phase
    this.bobOffset = Math.random() * Math.PI * 2;
  }

  update(dt: number, player: Player): void {
    // Bobbing effect
    this.bobOffset += dt * 5;

    // Magnet effect when close
    const dist = this.position.distanceTo(player.position);
    if (dist < 100) {
        this.magnetized = true;
    }

    if (this.magnetized) {
        const dir = player.position.sub(this.position).normalize();
        this.position = this.position.add(dir.scale(this.magnetSpeed * dt));
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const bobY = Math.sin(this.bobOffset) * 4;
    const drawPos = new Vector2(this.position.x, this.position.y + bobY);
    const pulseScale = 1 + Math.sin(this.bobOffset * 2) * 0.15;
    
    ctx.save();
    ctx.translate(Math.floor(drawPos.x), Math.floor(drawPos.y));
    ctx.scale(pulseScale, pulseScale);
    
    // Pulsing glow effect
    const glowIntensity = 0.4 + Math.sin(Date.now() * 0.005) * 0.2;
    
    if (this.type === PickupType.XP) {
      // Blue glow for XP
      ctx.shadowColor = "#0af";
      ctx.shadowBlur = 15;
      
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
      gradient.addColorStop(0, `rgba(0, 170, 255, ${glowIntensity})`);
      gradient.addColorStop(1, "rgba(0, 170, 255, 0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = "#0af";
    } else {
      // Gold glow for Gold
      ctx.shadowColor = "#ffd700";
      ctx.shadowBlur = 20;
      
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
      gradient.addColorStop(0, `rgba(255, 215, 0, ${glowIntensity})`);
      gradient.addColorStop(1, "rgba(255, 215, 0, 0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = "#ffd700";
    }
    
    // Draw pixel-style diamond with outline
    ctx.imageSmoothingEnabled = false;
    
    const size = 9;
    
    // Outer glow outline
    ctx.fillStyle = this.type === PickupType.XP ? "rgba(0, 170, 255, 0.5)" : "rgba(255, 215, 0, 0.5)";
    ctx.beginPath();
    ctx.moveTo(0, -size/2 - 1);
    ctx.lineTo(size/2 + 1, 0);
    ctx.lineTo(0, size/2 + 1);
    ctx.lineTo(-size/2 - 1, 0);
    ctx.closePath();
    ctx.fill();
    
    // Main diamond
    ctx.fillStyle = this.type === PickupType.XP ? "#0af" : "#ffd700";
    ctx.beginPath();
    ctx.moveTo(0, -size/2);
    ctx.lineTo(size/2, 0);
    ctx.lineTo(0, size/2);
    ctx.lineTo(-size/2, 0);
    ctx.closePath();
    ctx.fill();
    
    // Inner highlight
    const highlightGradient = ctx.createLinearGradient(-size/4, -size/4, size/4, size/4);
    highlightGradient.addColorStop(0, "rgba(255, 255, 255, 0.8)");
    highlightGradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = highlightGradient;
    ctx.beginPath();
    ctx.moveTo(0, -size/3);
    ctx.lineTo(size/3, 0);
    ctx.lineTo(0, size/3);
    ctx.lineTo(-size/3, 0);
    ctx.closePath();
    ctx.fill();
    
    // Bright shine spot
    ctx.fillStyle = "#fff";
    ctx.fillRect(-1.5, -3, 3, 3);
    
    ctx.restore();
  }
}
