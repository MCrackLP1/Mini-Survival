import { Player } from "../entities/Player";
import { Enemy } from "../entities/Enemy";
import { Boss } from "../entities/Boss";
import { Projectile } from "../entities/Projectile";
import { ParticleSystem } from "./ParticleSystem";
import { ScreenShake } from "./ScreenShake";
import { AudioManager } from "./AudioManager";
import { GameConfig } from "./GameConfig";
import { DamageNumbersSystem } from "../ui/DamageNumbers";
import { Character } from "../entities/Character";

/**
 * Helper functions for combat mechanics to reduce code duplication
 */
export class CombatHelpers {
  /**
   * Handle damage to an enemy with all effects (damage numbers, particles, sound)
   */
  static handleProjectileHit(
    projectile: Projectile,
    enemy: Enemy | Boss,
    playerCharacter: Character | null,
    damageNumbers: DamageNumbersSystem,
    particleSystem: ParticleSystem,
    screenShake: ScreenShake,
    audioManager: AudioManager,
    achievementSystem?: any
  ): { isCritical: boolean; damage: number } {
    // Check for critical hit
    const isCritical = Math.random() < (playerCharacter?.getCritChance() || 0.1);
    let damage = projectile.damage;
    
    if (isCritical) {
      damage *= (playerCharacter?.getCritDamage() || 2);
      if (achievementSystem) {
        achievementSystem.incrementStat('criticalHits', 1);
      }
    }
    
    enemy.takeDamage(damage);
    projectile.hitEnemies.add(enemy.id);
    
    // Damage numbers
    damageNumbers.spawn(enemy.position, damage, isCritical);
    
    // Hit effect - enhanced with critical hit particles
    if (isCritical) {
      particleSystem.emit("criticalHit", enemy.position);
      screenShake.mediumShake();
    } else {
      particleSystem.emit("hit", enemy.position);
      screenShake.smallShake();
    }
    audioManager.playHit();
    
    return { isCritical, damage };
  }

  /**
   * Handle explosive projectile damage in an area
   */
  static handleExplosion(
    position: any,
    damage: number,
    radius: number,
    enemies: Enemy[],
    boss: Boss | null,
    particleSystem: ParticleSystem,
    screenShake: ScreenShake,
    audioManager: AudioManager
  ): void {
    particleSystem.emit("explosion", position);
    screenShake.mediumShake();
    audioManager.playExplosion();
    
    // Damage all enemies in radius
    for (const enemy of enemies) {
      if (enemy.position.distanceTo(position) <= radius) {
        enemy.takeDamage(damage * GameConfig.COMBAT.EXPLOSION_SPLASH_MULTIPLIER);
      }
    }
    
    // Damage boss if in radius
    if (boss && boss.position.distanceTo(position) <= radius) {
      boss.takeDamage(damage * GameConfig.COMBAT.EXPLOSION_SPLASH_MULTIPLIER);
    }
  }

  /**
   * Trigger boss death sequence with multiple explosions
   * Returns timeout IDs for cleanup if needed
   */
  static triggerBossDeathSequence(
    boss: Boss,
    particleSystem: ParticleSystem,
    screenShake: ScreenShake,
    audioManager: AudioManager
  ): number[] {
    const timeoutIds: number[] = [];
    for (let i = 0; i < GameConfig.VISUAL.BOSS_DEATH_EXPLOSIONS; i++) {
      const timeoutId = window.setTimeout(() => {
        particleSystem.emit("explosion", boss.position);
        screenShake.largeShake();
        audioManager.playExplosion();
      }, i * GameConfig.VISUAL.BOSS_DEATH_EXPLOSION_DELAY);
      timeoutIds.push(timeoutId);
    }
    return timeoutIds;
  }

  /**
   * Handle player-enemy collision with damage and knockback
   */
  static handlePlayerEnemyCollision(
    player: Player,
    enemy: Enemy | Boss,
    dt: number,
    enemyDt: number,
    pushForce: number,
    screenShake: ScreenShake
  ): void {
    player.takeDamage(enemy.damage * enemyDt);
    const push = player.position.sub(enemy.position).normalize().scale(pushForce * dt);
    player.position = player.position.add(push);
    screenShake.smallShake();
  }
}

