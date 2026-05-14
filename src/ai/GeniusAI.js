import { AIConfig } from './AIConfig.js';

// 天才AI：独立决策，评估阵营择优加入或自立
export class GeniusAI {
  constructor(character) {
    this.character = character;
    this.config = AIConfig.fromLevel('genius');
    this.targetFactionId = null;
    this.independentTimer = 0;
  }

  // 评估所有阵营，决定去向
  evaluate(mapData, factions, allCharacters) {
    if (this.character.factionId) {
      // 已在阵营中：评估是否要叛逃或自立
      return this._evaluateCurrentFaction(factions, allCharacters);
    } else {
      // 在野：评估最佳阵营
      return this._evaluateJoinFaction(factions, mapData);
    }
  }

  _evaluateCurrentFaction(factions, allCharacters) {
    const currentFaction = factions.find(f => f.id === this.character.factionId);
    if (!currentFaction) return { action: 'none' };

    const score = this._scoreFaction(currentFaction, null);

    // 受忠诚度和野心影响
    const loyalty = this.character.realStats.loyalty;
    const ambition = this.character.realStats.ambition;

    // 低忠诚 + 高野心 → 考虑叛逃或自立
    if (loyalty < 30 && ambition > 70) {
      // 扫描其他阵营，看是否有更好的选择
      const otherFactions = factions.filter(f => f.id !== this.character.factionId);
      let bestScore = -Infinity;
      let bestFaction = null;

      for (const f of otherFactions) {
        const s = this._scoreFaction(f, currentFaction);
        if (s > bestScore) { bestScore = s; bestFaction = f; }
      }

      // 如果有明显更好的阵营 → 叛逃
      if (bestScore > score + 0.3) {
        return { action: 'defect', targetFactionId: bestFaction.id, reason: '另择明主' };
      }

      // 自立条件：自身实力足够 + 有动荡区域
      if (ambition > 80 && currentFaction.stability < 40) {
        return { action: 'independent', reason: '自立为王' };
      }
    }

    return { action: 'stay' };
  }

  _evaluateJoinFaction(factions, mapData) {
    let bestScore = -Infinity;
    let bestFaction = null;

    for (const f of factions) {
      const score = this._scoreFaction(f, null);
      if (score > bestScore) {
        bestScore = score;
        bestFaction = f;
      }
    }

    // 如果最高分低于自立阈值 → 自立
    if (bestScore < 0.3 && factions.length < 12) {
      return { action: 'independent', reason: '无人赏识，自创基业' };
    }

    if (bestFaction) {
      return { action: 'join', targetFactionId: bestFaction.id, reason: `投奔${bestFaction.name}` };
    }

    return { action: 'wander' };
  }

  _scoreFaction(faction, currentFaction) {
    let score = 0.5;

    // 阵营实力
    score += (faction.tiles.length / 100) * 0.3;
    score += (faction.population / 50000) * 0.2;
    score += (faction.stability / 100) * 0.15;

    // 科技水平
    score += (faction.techLevel / 100) * 0.1;

    // 如果已在此阵营，考虑当前地位
    if (currentFaction && faction.id === currentFaction.id) {
      score += 0.15; // 熟悉度加成
    }

    return score;
  }
}
