import { Vector2 } from '../core/Vector2';

export interface DamageNumber {
  position: Vector2;
  velocity: Vector2;
  damage: number;
  isCritical: boolean;
  lifetime: number;
  maxLifetime: number;
  alpha: number;
  scale: number;
}

export class DamageNumbersSystem {
  private numbers: DamageNumber[] = [];
  private readonly maxLifetime = 1.0; // Sekunden
  private readonly riseSpeed = 80; // Pixel pro Sekunde
  private readonly spreadX = 30; // Horizontale Streuung

  public spawn(position: Vector2, damage: number, isCritical: boolean = false): void {
    const number: DamageNumber = {
      position: new Vector2(position.x, position.y),
      velocity: new Vector2(
        (Math.random() - 0.5) * this.spreadX,
        -this.riseSpeed
      ),
      damage: Math.round(damage),
      isCritical,
      lifetime: 0,
      maxLifetime: this.maxLifetime,
      alpha: 1,
      scale: isCritical ? 1.5 : 1
    };

    this.numbers.push(number);
  }

  public update(dt: number): void {
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const num = this.numbers[i];
      
      // Update position
      num.position.x += num.velocity.x * dt;
      num.position.y += num.velocity.y * dt;
      
      // Verlangsame horizontale Bewegung
      num.velocity.x *= 0.95;
      
      // Update lifetime
      num.lifetime += dt;
      
      // Fade out
      const progress = num.lifetime / num.maxLifetime;
      num.alpha = 1 - progress;
      
      // Scale animation (größer werden, dann kleiner)
      if (progress < 0.2) {
        num.scale = (num.isCritical ? 1.5 : 1) * (1 + progress * 0.5);
      } else {
        num.scale = (num.isCritical ? 1.5 : 1) * (1 + 0.1 - (progress - 0.2) * 0.3);
      }
      
      // Remove wenn abgelaufen
      if (num.lifetime >= num.maxLifetime) {
        this.numbers.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    
    this.numbers.forEach(num => {
      ctx.globalAlpha = num.alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Font und Farbe basierend auf Typ - Pixel Art Style
      if (num.isCritical) {
        ctx.font = `${Math.floor(32 * num.scale)}px VT323`;
        ctx.fillStyle = '#fde047'; // pixel-yellow-light
        ctx.strokeStyle = '#7c2d12'; // dark brown/red
        ctx.lineWidth = 4;
        ctx.shadowBlur = 0; // No blur for pixel art
      } else {
        ctx.font = `${Math.floor(24 * num.scale)}px VT323`;
        ctx.fillStyle = '#fafafa'; // pixel-white
        ctx.strokeStyle = '#0a0a0a'; // pixel-black
        ctx.lineWidth = 3;
        ctx.shadowBlur = 0;
      }
      
      // Outline - thicker for pixel style
      ctx.strokeText(num.damage.toString(), num.position.x, num.position.y);
      // Fill
      ctx.fillText(num.damage.toString(), num.position.x, num.position.y);
    });
    
    ctx.restore();
  }

  public clear(): void {
    this.numbers = [];
  }
}

export class ComboCounter {
  private combo: number = 0;
  private comboTimer: number = 0;
  private readonly comboTimeout = 3.0; // Sekunden bis Combo resettet
  private highestCombo: number = 0;
  private multiplier: number = 1;
  
  public addKill(): void {
    this.combo++;
    this.comboTimer = this.comboTimeout;
    
    if (this.combo > this.highestCombo) {
      this.highestCombo = this.combo;
    }
    
    // Berechne Multiplikator
    this.updateMultiplier();
  }

  private updateMultiplier(): void {
    // Multiplikator steigt mit Combo
    if (this.combo < 10) {
      this.multiplier = 1;
    } else if (this.combo < 25) {
      this.multiplier = 1.5;
    } else if (this.combo < 50) {
      this.multiplier = 2;
    } else if (this.combo < 100) {
      this.multiplier = 2.5;
    } else {
      this.multiplier = 3;
    }
  }

