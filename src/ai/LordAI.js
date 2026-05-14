import { BehaviorTree, Selector, Sequence, Condition, Action } from './BehaviorTree.js';
import { AIConfig } from './AIConfig.js';
import { RNG } from '../utils/RNG.js';

export class LordAI {
  constructor(faction, config) {
    this.faction = faction;
    this.config = config || AIConfig.fromLevel('normal');
    this.rng = new RNG();
    this.decisions = [];
    this.tree = this._buildTree();
  }

  // 执行一轮AI决策
  think(blackboard) {
    this.decisions = [];
    blackboard.decisions = this.decisions;
    blackboard.ai = this;
    blackboard.faction = this.faction;

    // 智能影响决策质量：加入随机噪声
    const noise = 1 - this.config.intelligence;
    blackboard.noise = noise;

    this.tree.tick(blackboard);
    return this.decisions;
  }

  _buildTree() {
    return new Selector('root', [
      // 1. 生存评估（最高优先级）
      new Sequence('survivalCheck', [
        new Condition('isEndangered', (bb) => bb.faction.tiles.length < 3 && bb.faction.stability < 30),
        new Action('emergencyDiplomacy', (bb) => this._seekAlly(bb)),
      ]),

      // 2. 战略扩张
      new Sequence('expansion', [
        new Condition('shouldExpand', (bb) => bb.ai.config.aggression > bb.rng.next()),
        new Action('expandTerritory', (bb) => this._expand(bb)),
      ]),

      // 3. 外交决策
      new Sequence('diplomacy', [
        new Condition('shouldDiplomacy', (bb) => bb.ai.config.diplomacyWeight > bb.rng.next()),
        new Action('diplomaticAction', (bb) => this._diplomacy(bb)),
      ]),

      // 4. 内政发展
      new Sequence('domestic', [
        new Condition('shouldDevelop', (bb) => bb.ai.config.developmentWeight > bb.rng.next()),
        new Action('develop', (bb) => this._develop(bb)),
      ]),

      // 5. 人才管理
      new Action('talentManagement', (bb) => this._manageTalents(bb)),
    ]);
  }

  _seekAlly(bb) {
    const factions = bb.factions;
    for (const other of factions) {
      if (other.id === this.faction.id) continue;
      const relation = this.faction.diplomacy[other.id]?.relation || 0;
      if (relation > -20) {
        this.decisions.push({
          type: 'DIPLOMACY',
          action: 'REQUEST_ALLY',
          target: other.id,
          reason: '求存：势弱求盟',
        });
        return;
      }
    }
    // 无盟可求 → 全面征兵
    this.decisions.push({ type: 'MILITARY', action: 'CONSCRIPT', reason: '孤注一掷' });
  }

  _expand(bb) {
    const neighbors = this._getNeighbors(bb);
    if (neighbors.length === 0) return;

    const target = neighbors.sort((a, b) => {
      const strengthA = this._evaluateTarget(a, bb);
      const strengthB = this._evaluateTarget(b, bb);
      return strengthA - strengthB;
    })[0];

    this.decisions.push({
      type: 'MILITARY',
      action: 'ATTACK',
      target: target.factionId,
      tiles: target.tiles.slice(0, 1),
      reason: `扩张：攻取${target.factionName}`,
    });
  }

  _diplomacy(bb) {
    const factions = bb.factions;
    for (const other of factions) {
      if (other.id === this.faction.id) continue;
      const relation = this.faction.diplomacy[other.id]?.relation || 0;
      const powerRatio = this.faction.tiles.length / Math.max(1, other.tiles.length);

      if (powerRatio > 2 && relation < 30) {
        // 强于对方 → 要求附庸
        this.decisions.push({
          type: 'DIPLOMACY',
          action: 'DEMAND_VASSAL',
          target: other.id,
          reason: `外交：要求${other.name}臣服`,
        });
        return;
      } else if (powerRatio < 0.4 && relation < 20) {
        // 弱于对方 → 求和/示好
        this.decisions.push({
          type: 'DIPLOMACY',
          action: 'IMPROVE_RELATIONS',
          target: other.id,
          reason: `外交：改善与${other.name}的关系`,
        });
        return;
      }
    }
  }

  _develop(bb) {
    this.decisions.push({ type: 'DOMESTIC', action: 'DEVELOP', reason: '内政发展' });

    if (bb.rng.next() < this.config.intelligence) {
      this.decisions.push({ type: 'DOMESTIC', action: 'RECRUIT_TALENT', reason: '招揽人才' });
    }
  }

  _manageTalents(bb) {
    // 检查高野心低忠诚的角色
    const factionChars = (bb.allCharacters || []).filter(c =>
      c.factionId === this.faction.id && c.id !== this.faction.leaderId
    );

    for (const char of factionChars) {
      if (char.realStats.ambition > 70 && char.realStats.loyalty < 40) {
        if (this.config.cruelty > 0.5 && this.rng.next() < 0.3) {
          this.decisions.push({
            type: 'ASSASSINATION',
            action: 'ASSASSINATE',
            target: char.id,
            reason: `铲除隐患：${char.name}野心勃勃不可留`,
          });
        } else {
          this.decisions.push({
            type: 'TALENT',
            action: 'WATCH',
            target: char.id,
            reason: `监视：${char.name}可疑`,
          });
        }
      }
    }
  }

  // 评估目标阵营的"可取性"（越小越可取）
  _evaluateTarget(targetTile, bb) {
    const faction = bb.factions.find(f => f.id === targetTile.factionId);
    if (!faction) return 99;

    const power = faction.tiles.length;
    const dist = Math.abs(targetTile.x - this.faction.capital.x) +
                 Math.abs(targetTile.y - this.faction.capital.y);

    return power * 2 + dist * 0.1 + this.rng.next() * this.config.caution * 5;
  }

  // 获取相邻阵营的领地
  _getNeighbors(bb) {
    const neighborTiles = [];
    const visited = new Set();

    for (const tile of this.faction.tiles) {
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const nx = tile.x + dx, ny = tile.y + dy;
        const mapTile = bb.mapData?.[ny]?.[nx];
        if (mapTile && mapTile.ownerFactionId && mapTile.ownerFactionId !== this.faction.id) {
          const key = mapTile.ownerFactionId;
          if (!visited.has(key)) {
            visited.add(key);
            const faction = bb.factions.find(f => f.id === key);
            neighborTiles.push({
              factionId: key,
              factionName: faction?.name || 'unknown',
              tiles: [mapTile],
            });
          }
        }
      }
    }
    return neighborTiles;
  }
}
