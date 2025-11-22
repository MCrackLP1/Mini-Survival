import { GameConfig } from "../core/GameConfig";

export interface MetaStats {
  gold: number;
  hpLevel: number;
  damageLevel: number;
  speedLevel: number;
}

const DEFAULT_STATS: MetaStats = {
  gold: 0,
  hpLevel: 0,
  damageLevel: 0,
  speedLevel: 0,
};

export class Progression {
  stats: MetaStats;

  constructor() {
    this.stats = this.load();
  }

  load(): MetaStats {
    const saved = localStorage.getItem("roguelite_save_v2"); // Bump version
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migration or fallback could go here, simple overwrite for now
      return { ...DEFAULT_STATS, ...parsed };
    }
    return { ...DEFAULT_STATS };
  }

  save() {
    localStorage.setItem("roguelite_save_v2", JSON.stringify(this.stats));
  }

  reset() {
    this.stats = { ...DEFAULT_STATS };
    this.save();
  }
  
  addGold(amount: number) {
      this.stats.gold += amount;
      this.save();
  }
  
  // Helpers for values
  getStartHp(): number {
      // +10% HP per level
      return GameConfig.PLAYER.BASE_HP * (1 + this.stats.hpLevel * 0.1); 
  }

  getStartDamage(): number {
      // +10% Damage per level
      return GameConfig.PLAYER.BASE_DAMAGE * (1 + this.stats.damageLevel * 0.1);
  }

  getMovementSpeed(): number {
      // +5% Speed per level
      return GameConfig.PLAYER.BASE_SPEED * (1 + this.stats.speedLevel * 0.05);
  }

  // Upgrade Actions
  // Costs could also scale: 100 * (level + 1)
  
  getHpUpgradeCost(): number {
      return 100 * (this.stats.hpLevel + 1);
  }

  upgradeHp(): boolean {
      const cost = this.getHpUpgradeCost();
      if (this.stats.gold >= cost) {
          this.stats.gold -= cost;
          this.stats.hpLevel++;
          this.save();
          return true;
      }
      return false;
  }

  getDamageUpgradeCost(): number {
      return 150 * (this.stats.damageLevel + 1);
  }

  upgradeDamage(): boolean {
      const cost = this.getDamageUpgradeCost();
      if (this.stats.gold >= cost) {
          this.stats.gold -= cost;
          this.stats.damageLevel++;
          this.save();
          return true;
      }
      return false;
  }
  
  // Added Speed upgrade since it was in stats but not upgradeable before? 
  // Or I'll just add it as an option.
  getSpeedUpgradeCost(): number {
      return 120 * (this.stats.speedLevel + 1);
  }

  upgradeSpeed(): boolean {
      const cost = this.getSpeedUpgradeCost();
      if (this.stats.gold >= cost) {
          this.stats.gold -= cost;
          this.stats.speedLevel++;
          this.save();
          return true;
      }
      return false;
  }
}