  public update(dt: number): void {
    if (this.combo > 0) {
      this.comboTimer -= dt;
      
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }
  }

  public getCombo(): number {
    return this.combo;
  }

  public getMultiplier(): number {
    return this.multiplier;
  }

  public getHighestCombo(): number {
    return this.highestCombo;
  }

  public getTimeRemaining(): number {
    return Math.max(0, this.comboTimer);
  }

  public reset(): void {
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
  }

  public render(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    if (this.combo === 0) return;

    ctx.save();
    
    // Background - Pixel Panel (moved to left middle position)
    const bgWidth = 200;
    const bgHeight = 80;
    const borderWidth = 4;
    
    // Position adjustment to avoid overlap with top-left HUD
    // Move it down from the top-left corner
    const adjustedX = x;
    const adjustedY = y + 120; // Move down to avoid overlap
    
    ctx.fillStyle = '#262626'; // pixel-gray-dark
    ctx.fillRect(adjustedX, adjustedY, bgWidth, bgHeight);
    
    // Border mit Farbe basierend auf Combo - Pixel Art Style
    let borderColor = '#fafafa'; // white
    if (this.combo >= 100) borderColor = '#a855f7'; // pixel-purple
    else if (this.combo >= 50) borderColor = '#dc2626'; // pixel-red
    else if (this.combo >= 25) borderColor = '#f97316'; // pixel-orange
    else if (this.combo >= 10) borderColor = '#eab308'; // pixel-yellow
    
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(adjustedX, adjustedY, bgWidth, bgHeight);
    
    // Inner shadow effect (pixel style)
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 2;
    ctx.strokeRect(adjustedX + borderWidth, adjustedY + borderWidth, bgWidth - borderWidth * 2, bgHeight - borderWidth * 2);
    
    // Combo-Zahl
    ctx.font = '48px VT323';
    ctx.fillStyle = borderColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = 0; // No blur
    // Outline
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 3;
    ctx.strokeText(`${this.combo}X`, adjustedX + bgWidth / 2, adjustedY + 32);
    ctx.fillText(`${this.combo}X`, adjustedX + bgWidth / 2, adjustedY + 32);
    
    // "COMBO" Text
    ctx.font = '16px VT323';
    ctx.fillStyle = '#fafafa';
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 2;
    ctx.strokeText('COMBO', adjustedX + bgWidth / 2, adjustedY + 12);
    ctx.fillText('COMBO', adjustedX + bgWidth / 2, adjustedY + 12);
    
    // Multiplikator
    if (this.multiplier > 1) {
      ctx.font = '14px VT323';
      ctx.fillStyle = '#4ade80'; // pixel-green-light
      ctx.strokeStyle = '#0a0a0a';
      ctx.lineWidth = 2;
      const text = `${this.multiplier.toFixed(1)}X XP/GOLD`;
      ctx.strokeText(text, adjustedX + bgWidth / 2, adjustedY + 58);
      ctx.fillText(text, adjustedX + bgWidth / 2, adjustedY + 58);
    }
    
    // Timer-Bar - Pixel Style
    const timerProgress = this.comboTimer / this.comboTimeout;
    const timerWidth = bgWidth - 16;
    const timerHeight = 8;
    const timerX = adjustedX + 8;
    const timerY = adjustedY + bgHeight - 12;
    
    // Background border
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 2;
    ctx.strokeRect(timerX, timerY, timerWidth, timerHeight);
    
    // Background fill
    ctx.fillStyle = '#1a1a1a'; // pixel-gray-darker
    ctx.fillRect(timerX + 2, timerY + 2, timerWidth - 4, timerHeight - 4);
    
    // Progress
    const progressColor = timerProgress < 0.3 ? '#dc2626' : '#22c55e'; // pixel-red : pixel-green
    ctx.fillStyle = progressColor;
    ctx.fillRect(timerX + 2, timerY + 2, (timerWidth - 4) * timerProgress, timerHeight - 4);
    
    ctx.restore();
  }
}
