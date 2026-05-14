import { RNG } from '../utils/RNG.js';

// 刺杀系统
export class Assassination {
  constructor(charManager) {
    this.charManager = charManager;
    this.rng = new RNG();
    this.activePlots = [];
  }

  // 策划刺杀
  planAssassination(perpetrator, target) {
    if (!perpetrator || !target) return null;

    // 成功率：基于 perpetrator 的intelligence vs target 自身intelligence
    const attPower = this._getAssassinPower(perpetrator);
    const defPower = this._getTargetDefense(target);
    const successChance = attPower / Math.max(1, attPower + defPower) * 0.6 + 0.1;

    const roll = this.rng.next();
    const success = roll < successChance;
    const detected = roll > (attPower / 150); // 可能被发现

    const plot = {
      id: `plot_${Date.now()}`,
      perpetratorId: perpetrator.id,
      targetId: target.id,
      success,
      detected,
      result: success ? 'target_killed' : 'failed',
      timestamp: Date.now(),
    };

    this.activePlots.push(plot);

    return {
      success,
      detected,
      message: success
        ? `刺杀成功！${target.name}已被暗杀。`
        : `刺杀${target.name}失败。${detected ? '行动已被发现！' : '暂无后续影响。'}`,
      plot,
    };
  }

  // 雇佣刺客（消耗金钱）
  hireAssassin(faction, target, budget) {
    const cost = budget || 500;
    if ((faction.resources.gold || 0) < cost) return null;

    faction.resources.gold -= cost;

    // 雇佣兵成功率中等
    const baseChance = 0.3 + (cost / 1000) * 0.2;
    const success = this.rng.next() < baseChance;
    const detected = this.rng.next() > 0.5; // 雇佣兵更容易暴露

    return {
      success,
      detected,
      cost,
      message: success
        ? `刺客成功暗杀了${target.name}！`
        : `刺客失手了。${detected ? '刺客已被擒获，供出了您！' : '刺客已逃逸。'}`,
    };
  }

  _getAssassinPower(perpetrator) {
    return (perpetrator.realStats.intelligence * 0.6 +
            perpetrator.realStats.military * 0.2 +
            perpetrator.realStats.charisma * 0.2) / 100;
  }

  _getTargetDefense(target) {
    // 高智谋、高魅力的目标更难刺杀
    return (target.realStats.intelligence * 0.6 +
            target.realStats.charisma * 0.4) / 100;
  }
}
