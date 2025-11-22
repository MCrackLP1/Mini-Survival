import { Vector2 } from '../core/Vector2';
import { Entity } from '../entities/Entity';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Boss } from '../entities/Boss';
import { Pickup } from '../entities/Pickup';

export class MiniMap {
  private width: number = 200;
  private height: number = 200;
  private x: number;
  private y: number;
  private worldWidth: number;
  private worldHeight: number;
  private scale: number;
  private padding: number = 20;
  private isVisible: boolean = true;

  constructor(
    canvasWidth: number,
    canvasHeight: number,
    worldWidth: number,
    worldHeight: number
  ) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    
    // Position in der oberen rechten Ecke
    this.x = canvasWidth - this.width - this.padding;
    this.y = this.padding;
    
    // Berechne Skalierung
    this.scale = Math.min(
      this.width / this.worldWidth,
      this.height / this.worldHeight
    );
  }

  public toggle(): void {
    this.isVisible = !this.isVisible;
  }

  public updateSize(canvasWidth: number, canvasHeight: number): void {
    this.x = canvasWidth - this.width - this.padding;
    this.y = this.padding;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    player: Player,
    enemies: Enemy[],
    pickups: Pickup[]
  ): void {
    if (!this.isVisible) return;

    ctx.save();

    const borderWidth = 4;

    // Background
    ctx.fillStyle = '#262626'; // pixel-gray-dark
    ctx.fillRect(this.x, this.y, this.width, this.height);

    // Border - Pixel Art Style
    ctx.strokeStyle = '#60a5fa'; // pixel-blue-light
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(this.x, this.y, this.width, this.height);
    
    // Inner shadow
    ctx.strokeStyle = '#0a0a0a'; // pixel-black
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x + borderWidth, this.y + borderWidth, this.width - borderWidth * 2, this.height - borderWidth * 2);

    // Title - Pixel Font
    ctx.font = '20px VT323';
    ctx.fillStyle = '#fafafa'; // pixel-white
    ctx.textAlign = 'center';
    // Outline
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 2;
    ctx.strokeText('MAP', this.x + this.width / 2, this.y - 8);
    ctx.fillText('MAP', this.x + this.width / 2, this.y - 8);

    // Clip to minimap bounds
    ctx.beginPath();
    ctx.rect(this.x, this.y, this.width, this.height);
    ctx.clip();

    // Render Pickups (kleinste Größe) - Pixel colors
    pickups.forEach(pickup => {
      this.renderEntity(ctx, pickup, pickup.type === 'gold' ? '#eab308' : '#06b6d4', 2); // pixel-yellow : pixel-cyan
    });

    // Render Enemies - Pixel colors
    enemies.forEach(enemy => {
      const isBoss = enemy instanceof Boss;
      const color = isBoss ? '#a855f7' : '#dc2626'; // pixel-purple : pixel-red
      const size = isBoss ? 8 : 3;
      const pulse = isBoss;
      
      this.renderEntity(ctx, enemy, color, size, pulse);
    });

    // Render Player (immer sichtbar) - Pixel color
    this.renderEntity(ctx, player, '#22c55e', 5, false, true); // pixel-green

    // View range indicator (optional)
    // this.renderViewRange(ctx, player);

    ctx.restore();
  }

  private renderEntity(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    color: string,
    size: number,
    pulse: boolean = false,
    isPlayer: boolean = false
  ): void {
    const mapX = this.x + (entity.position.x * this.scale);
    const mapY = this.y + (entity.position.y * this.scale);

    // Prüfe ob innerhalb der Minimap
    if (
      mapX < this.x ||
      mapX > this.x + this.width ||
      mapY < this.y ||
      mapY > this.y + this.height
    ) {
      return;
    }

    ctx.fillStyle = color;
    
    // Pulse-Effekt für Bosse - Pixel Style (stepped animation)
    if (pulse) {
      const pulseStep = Math.floor(Date.now() / 250) % 2; // 0 or 1
      const pulseSize = size + pulseStep * 2;
      
      // Draw square instead of circle for pixel look
      ctx.fillRect(mapX - pulseSize, mapY - pulseSize, pulseSize * 2, pulseSize * 2);
      
      // Pixel outline
      ctx.strokeStyle = '#0a0a0a'; // pixel-black
      ctx.lineWidth = 1;
      ctx.strokeRect(mapX - pulseSize, mapY - pulseSize, pulseSize * 2, pulseSize * 2);
    } else if (isPlayer) {
      // Pixel-style triangle for player
      ctx.save();
      ctx.translate(mapX, mapY);
      
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(-size, size);
      ctx.lineTo(size, size);
      ctx.closePath();
      ctx.fill();
      
      // Pixel Outline
      ctx.strokeStyle = '#0a0a0a'; // pixel-black
      ctx.lineWidth = 2;
      ctx.stroke();
      
      ctx.restore();
    } else {
      // Pixel squares instead of circles
      ctx.fillRect(mapX - size, mapY - size, size * 2, size * 2);
      
      // Pixel outline
      if (size >= 2) {
        ctx.strokeStyle = '#0a0a0a';
        ctx.lineWidth = 1;
        ctx.strokeRect(mapX - size, mapY - size, size * 2, size * 2);
      }
    }
  }

  private renderViewRange(ctx: CanvasRenderingContext2D, player: Player): void {
    // Zeigt den sichtbaren Bereich um den Spieler - Pixel Style
    const mapX = this.x + (player.position.x * this.scale);
    const mapY = this.y + (player.position.y * this.scale);
    const viewRadius = 300 * this.scale; // Annahme: 300px Sichtweite

    ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)'; // pixel-green with transparency
    ctx.lineWidth = 2;
    // Square instead of circle for pixel look
    ctx.strokeRect(mapX - viewRadius, mapY - viewRadius, viewRadius * 2, viewRadius * 2);
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  public getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  public isPointInside(x: number, y: number): boolean {
    return (
      x >= this.x &&
      x <= this.x + this.width &&
      y >= this.y &&
      y <= this.y + this.height
    );
  }
}

