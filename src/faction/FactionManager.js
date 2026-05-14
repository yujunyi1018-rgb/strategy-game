import { Faction } from './Faction.js';
import { CONFIG } from '../config.js';
import { NameGenerator } from '../utils/NameGenerator.js';
import { RNG } from '../utils/RNG.js';

export class FactionManager {
  constructor() {
    this.factions = [];
  }

  generateFactions(mapData) {
    const height = mapData.length;
    const width = mapData[0].length;
    const rng = new RNG();
    const nameGen = new NameGenerator(rng);

    // 在地图上寻找适合建城的可通行区域（avoid edges）
    const candidates = [];
    const margin = 5;
    for (let y = margin; y < height - margin; y++) {
      for (let x = margin; x < width - margin; x++) {
        const tile = mapData[y][x];
        if (tile.isWalkable() && !tile.city) {
          candidates.push({ x, y });
        }
      }
    }

    const shuffled = rng.shuffle(candidates);
    const numFactions = rng.nextInt(CONFIG.MIN_FACTIONS, CONFIG.MAX_FACTIONS);

    // Voronoi种子点
    const factionSeeds = shuffled.slice(0, numFactions);
    const colors = rng.shuffle(CONFIG.FACTION_COLORS);

    for (let i = 0; i < numFactions; i++) {
      const faction = new Faction(
        `faction_${i}`,
        nameGen.factionName(),
        colors[i % colors.length],
      );

      const seed = factionSeeds[i];
      faction.capital = { x: seed.x, y: seed.y };
      mapData[seed.y][seed.x].city = { name: nameGen.cityName(), level: 3, population: 5000, defense: 100, buildings: [] };
      mapData[seed.y][seed.x].ownerFactionId = faction.id;

      this.factions.push(faction);
    }

    // 分配领地 (基于Voronoi距离)
    this._assignTerritory(mapData, width, height, factionSeeds);

    // 添加额外城市
    this._addCities(mapData, rng, nameGen);

    return this.factions;
  }

  _assignTerritory(mapData, width, height, seeds) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (mapData[y][x].terrain === CONFIG.TERRAIN.WATER) continue;
        if (mapData[y][x].ownerFactionId) continue;

        let minDist = Infinity;
        let owner = null;
        for (let i = 0; i < seeds.length; i++) {
          const dx = x - seeds[i].x;
          const dy = y - seeds[i].y;
          const dist = dx * dx + dy * dy;
          if (dist < minDist) {
            minDist = dist;
            owner = `faction_${i}`;
          }
        }
        mapData[y][x].ownerFactionId = owner;
        const faction = this.factions.find(f => f.id === owner);
        if (faction) faction.tiles.push({ x, y });
      }
    }
  }

  _addCities(mapData, rng, nameGen) {
    const minDist = 8;
    for (const faction of this.factions) {
      let citiesAdded = 0;
      const target = rng.nextInt(CONFIG.CITIES_PER_FACTION_MIN - 1, CONFIG.CITIES_PER_FACTION_MAX - 1);
      const factionTiles = rng.shuffle(faction.tiles.filter(t =>
        !mapData[t.y][t.x].city && mapData[t.y][t.x].isWalkable()
      ));

      for (const tile of factionTiles) {
        if (citiesAdded >= target) break;
        // 确保离其他城市足够远
        let tooClose = false;
        for (const t of faction.tiles) {
          if (mapData[t.y][t.x].city) {
            const dx = tile.x - t.x;
            const dy = tile.y - t.y;
            if (dx * dx + dy * dy < minDist * minDist) {
              tooClose = true;
              break;
            }
          }
        }
        if (tooClose) continue;

        mapData[tile.y][tile.x].city = {
          name: nameGen.cityName(),
          level: 1,
          population: 2000,
          defense: 50,
          buildings: [],
        };
        citiesAdded++;
      }
    }
  }
}
