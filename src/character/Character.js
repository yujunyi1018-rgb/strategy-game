import { RNG } from '../utils/RNG.js';

let _charIdCounter = 0;

export class Character {
  constructor(name, age) {
    this.id = `char_${++_charIdCounter}`;
    this.name = name;
    this.age = age;
    this.factionId = null;
    this.role = 'talent'; // leader | advisor | general | talent | wandering

    // ★ 真实属性（对玩家隐藏，仅AI使用）
    this.realStats = {
      governance: 50,
      military: 50,
      intelligence: 50,
      charisma: 50,
      loyalty: 50,
      ambition: 50,
    };

    this.traits = [];
    this.skills = [];
    this.relationships = {};
    this.isGenius = false;

    this.history = {
      battlesWon: 0,
      citiesDeveloped: 0,
      successfulMissions: 0,
      betrayalsCommitted: 0,
      notableDeeds: [],
    };
  }

  // 根据指定范围随机初始化属性
  randomizeStats(rng, ranges = {}) {
    for (const key of Object.keys(this.realStats)) {
      const range = ranges[key] || [20, 80];
      this.realStats[key] = rng.nextInt(range[0], range[1]);
    }
    return this;
  }

  // 天才初始化：属性上限更高
  makeGenius(rng) {
    this.isGenius = true;
    for (const key of Object.keys(this.realStats)) {
      this.realStats[key] = Math.min(100, this.realStats[key] + rng.nextInt(10, 30));
    }
    if (this.realStats.ambition < 30) this.realStats.ambition = rng.nextInt(30, 80);
    return this;
  }

  getAgeString() {
    return `${this.age}岁`;
  }

  isAlive() {
    return this.age > 0 && this.age < 100;
  }

  addDeed(type, description) {
    this.history.notableDeeds.push({ date: '', type, description });
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      age: this.age,
      factionId: this.factionId,
      role: this.role,
      realStats: { ...this.realStats },
      traits: [...this.traits],
      skills: [...this.skills],
      relationships: { ...this.relationships },
      isGenius: this.isGenius,
      history: {
        battlesWon: this.history.battlesWon,
        citiesDeveloped: this.history.citiesDeveloped,
        successfulMissions: this.history.successfulMissions,
        betrayalsCommitted: this.history.betrayalsCommitted,
        notableDeeds: [...this.history.notableDeeds],
      },
    };
  }

  static fromJSON(data) {
    const char = new Character(data.name || '', data.age || 30);
    char.id = data.id || char.id;
    char.factionId = data.factionId;
    char.role = data.role || 'talent';
    if (data.realStats) Object.assign(char.realStats, data.realStats);
    if (data.traits) char.traits = [...data.traits];
    if (data.skills) char.skills = [...data.skills];
    if (data.relationships) char.relationships = { ...data.relationships };
    char.isGenius = data.isGenius || false;
    if (data.history) Object.assign(char.history, data.history);
    return char;
  }
}
