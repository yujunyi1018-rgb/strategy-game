import { Character } from './Character.js';
import { NameGenerator } from '../utils/NameGenerator.js';
import { RNG } from '../utils/RNG.js';
import { CONFIG } from '../config.js';

const TRAIT_POOL = ['strategic', 'reckless', 'cruel', 'benevolent', 'honest', 'deceitful',
  'greedy', 'generous', 'cautious', 'brave', 'lazy', 'diligent', 'arrogant', 'humble'];

const SKILL_POOL = ['logistics', 'ambush', 'naval', 'siege', 'diplomacy', 'espionage',
  'agriculture', 'commerce', 'fortification', 'mobility'];

export class CharacterManager {
  constructor() {
    this.characters = [];
    this.rng = new RNG();
    this.nameGen = new NameGenerator(this.rng);
    this.assessments = {}; // characterId → { estimated, confidence, interviews, playerTags, playerNotes }
  }

  generateLeader(factionId, aiLevel = 'normal') {
    const age = this.rng.nextInt(25, 55);
    const char = new Character(this.nameGen.characterName(), age);
    char.factionId = factionId;
    char.role = 'leader';

    const ranges = this._getRangesForAILvl(aiLevel);
    char.randomizeStats(this.rng, ranges);

    // 领主额外加成
    char.realStats.governance = Math.min(100, char.realStats.governance + 10);
    char.realStats.charisma = Math.min(100, char.realStats.charisma + 10);

    // 随机特质
    const numTraits = this.rng.nextInt(1, 3);
    const shuffledTraits = this.rng.shuffle(TRAIT_POOL);
    char.traits = shuffledTraits.slice(0, numTraits);

    this.characters.push(char);
    return char;
  }

  generateInitialTalents(factionId, count) {
    const talents = [];
    for (let i = 0; i < count; i++) {
      const age = this.rng.nextInt(20, 50);
      const talent = new Character(this.nameGen.characterName(), age);
      talent.factionId = factionId;
      talent.role = 'talent';
      talent.randomizeStats(this.rng);

      // 随机1个技能
      if (this.rng.next() > 0.5) {
        talent.skills.push(this.rng.pick(SKILL_POOL));
      }

      this.characters.push(talent);
      talents.push(talent);
    }
    return talents;
  }

  generateWanderingTalent() {
    const age = this.rng.nextInt(18, 45);
    const talent = new Character(this.nameGen.characterName(), age);
    talent.role = 'wandering';
    talent.randomizeStats(this.rng);

    // 5%概率为天才
    if (this.rng.next() < CONFIG.GENIUS_CHANCE) {
      talent.makeGenius(this.rng);
    }

    // 随机特质
    if (this.rng.next() > 0.4) {
      talent.traits.push(this.rng.pick(TRAIT_POOL));
    }
    if (this.rng.next() > 0.6) {
      talent.skills.push(this.rng.pick(SKILL_POOL));
    }

    this.characters.push(talent);
    return talent;
  }

  _getRangesForAILvl(level) {
    switch (level) {
      case 'low':    return { governance: [10, 40], military: [10, 40], intelligence: [10, 40], charisma: [10, 40], loyalty: [30, 80], ambition: [10, 60] };
      case 'normal': return { governance: [20, 70], military: [20, 70], intelligence: [20, 70], charisma: [20, 70], loyalty: [30, 70], ambition: [20, 70] };
      case 'high':   return { governance: [40, 85], military: [40, 85], intelligence: [40, 85], charisma: [40, 85], loyalty: [30, 70], ambition: [30, 80] };
      case 'genius': return { governance: [60, 100], military: [60, 100], intelligence: [60, 100], charisma: [60, 100], loyalty: [20, 60], ambition: [50, 100] };
      default: return null;
    }
  }

  getCharactersInFaction(factionId) {
    return this.characters.filter(c => c.factionId === factionId && c.isAlive());
  }

  getCharacter(id) {
    return this.characters.find(c => c.id === id);
  }

  // 玩家对某个角色的评估记录（持久化存储）
  getAssessmentFor(characterId) {
    if (!this.assessments[characterId]) {
      this.assessments[characterId] = {
        characterId,
        estimated: {
          governance: 'unknown', military: 'unknown', intelligence: 'unknown',
          charisma: 'unknown', loyalty: 'unknown', ambition: 'unknown',
        },
        confidence: {
          governance: 0, military: 0, intelligence: 0,
          charisma: 0, loyalty: 0, ambition: 0,
        },
        interviews: [],
        playerTags: [],
        playerNotes: '',
      };
    }
    return this.assessments[characterId];
  }

  // 更新评估（由 InterviewDialog 结束回调调用）
  updateAssessment(characterId, assessment) {
    this.assessments[characterId] = assessment;
  }
}
