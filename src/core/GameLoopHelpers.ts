import { Player } from "../entities/Player";
import { Enemy, EnemyType } from "../entities/Enemy";
import { Boss } from "../entities/Boss";
import { Pickup, PickupType } from "../entities/Pickup";
import { EnemyProjectile } from "../entities/EnemyProjectile";
import { ParticleSystem } from "./ParticleSystem";
import { AudioManager } from "./AudioManager";
import { GameConfig, MathHelpers } from "./GameConfig";
import { AchievementSystem } from "../systems/AchievementSystem";
import { ComboCounter } from "../ui/DamageNumbers";
import { Vector2 } from "./Vector2";

/**
 * Helper functions to break down the main game loop into manageable pieces
 */
export class GameLoopHelpers {
  /**
   * Update all enemies and handle their special behaviors
   */
  static updateEnemies(
    enemies: Enemy[],
    player: Player,
    dt: number,
    enemyDt: number,
    enemyProjectiles: EnemyProjectile[],
    difficultyMultiplier: number,
    particleSystem: ParticleSystem,
    audioManager: AudioManager
  ): void {
    for (const enemy of enemies) {
      const shot = enemy.update(enemyDt);
      if (shot) {
        enemyProjectiles.push(shot);
      }
      
      // Check for summoning (Necromancer)
      if (enemy.getSummonRequest()) {
        enemy.summonTimer = 0;
        const summonCount = enemy.summonCount || 2;
        
        for (let s = 0; s < summonCount; s++) {
          const angle = (Math.PI * 2 / summonCount) * s;
          const spawnPos = new Vector2(
            enemy.position.x + Math.cos(angle) * 50,
            enemy.position.y + Math.sin(angle) * 50
          );
          enemies.push(new Enemy(
            spawnPos,
            EnemyType.BASIC,
            player,
            difficultyMultiplier * 0.8
          ));
        }
        
        particleSystem.emit("levelUp", enemy.position);
        audioManager.playSound('summon');
      }
    }
  }

  /**
   * Update boss and handle special attacks and summons
   */
  static updateBoss(
    boss: Boss | null,
    enemyDt: number,
    enemyProjectiles: EnemyProjectile[],
    enemies: Enemy[],
    player: Player,
    difficultyMultiplier: number,
    particleSystem: ParticleSystem,
    audioManager: AudioManager
  ): void {
    if (!boss) return;
    
    const bossProjectile = boss.update(enemyDt);
    if (bossProjectile) {
      enemyProjectiles.push(bossProjectile);
    }
    
    // Get special projectiles from boss
    const specialProjectiles = boss.getSpecialProjectiles();
    enemyProjectiles.push(...specialProjectiles);
    
    // Boss summoning
    if (boss.shouldSummon()) {
      boss.summonCooldown = 5;
      const summonCount = boss.bossType === 'devourer' ? 5 : 3;
      
      for (let i = 0; i < summonCount; i++) {
        const angle = (Math.PI * 2 / summonCount) * i;
        const spawnPos = new Vector2(
          boss.position.x + Math.cos(angle) * 100,
          boss.position.y + Math.sin(angle) * 100
        );
        enemies.push(new Enemy(
          spawnPos,
          EnemyType.BASIC,
          player,
          difficultyMultiplier
        ));
      }
      
      particleSystem.emit("levelUp", boss.position);
      audioManager.playSound('summon');
    }
  }

  /**
   * Handle enemy death - drops, effects, achievements
   */
  static handleEnemyDeath(
    enemy: Enemy,
    pickups: Pickup[],
    comboCounter: ComboCounter | null,
    achievementSystem: AchievementSystem,
    particleSystem: ParticleSystem,
    audioManager: AudioManager,
    player: Player,
    enemies: Enemy[]
  ): void {
    // Achievement tracking
    achievementSystem.incrementStat('totalKills', 1);
    achievementSystem.incrementStat('damageDealt', enemy.maxHealth);
    
    // Combo counter
    if (comboCounter) {
      comboCounter.addKill();
    }
    
    // Special death handling
    if (enemy.type === EnemyType.BOMBER) {
      particleSystem.emit("explosion", enemy.position);
      audioManager.playExplosion();
      
      const explosionRadius = enemy.explosionRadius || 100;
      const explosionDamage = enemy.explosionDamage || 50;
      
      if (enemy.position.distanceTo(player.position) <= explosionRadius) {
        player.takeDamage(explosionDamage);
      }
      
      for (const otherEnemy of enemies) {
        if (otherEnemy !== enemy && enemy.position.distanceTo(otherEnemy.position) <= explosionRadius) {
          otherEnemy.takeDamage(explosionDamage);
        }
      }
    } else {
      particleSystem.emit("blood", enemy.position);
      audioManager.playEnemyDeath();
    }
    
    // Drop Logic with combo multiplier
    const multiplier = comboCounter ? comboCounter.getMultiplier() : 1;
    const dropType = MathHelpers.rollDrop();
    
    if (dropType === 'gold') {
      const goldValue = Math.floor(GameConfig.DROPS.VALUE_GOLD * multiplier);
      pickups.push(new Pickup(enemy.position.copy(), PickupType.GOLD, goldValue));
    } else if (dropType === 'xp') {
      const xpValue = Math.floor(enemy.xpValue * multiplier);
      pickups.push(new Pickup(enemy.position.copy(), PickupType.XP, xpValue));
    }
  }

  /**
   * Handle boss death - epic effects and drops
   */
  static handleBossDeath(
    boss: Boss,
    pickups: Pickup[],
    comboCounter: ComboCounter | null,
    achievementSystem: AchievementSystem,
    waveNumber: number
  ): void {
    // Achievement tracking
    achievementSystem.incrementStat('bossesKilled', 1);
    achievementSystem.incrementStat('totalKills', 1);
    achievementSystem.incrementStat('damageDealt', boss.maxHealth);
    
    // Combo counter
    if (comboCounter) {
      comboCounter.addKill();
    }
    
    // Boss drops with combo multiplier
    const multiplier = comboCounter ? comboCounter.getMultiplier() : 1;
    const dropCount = 10 + waveNumber;
    
    for (let i = 0; i < dropCount; i++) {
      const angle = (Math.PI * 2 / dropCount) * i;
      const distance = 50 + Math.random() * 50;
      const dropPos = new Vector2(
        boss.position.x + Math.cos(angle) * distance,
        boss.position.y + Math.sin(angle) * distance
      );
      
      if (i < dropCount * 0.3) {
        pickups.push(new Pickup(
          dropPos,
          PickupType.GOLD,
          Math.floor(GameConfig.DROPS.VALUE_GOLD * 5 * multiplier)
        ));
      } else {
        pickups.push(new Pickup(
          dropPos,
          PickupType.XP,
          Math.floor(boss.xpValue / dropCount * multiplier)
        ));
      }
    }
  }
}

