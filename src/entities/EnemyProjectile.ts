import { Entity } from "./Entity";
import { Vector2 } from "../core/Vector2";
import { Sprite } from "../core/Sprite";
import { Assets } from "../core/Assets";
import { Boundary } from "../core/Boundary";

export class EnemyProjectile extends Entity {
  velocity: Vector2;
  damage: number;
  duration: number = 3.0; 
  sprite: Sprite;

  constructor(position: Vector2, velocity: Vector2, damage: number = 5) {
    super(position, 4);
    this.velocity = velocity;
    this.damage = damage;
    
    this.sprite = new Sprite(Assets.enemyProjectile(), 2);
    this.sprite.addAnimation("idle", [{x:0, y:0, w:8, h:8, duration: 100}]);
    this.sprite.play("idle");
  }

  update(dt: number): void {
    this.position = this.position.add(this.velocity.scale(dt));
    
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
    
    // Draw red energy trail
    const trailLength = 2;
    const direction = this.velocity.normalize().scale(-1);
    
    for (let i = 0; i < trailLength; i++) {
      const trailPos = this.position.add(direction.scale(i * 2.5));
      const alpha = 0.3 - (i * 0.12);
      const size = this.radius - i * 0.5;
      
      const gradient = ctx.createRadialGradient(
        trailPos.x, trailPos.y, 0,
        trailPos.x, trailPos.y, size * 2
      );
      gradient.addColorStop(0, `rgba(255, 50, 50, ${alpha})`);
      gradient.addColorStop(1, `rgba(255, 50, 50, 0)`);
      ctx.fillStyle = gradient;
      
      ctx.beginPath();
      ctx.arc(trailPos.x, trailPos.y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Red glow for enemy projectiles
    ctx.shadowColor = "#ff3232";
    ctx.shadowBlur = 10;
    
    this.sprite.draw(ctx, this.position);
    
    ctx.restore();
  }
}

