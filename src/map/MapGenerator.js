import { createNoise2D } from 'simplex-noise';
import { CONFIG } from '../config.js';
import { TileData } from './TileData.js';
import { RNG } from '../utils/RNG.js';

export class MapGenerator {
  static generate(width, height, seed) {
    const rng = new RNG(seed);
    const noise2D = createNoise2D();

    // 生成地形
    const map = this._generateTerrain(width, height, noise2D, rng);

    return map;
  }

  static _generateTerrain(width, height, noise2D, rng) {
    const map = [];
    // 多频谱噪声
    const freq1 = 0.015, freq2 = 0.03, freq3 = 0.06;
    const offsetX = rng.nextFloat(0, 1000);
    const offsetY = rng.nextFloat(0, 1000);

    for (let y = 0; y < height; y++) {
      const row = [];
      for (let x = 0; x < width; x++) {
        const nx = x + offsetX;
        const ny = y + offsetY;

        // 叠加噪声生成地形高度
        const val =
          noise2D(nx * freq1, ny * freq1) * 0.5 +
          noise2D(nx * freq2, ny * freq2) * 0.3 +
          noise2D(nx * freq3, ny * freq3) * 0.2;

        const elevation = (val + 1) / 2; // 归一化到 0-1
        const fertNoise = (noise2D(nx * 0.02 + 500, ny * 0.02 + 500) + 1) / 2;

        let terrain;
        if (elevation < 0.3) terrain = CONFIG.TERRAIN.WATER;
        else if (elevation < 0.45) terrain = CONFIG.TERRAIN.PLAIN;
        else if (elevation < 0.55) terrain = CONFIG.TERRAIN.FOREST;
        else if (elevation < 0.7) terrain = CONFIG.TERRAIN.HILL;
        else terrain = CONFIG.TERRAIN.MOUNTAIN;

        // 沙漠带
        if (elevation > 0.35 && elevation < 0.55 && fertNoise < 0.25) {
          terrain = CONFIG.TERRAIN.DESERT;
        }

        // 沼泽（近水低洼）
        if (elevation > 0.25 && elevation < 0.4 && fertNoise > 0.75) {
          terrain = CONFIG.TERRAIN.SWAMP;
        }

        const tile = new TileData(x, y, terrain);
        tile.elevation = elevation;
        tile.fertility = fertNoise;
        row.push(tile);
      }
      map.push(row);
    }

    // 元胞自动机：平滑地形
    this._cellularSmooth(map, width, height, 3);
    // 清除小水体
    this._removeSmallWaterBodies(map, width, height, rng);

    return map;
  }

  static _cellularSmooth(map, width, height, iterations) {
    for (let iter = 0; iter < iterations; iter++) {
      const newMap = map.map(row => row.map(tile => {
        const nt = new TileData(tile.x, tile.y, tile.terrain);
        Object.assign(nt, tile);
        return nt;
      }));
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const counts = {};
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const t = map[ny][nx].terrain;
                counts[t] = (counts[t] || 0) + 1;
              }
            }
          }
          // 取周围最多的地形（如果超过半数）
          const max = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
          if (max && max[1] >= 5) {
            newMap[y][x].terrain = max[0];
          }
        }
      }
      map.splice(0, map.length, ...newMap);
    }
  }

  static _removeSmallWaterBodies(map, width, height, rng) {
    // 标记所有水域
    const visited = Array.from({ length: height }, () => Array(width).fill(false));
    const waterBodies = [];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (map[y][x].terrain === CONFIG.TERRAIN.WATER && !visited[y][x]) {
          const body = [];
          const stack = [[x, y]];
          visited[y][x] = true;
          while (stack.length) {
            const [cx, cy] = stack.pop();
            body.push([cx, cy]);
            for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
              const nx = cx + dx, ny = cy + dy;
              if (nx >= 0 && nx < width && ny >= 0 && ny < height &&
                  map[ny][nx].terrain === CONFIG.TERRAIN.WATER && !visited[ny][nx]) {
                visited[ny][nx] = true;
                stack.push([nx, ny]);
              }
            }
          }
          waterBodies.push(body);
        }
      }
    }

    // 移除小水体（< 10格），替换为周围最常见地形
    for (const body of waterBodies) {
      if (body.length < 10) {
        for (const [x, y] of body) {
          const neighbors = [];
          for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              neighbors.push(map[ny][nx].terrain);
            }
          }
          const counts = {};
          let maxCount = 0, maxTerrain = CONFIG.TERRAIN.PLAIN;
          for (const t of neighbors) {
            counts[t] = (counts[t] || 0) + 1;
            if (counts[t] > maxCount) { maxCount = counts[t]; maxTerrain = t; }
          }
          if (maxTerrain === CONFIG.TERRAIN.WATER) maxTerrain = CONFIG.TERRAIN.PLAIN;
          map[y][x].terrain = maxTerrain;
        }
      }
    }
  }
}
