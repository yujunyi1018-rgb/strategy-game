import { CONFIG } from '../config.js';

// 地形颜色映射
const TERRAIN_COLORS = {
  [CONFIG.TERRAIN.WATER]: 0x2980b9,
  [CONFIG.TERRAIN.PLAIN]: 0x7ecf5b,
  [CONFIG.TERRAIN.FOREST]: 0x27ae60,
  [CONFIG.TERRAIN.HILL]: 0x8b7355,
  [CONFIG.TERRAIN.MOUNTAIN]: 0x7f8c8d,
  [CONFIG.TERRAIN.DESERT]: 0xf1c40f,
  [CONFIG.TERRAIN.SWAMP]: 0x6c8b5e,
};

export class MapRenderer {
  constructor(scene, mapData, factions) {
    this.scene = scene;
    this.mapData = mapData;
    this.factions = factions;
    this.tileSize = CONFIG.TILE_SIZE;
    this._render();
  }

  _render() {
    const { mapData, tileSize } = this;
    const graphics = this.scene.add.graphics();
    const factionMap = {};
    for (const f of this.factions) {
      factionMap[f.id] = f.color;
    }

    for (let y = 0; y < mapData.length; y++) {
      for (let x = 0; x < mapData[y].length; x++) {
        const tile = mapData[y][x];
        const px = x * tileSize;
        const py = y * tileSize;

        // 地形底色
        let color = TERRAIN_COLORS[tile.terrain] || 0x2c3e50;

        // 阵营覆盖色（半透明）
        graphics.fillStyle(color, 1);
        graphics.fillRect(px, py, tileSize, tileSize);

        // 网格线
        graphics.lineStyle(1, 0x000000, 0.15);
        graphics.strokeRect(px, py, tileSize, tileSize);
      }
    }

    // 渲染城市
    for (let y = 0; y < mapData.length; y++) {
      for (let x = 0; x < mapData[y].length; x++) {
        const tile = mapData[y][x];
        if (tile.city) {
          const px = x * tileSize;
          const py = y * tileSize;
          const ownerColor = factionMap[tile.ownerFactionId] || 0xcccccc;

          // 城市标记
          graphics.fillStyle(0xffffff, 1);
          graphics.fillRect(px + 8, py + 8, tileSize - 16, tileSize - 16);
          graphics.lineStyle(3, ownerColor, 1);
          graphics.strokeRect(px + 6, py + 6, tileSize - 12, tileSize - 12);
        }
      }
    }

    // 渲染首都（加星标）
    for (const faction of this.factions) {
      if (faction.capital) {
        const px = faction.capital.x * tileSize;
        const py = faction.capital.y * tileSize;
        graphics.fillStyle(0xf1c40f, 1);
        graphics.fillRect(px + 10, py + 10, tileSize - 20, tileSize - 20);
        graphics.lineStyle(3, faction.color, 1);
        graphics.strokeRect(px + 5, py + 5, tileSize - 10, tileSize - 10);
      }
    }
  }
}
