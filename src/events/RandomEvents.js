import { RNG } from '../utils/RNG.js';

// 随机事件生成器
export class RandomEvents {
  constructor() {
    this.rng = new RNG();
  }

  generate(factions) {
    if (this.rng.next() > 0.1) return null; // 10%概率触发

    const eventTypes = ['plague', 'harvest', 'bandit', 'festival', 'migration'];
    const type = this.rng.pick(eventTypes);
    const targetFaction = this.rng.pick(factions);
    if (!targetFaction) return null;

    switch (type) {
      case 'plague':
        targetFaction.population = Math.max(1000, targetFaction.population - 2000);
        targetFaction.stability = Math.max(0, targetFaction.stability - 10);
        return {
          type, title: '瘟疫爆发',
          description: `${targetFaction.name}领地爆发瘟疫，人口减少，稳定度下降。`,
          affected: targetFaction.id,
        };

      case 'harvest':
        targetFaction.resources.food = (targetFaction.resources.food || 500) + 300;
        return {
          type, title: '丰收之年',
          description: `${targetFaction.name}今年风调雨顺，粮食丰收。`,
          affected: targetFaction.id,
        };

      case 'bandit':
        targetFaction.resources.gold = Math.max(0, (targetFaction.resources.gold || 1000) - 200);
        targetFaction.stability = Math.max(0, targetFaction.stability - 5);
        return {
          type, title: '匪患猖獗',
          description: `${targetFaction.name}境内匪患横行，损失了部分钱财。`,
          affected: targetFaction.id,
        };

      case 'festival':
        targetFaction.stability = Math.min(100, targetFaction.stability + 10);
        return {
          type, title: '盛大节庆',
          description: `${targetFaction.name}举办盛大节庆，民心大振。`,
          affected: targetFaction.id,
        };

      case 'migration':
        targetFaction.population += 1000;
        return {
          type, title: '人口流入',
          description: `大量流民涌入${targetFaction.name}领地寻求庇护。`,
          affected: targetFaction.id,
        };

      default:
        return null;
    }
  }
}
