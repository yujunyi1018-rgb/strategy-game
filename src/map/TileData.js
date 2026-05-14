import { CONFIG } from '../config.js';

export class TileData {
  constructor(x, y, terrain) {
    this.x = x;
    this.y = y;
    this.terrain = terrain;
    this.elevation = 0;
    this.fertility = 0;
    this.resource = null;
    this.city = null;
    this.ownerFactionId = null;
    this.army = null;
  }

  isWalkable() {
    return this.terrain !== CONFIG.TERRAIN.WATER && this.terrain !== CONFIG.TERRAIN.MOUNTAIN;
  }

  getMovementCost() {
    const costs = {
      [CONFIG.TERRAIN.PLAIN]: 1,
      [CONFIG.TERRAIN.FOREST]: 2,
      [CONFIG.TERRAIN.HILL]: 2.5,
      [CONFIG.TERRAIN.DESERT]: 3,
      [CONFIG.TERRAIN.SWAMP]: 4,
      [CONFIG.TERRAIN.WATER]: 99,
      [CONFIG.TERRAIN.MOUNTAIN]: 99,
    };
    return costs[this.terrain] || 1;
  }

  getDefenseBonus() {
    const bonuses = {
      [CONFIG.TERRAIN.PLAIN]: 0,
      [CONFIG.TERRAIN.FOREST]: 0.15,
      [CONFIG.TERRAIN.HILL]: 0.3,
      [CONFIG.TERRAIN.MOUNTAIN]: 0.5,
      [CONFIG.TERRAIN.DESERT]: 0,
      [CONFIG.TERRAIN.SWAMP]: 0.1,
      [CONFIG.TERRAIN.WATER]: 0,
    };
    return bonuses[this.terrain] || 0;
  }
}
