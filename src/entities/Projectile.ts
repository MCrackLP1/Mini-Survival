import { Entity } from "./Entity";
import { Vector2 } from "../core/Vector2";
import { Sprite } from "../core/Sprite";
import { Assets } from "../core/Assets";
import { Boundary } from "../core/Boundary";

export class Projectile extends Entity {
  velocity: Vector2;
  damage: number;
  duration: number = 2.0; // Time to live in seconds
  sprite: Sprite;
  pierce: number = 0; // How many enemies it can pass through
  hitEnemies: Set<string> = new Set(); // Track IDs of hit enemies to avoid multi-hit on same target (needs ID system ideally, or just ignore for now if we delete projectiles)
  
  // Weapon system properties
  maxDistance?: number;
  distanceTraveled: number = 0;
  explosive?: boolean;
  explosionRadius?: number;
  isHoming?: boolean;
  target?: any; // Enemy type

  constructor(position: Vector2, velocity: Vector2, damage: number = 10) {
    super(position, 5);
    this.velocity = velocity;
    this.damage = damage;
    
    this.sprite = new Sprite(Assets.projectile(), 2);
    this.sprite.addAnimation("idle", [{x:0, y:0, w:8, h:8, duration: 100}]);
    this.sprite.play("idle");
  }

  update(dt: number): void {
    // Homing logic
    if (this.isHoming && this.target && !this.target.markedForDeletion) {
      const targetDir = this.target.position.sub(this.position).normalize();
      const currentDir = this.velocity.normalize();
      const newDir = currentDir.lerp(targetDir, 0.1); // Smooth turning
      const speed = this.velocity.magnitude();
      this.velocity = newDir.scale(speed);
    }
    
    const movement = this.velocity.scale(dt);
    this.position = this.position.add(movement);
    
    // Track distance for limited range weapons
    if (this.maxDistance) {
      this.distanceTraveled += movement.magnitude();
      if (this.distanceTraveled >= this.maxDistance) {
        this.markedForDeletion = true;
      }
    }
    
    this.duration -= dt;
    if (this.duration <= 0) {
        this.markedForDeletion = true;
    }
    
    // Mark for deletion if outside boundaries
    const boundary = Boundary.getInstance();
    if (!boundary.isInBounds(this.position, this.radius)) {
        this.markedForDeletion = true;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
      ctx.save();
      
      // Draw energy trail behind projectile
      const trailLength = 3;
      const direction = this.velocity.normalize().scale(-1);
      
      for (let i = 0; i < trailLength; i++) {
        const trailPos = this.position.add(direction.scale(i * 3));
        const alpha = 0.4 - (i * 0.1);
        const size = this.radius - i;
        
        if (this.explosive) {
          // Orange/red trail for explosive projectiles
          const gradient = ctx.createRadialGradient(
            trailPos.x, trailPos.y, 0,
            trailPos.x, trailPos.y, size * 2
          );
          gradient.addColorStop(0, `rgba(255, 140, 0, ${alpha})`);
          gradient.addColorStop(1, `rgba(255, 50, 0, 0)`);
          ctx.fillStyle = gradient;
        } else if (this.isHoming) {
          // Purple trail for homing projectiles
          const gradient = ctx.createRadialGradient(
            trailPos.x, trailPos.y, 0,
            trailPos.x, trailPos.y, size * 2
          );
          gradient.addColorStop(0, `rgba(166, 74, 255, ${alpha})`);
          gradient.addColorStop(1, `rgba(166, 74, 255, 0)`);
          ctx.fillStyle = gradient;
        } else {
          // Blue trail for normal projectiles
          const gradient = ctx.createRadialGradient(
            trailPos.x, trailPos.y, 0,
            trailPos.x, trailPos.y, size * 2
          );
          gradient.addColorStop(0, `rgba(74, 158, 255, ${alpha})`);
          gradient.addColorStop(1, `rgba(74, 158, 255, 0)`);
          ctx.fillStyle = gradient;
        }
        
        ctx.beginPath();
        ctx.arc(trailPos.x, trailPos.y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // Draw glow around projectile
      if (this.explosive) {
        ctx.shadowColor = "#ff8800";
        ctx.shadowBlur = 12;
      } else if (this.isHoming) {
        ctx.shadowColor = "#a64aff";
        ctx.shadowBlur = 10;
      } else {
        ctx.shadowColor = "#4a9eff";
        ctx.shadowBlur = 8;
      }
      
      // Rotate sprite towards velocity
      ctx.translate(Math.floor(this.position.x), Math.floor(this.position.y));
      const angle = Math.atan2(this.velocity.y, this.velocity.x);
      ctx.rotate(angle);
      ctx.translate(-Math.floor(this.position.x), -Math.floor(this.position.y));
      
      this.sprite.draw(ctx, this.position);
      
      ctx.restore();
  }
}