// Erweiterte Version mit Fog of War
export class MiniMapWithFog extends MiniMap {
  private exploredAreas: boolean[][] = [];
  private fogResolution: number = 20; // Größe der Fog-Tiles

  constructor(
    canvasWidth: number,
    canvasHeight: number,
    worldWidth: number,
    worldHeight: number
  ) {
    super(canvasWidth, canvasHeight, worldWidth, worldHeight);
    this.initializeFog(worldWidth, worldHeight);
  }

  private initializeFog(worldWidth: number, worldHeight: number): void {
    const tilesX = Math.ceil(worldWidth / this.fogResolution);
    const tilesY = Math.ceil(worldHeight / this.fogResolution);

    for (let y = 0; y < tilesY; y++) {
      this.exploredAreas[y] = [];
      for (let x = 0; x < tilesX; x++) {
        this.exploredAreas[y][x] = false;
      }
    }
  }

  public updateFog(playerPosition: Vector2, visionRadius: number): void {
    const tileX = Math.floor(playerPosition.x / this.fogResolution);
    const tileY = Math.floor(playerPosition.y / this.fogResolution);
    const tileRadius = Math.ceil(visionRadius / this.fogResolution);

    for (let y = tileY - tileRadius; y <= tileY + tileRadius; y++) {
      for (let x = tileX - tileRadius; x <= tileX + tileRadius; x++) {
        if (
          y >= 0 &&
          y < this.exploredAreas.length &&
          x >= 0 &&
          x < this.exploredAreas[0].length
        ) {
          // Prüfe Distanz
          const dx = x - tileX;
          const dy = y - tileY;
          if (dx * dx + dy * dy <= tileRadius * tileRadius) {
            this.exploredAreas[y][x] = true;
          }
        }
      }
    }
  }

  public renderFog(ctx: CanvasRenderingContext2D): void {
    const mapSize = this.getSize();
    const mapPos = this.getPosition();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';

    for (let y = 0; y < this.exploredAreas.length; y++) {
      for (let x = 0; x < this.exploredAreas[0].length; x++) {
        if (!this.exploredAreas[y][x]) {
          const worldX = x * this.fogResolution;
          const worldY = y * this.fogResolution;
          
          const scale = Math.min(
            mapSize.width / (this.exploredAreas[0].length * this.fogResolution),
            mapSize.height / (this.exploredAreas.length * this.fogResolution)
          );

          const mapX = mapPos.x + worldX * scale;
          const mapY = mapPos.y + worldY * scale;
          const tileSize = this.fogResolution * scale;

          ctx.fillRect(mapX, mapY, tileSize, tileSize);
        }
      }
    }
  }
}
