import { RNG } from '../utils/RNG.js';

// 人才发现机制：推举/考试/传闻
export class TalentDiscovery {
  constructor(charManager) {
    this.charManager = charManager;
    this.rng = new RNG();
  }

  // 推举：属臣推荐人才（依赖属臣的charisma/intelligence）
  recommend(recommender) {
    if (!recommender) return null;

    const success = this.rng.next() < (recommender.realStats.charisma / 100) * 0.3;
    if (!success) return null;

    // 生成一个在野人才
    const talent = this.charManager.generateWanderingTalent();

    // 推荐语的准确度取决于推荐者的intelligence
    const accuracy = recommender.realStats.intelligence / 100;
    let recommendation;
    if (accuracy > 0.7) {
      // 准确推荐
      const strengths = this._getStrengths(talent);
      recommendation = `臣推荐${talent.name}，此人${strengths}`;
    } else if (accuracy > 0.4) {
      recommendation = `臣听闻${talent.name}有些才干，主公不妨见见。`;
    } else {
      recommendation = `好像有个叫${talent.name}的人…主公看着办吧。`;
    }

    return {
      talent,
      recommendation,
      accuracy,
      recommenderId: recommender.id,
    };
  }

  // 考试：花费金钱筛选人才
  conductExam(examiner, faction) {
    const cost = 200;
    if ((faction.resources.gold || 0) < cost) return null;

    faction.resources.gold -= cost;

    // 发现人才的概率
    const discoverChance = 0.15 + (examiner?.realStats.governance || 50) / 200;
    if (this.rng.next() > discoverChance) return null;

    const talent = this.charManager.generateWanderingTalent();

    // 考官给评价
    const examAccuracy = (examiner?.realStats.intelligence || 50) / 100;
    const rating = talent.realStats.governance > 60 ? '可堪大用'
      : talent.realStats.governance > 35 ? '中人之姿'
      : '难当重任';

    return {
      talent,
      rating,
      reliability: examAccuracy,
      examCost: cost,
    };
  }

  // 传闻：随机事件提供线索
  rumor() {
    const talent = this.charManager.generateWanderingTalent();

    // 传闻可能夸大或低估
    const exaggeration = this.rng.nextFloat(-0.3, 0.3);
    const rumoredSkill = Math.min(100, Math.max(1, 50 + exaggeration * 100));

    const templates = [
      `听闻${talent.name}才高八斗，有经天纬地之才！`,
      `据说${talent.name}在民间颇有声望。`,
      `有人提起${talent.name}，说此人${talent.realStats.governance > 50 ? '才思敏捷' : '老实本分'}。`,
      `市井传言：${talent.name}${rumoredSkill > 70 ? '是个不可多得的人才' : '似乎有些门道'}。`,
    ];

    return {
      talent,
      rumor: this.rng.pick(templates),
      reliability: 1 - Math.abs(exaggeration),
    };
  }

  _getStrengths(talent) {
    const parts = [];
    if (talent.realStats.governance >= 70) parts.push('善于治理');
    if (talent.realStats.military >= 70) parts.push('精通兵法');
    if (talent.realStats.intelligence >= 70) parts.push('足智多谋');
    if (talent.realStats.charisma >= 70) parts.push('长袖善舞');
    if (parts.length === 0) return '有些许才能，可用之才。';
    return parts.join('、') + '。';
  }
}
