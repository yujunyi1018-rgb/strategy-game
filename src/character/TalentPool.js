import { RNG } from '../utils/RNG.js';
import { CONFIG } from '../config.js';

// 人才刷新池：定期生成在野人才
export class TalentPool {
  constructor(charManager, mapData) {
    this.charManager = charManager;
    this.mapData = mapData;
    this.rng = new RNG();
    this.lastRefreshDay = 0;
    this.refreshInterval = CONFIG.TALENT_REFRESH_DAYS;
  }

  // 检查是否该刷新
  check(totalDays) {
    if (totalDays < this.lastRefreshDay + this.refreshInterval[0]) return [];

    const nextRefresh = this.rng.nextInt(this.refreshInterval[0], this.refreshInterval[1]);
    if (totalDays >= this.lastRefreshDay + nextRefresh) {
      this.lastRefreshDay = totalDays;
      return this._spawnTalents();
    }
    return [];
  }

  _spawnTalents() {
    const count = this.rng.nextInt(1, 3);
    const spawned = [];

    for (let i = 0; i < count; i++) {
      const talent = this.charManager.generateWanderingTalent();
      spawned.push(talent);
    }

    return spawned;
  }
}
