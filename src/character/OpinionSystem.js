import { RNG } from '../utils/RNG.js';

// 评价模板
const PRAISE_TEMPLATES = [
  '[speaker]称赞道：[target]真是难得的人才，才干出众！',
  '[speaker]说：[target]此人堪当大任。',
  '[speaker]感慨：[target]若能为我所用，大事可成！',
  '[speaker]笑着提起：[target]是个忠厚可靠之人。',
];

const CRITICIZE_TEMPLATES = [
  '[speaker]皱眉道：[target]此人华而不实，徒有其表。',
  '[speaker]提醒主公：[target]恐非善类，不可不防。',
  '[speaker]摇头说：[target]才能平平，难当大任。',
  '[speaker]压低声音：[target]此人野心勃勃，须加提防。',
];

const AMBIGUOUS_TEMPLATES = [
  '[speaker]想了想道：[target]…是个有趣的人。',
  '[speaker]欲言又止：关于[target]，臣不便多言。',
  '[speaker]谨慎地说：[target]此人还需多加观察。',
];

export class OpinionSystem {
  constructor(charManager) {
    this.charManager = charManager;
    this.rng = new RNG();
  }

  // 获取属臣对目标的评价
  getOpinion(speaker, target) {
    if (!speaker || !target) return null;

    // 基础好感度
    const relationship = speaker.relationships[target.id];
    const baseAffinity = relationship ? relationship.value : 0;

    // 计算评价方向
    let direction = this._computeDirection(speaker, target, baseAffinity);

    // 生成评价文本
    let template;
    if (direction > 0.3) {
      template = this.rng.pick(PRAISE_TEMPLATES);
    } else if (direction < -0.3) {
      template = this.rng.pick(CRITICIZE_TEMPLATES);
    } else {
      template = this.rng.pick(AMBIGUOUS_TEMPLATES);
    }

    // 角色特质影响表达方式
    let flavor = '';
    if (speaker.traits.includes('honest')) flavor = '（语气真诚）';
    else if (speaker.traits.includes('deceitful')) flavor = '（神情略显做作）';
    else if (speaker.traits.includes('arrogant')) flavor = '（不以为然地）';
    else if (speaker.traits.includes('cautious')) flavor = '（谨慎地环顾四周，压低声音）';

    const opinion = template
      .replace('[speaker]', speaker.name)
      .replace('[target]', target.name)
      + flavor;

    // 计算可信度（玩家端可见）
    const reliability = this._computeReliability(speaker, target);

    return {
      speaker: speaker.id,
      speakerName: speaker.name,
      target: target.id,
      targetName: target.name,
      text: opinion,
      direction, // -1~1: 负面到正面
      reliability, // 0~1: 可信度
      biases: this._getBiases(speaker, target, baseAffinity),
      estimatedStats: this._estimateStatsFromOpinion(speaker, target, direction),
    };
  }

  // 属臣主动进言
  spontaneousOpinion(allCharacters, factionId) {
    const factionChars = allCharacters.filter(c =>
      c.factionId === factionId && c.role !== 'wandering' && c.isAlive()
    );
    if (factionChars.length < 2) return null;

    // 随机选择评价者和被评价者
    const speaker = this.rng.pick(factionChars);
    let target = this.rng.pick(factionChars.filter(c => c.id !== speaker.id));

    return this.getOpinion(speaker, target);
  }

  _computeDirection(speaker, target, baseAffinity) {
    let direction = 0;

    // 关系影响
    direction += baseAffinity * 0.3;

    // 属性差异影响
    const targetPower = (target.realStats.governance + target.realStats.military +
      target.realStats.intelligence + target.realStats.charisma) / 4;
    const speakerPower = (speaker.realStats.governance + speaker.realStats.military +
      speaker.realStats.intelligence + speaker.realStats.charisma) / 4;

    // 评价者比目标优秀 → 偏向正面评价
    // 评价者不如目标 → 潜在威胁 → 可能负面
    if (speaker.realStats.ambition >= 60 && targetPower > speakerPower) {
      direction -= 0.3; // 高野心者贬低比自己强的
    }

    // 忠诚度低时更可能说坏话
    if (speaker.realStats.loyalty < 40) {
      direction -= 0.2;
    }

    // 特质影响
    if (speaker.traits.includes('generous')) direction += 0.2;
    if (speaker.traits.includes('cruel')) direction -= 0.2;

    // 随机波动
    direction += (this.rng.next() - 0.5) * 0.3;

    return Math.max(-1, Math.min(1, direction));
  }

  _computeReliability(speaker, target) {
    let reliability = 0.5;

    // 高智谋 → 判断更准确
    reliability += (speaker.realStats.intelligence - 50) / 100 * 0.3;

    // 低忠诚 → 可能刻意误导
    reliability += (speaker.realStats.loyalty - 50) / 100 * 0.2;

    // 高野心 → 可能为私利扭曲事实
    reliability += (50 - speaker.realStats.ambition) / 100 * 0.15;

    // 关系影响
    const rel = speaker.relationships[target.id];
    if (rel) {
      if (rel.type === 'rival') reliability -= 0.2;
      if (rel.type === 'friend' || rel.type === 'family') reliability -= 0.1;
    }

    return Math.max(0, Math.min(1, reliability));
  }

  _getBiases(speaker, target, baseAffinity) {
    const biases = [];

    if (speaker.realStats.intelligence < 40) {
      biases.push('见识不足：此人对事物的判断力有限');
    }
    if (speaker.realStats.loyalty < 40) {
      biases.push('忠诚可疑：此人可能有欺瞒之意');
    }
    if (speaker.realStats.ambition > 70) {
      biases.push('野心甚大：此人可能因私利而歪曲评价');
    }
    if (baseAffinity < -30) {
      biases.push('素有嫌隙：此人与此目标有矛盾');
    }
    if (baseAffinity > 50 && target.realStats.governance < 40) {
      biases.push('私交甚好：此人可能因私交而美化评价');
    }
    if (speaker.realStats.charisma > 80) {
      biases.push('能言善辩：此人言辞极具说服力，容易让人信服');
    }

    return biases;
  }

  _estimateStatsFromOpinion(speaker, target, direction) {
    const estimate = {};
    // 基于评价方向和说话者能力给出模糊估计
    if (direction > 0.5) {
      estimate.overall = 'high';
    } else if (direction < -0.5) {
      estimate.overall = 'low';
    }
    return estimate;
  }
}
