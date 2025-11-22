import { Enemy, EnemyType } from "../entities/Enemy";
import { Player } from "../entities/Player";
import { Vector2 } from "../core/Vector2";

export class Spawner {
  private timeSinceLastSpawn: number = 0;
  private screenWidth: number;
  private screenHeight: number;
  
  constructor(width: number, height: number) {
      this.screenWidth = width;
      this.screenHeight = height;
  }
  
  update(dt: number, player: Player, enemies: Enemy[], difficultyMultiplier: number) {
      this.timeSinceLastSpawn += dt;
      
      // Spawn rate increases with difficulty (capped)
      // Start slower (2.0s) and decrease to 0.3s at max
      const targetSpawnRate = Math.max(0.3, 2.0 - (difficultyMultiplier - 1) * 0.3);
      
      if (this.timeSinceLastSpawn >= targetSpawnRate) {
          this.spawn(player, enemies, difficultyMultiplier);
          this.timeSinceLastSpawn = 0;
      }
  }
  
  resize(width: number, height: number) {
      this.screenWidth = width;
      this.screenHeight = height;
  }
  
  private getSpawnPos(): Vector2 {
      const side = Math.floor(Math.random() * 4); // 0: top, 1: right, 2: bottom, 3: left
      
      switch(side) {
          case 0: // top
             return new Vector2(Math.random() * this.screenWidth, -50);
          case 1: // right
             return new Vector2(this.screenWidth + 50, Math.random() * this.screenHeight);
          case 2: // bottom
             return new Vector2(Math.random() * this.screenWidth, this.screenHeight + 50);
          case 3: // left
          default:
             return new Vector2(-50, Math.random() * this.screenHeight);
      }
  }
  
  private spawn(player: Player, enemies: Enemy[], difficulty: number) {
      const rand = Math.random();
      
      // Logic based on difficulty
      // As difficulty rises, chance for stronger enemies rises.
      
      // Assassin: High diff only
      if (rand < 0.05 && difficulty > 2.5) {
          enemies.push(new Enemy(this.getSpawnPos(), EnemyType.ASSASSIN, player, difficulty));
          return;
      }
      
      // Necromancer: Medium-high diff
      if (rand < 0.08 && difficulty > 2.0) {
          enemies.push(new Enemy(this.getSpawnPos(), EnemyType.NECROMANCER, player, difficulty));
          return;
      }
      
      // Bomber: Medium diff
      if (rand < 0.12 && difficulty > 1.5) {
          enemies.push(new Enemy(this.getSpawnPos(), EnemyType.BOMBER, player, difficulty));
          return;
      }
      
      // Swarmers: High diff only
      if (rand < 0.15 && difficulty > 1.5) {
          const center = this.getSpawnPos();
          const count = 3 + Math.floor(Math.random() * 3); 
          
          for(let i=0; i<count; i++) {
              const offset = new Vector2((Math.random()-0.5)*50, (Math.random()-0.5)*50);
              enemies.push(new Enemy(center.add(offset), EnemyType.SWARMER, player, difficulty));
          }
          return;
      }
      
      // Shooter
      if (rand > 0.85 && difficulty > 1.2) {
          enemies.push(new Enemy(this.getSpawnPos(), EnemyType.SHOOTER, player, difficulty));
          return;
      }
      
      // Tank
      if (rand > 0.95 && difficulty > 2.0) {
          enemies.push(new Enemy(this.getSpawnPos(), EnemyType.TANK, player, difficulty));
          return;
      }
      
      // Fast
      if (rand > 0.6) {
          enemies.push(new Enemy(this.getSpawnPos(), EnemyType.FAST, player, difficulty));
          return;
      }
      
      // Basic
      enemies.push(new Enemy(this.getSpawnPos(), EnemyType.BASIC, player, difficulty));
  }
}
