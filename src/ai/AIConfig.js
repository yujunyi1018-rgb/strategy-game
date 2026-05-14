// AI智能/性格参数配置
export class AIConfig {
  constructor(options = {}) {
    this.intelligence = options.intelligence ?? 0.5;       // 综合智能 0-1
    this.aggression = options.aggression ?? 0.5;           // 侵略性 0-1
    this.caution = options.caution ?? 0.5;                 // 谨慎度 0-1
    this.diplomacyWeight = options.diplomacyWeight ?? 0.5; // 外交倾向
    this.developmentWeight = options.developmentWeight ?? 0.5; // 发展倾向
    this.loyaltyValue = options.loyaltyValue ?? 0.5;       // 对盟友忠诚度
    this.cruelty = options.cruelty ?? 0.3;                 // 残忍度 → 刺杀倾向
  }

  // 根据智能等级生成配置
  static fromLevel(level) {
    switch (level) {
      case 'low':
        return new AIConfig({
          intelligence: 0.2, aggression: 0.5, caution: 0.3,
          diplomacyWeight: 0.3, developmentWeight: 0.3,
          loyaltyValue: 0.4, cruelty: 0.4,
        });
      case 'normal':
        return new AIConfig({
          intelligence: 0.5, aggression: 0.5, caution: 0.5,
          diplomacyWeight: 0.5, developmentWeight: 0.5,
          loyaltyValue: 0.5, cruelty: 0.3,
        });
      case 'high':
        return new AIConfig({
          intelligence: 0.75, aggression: 0.6, caution: 0.6,
          diplomacyWeight: 0.6, developmentWeight: 0.6,
          loyaltyValue: 0.6, cruelty: 0.3,
        });
      case 'genius':
        return new AIConfig({
          intelligence: 0.95, aggression: 0.7, caution: 0.4,
          diplomacyWeight: 0.7, developmentWeight: 0.7,
          loyaltyValue: 0.4, cruelty: 0.4,
        });
      default:
        return new AIConfig();
    }
  }
}
