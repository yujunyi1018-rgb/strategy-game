import { RNG } from '../utils/RNG.js';

// 每个话题方向下的对话模板映射
const DIALOGUES = {
  governance: {
    high: [
      '治国之道，首在安民。臣以为当轻徭薄赋，与民休息。',
      '耕地乃国之根本，当兴修水利，推广新式农具。',
      '法令不可朝令夕改，当以稳定为本，循序渐进。',
      '财政上开源节流：商税可适当降低以促流通，冗官当裁撤以省开支。',
    ],
    mid: [
      '治理地方…大致按朝廷律令行事即可。',
      '种地交税，天经地义，没什么特别的想法。',
      '属下觉得应该多征税，这样国家才有钱。',
    ],
    low: [
      '这…朝廷的事，下官不敢妄议。',
      '征税…保证收上来就行，管那么多干嘛。',
      '治理？不就是发号施令嘛。',
    ],
  },
  military: {
    high: [
      '兵者，诡道也。善战者，无智名，无勇功。用兵当审时度势，避实击虚。',
      '若为将，当先察地形之险易，计敌我之强弱。骑兵善平原，步兵利险隘。',
      '上兵伐谋，其次伐交，其次伐兵，其下攻城。善用兵者，屈人之兵而非战也。',
    ],
    mid: [
      '打仗靠的是人多势众，摆好阵势冲过去。',
      '带兵…会操练，懂队列，至于谋略…略懂一二。',
      '胜败乃兵家常事，尽力而为。',
    ],
    low: [
      '打仗不就是打架吗…人多的赢。',
      '刀剑无眼，打仗太危险了。',
      '阵型？摆个方阵不就完了。',
    ],
  },
  intelligence: {
    high: [
      '此事微臣以为有三层深意…其一…其二…其三…（分析缜密，逻辑清晰）',
      '主公所言之事，恐有隐情。容臣斗胆直言，真相未必如表面所见。',
      '若臣猜得不错，此事背后必有推手。不如将计就计…',
    ],
    mid: [
      '这件事…属下觉得有点奇怪，但说不上来哪里不对。',
      '容属下想想…嗯…可以考虑分两步走。',
    ],
    low: [
      '啊？您说什么？哦哦，对对对。',
      '这个问题太深奥了，属下愚钝。',
      '别人怎么说我就怎么信呗。',
    ],
  },
  charisma: {
    high: [
      '哈哈哈！主公此言极是！与君一席话，胜读十年书！',
      '臣虽不才，愿为主公效犬马之劳。主公之志，亦是臣之志。',
      '（言谈举止从容自信，话语间让人如沐春风）',
    ],
    mid: [
      '主公说得对。（恭敬但略显拘谨）',
      '属下尽力而为。',
    ],
    low: [
      '哦…好…嗯…（唯唯诺诺，结结巴巴）',
      '不…不知道说什么好。',
      '（面无表情地站着，气氛尴尬）',
    ],
  },
  loyalty: {
    high: [
      '臣誓死效忠主公！刀山火海，在所不辞！',
      '主公之托，臣必肝脑涂地以报。',
      '忠臣不事二主。无论何时，臣必与主公同进退。',
    ],
    mid: [
      '属下一定做好分内之事。',
      '主公放心，属下不会背叛的。',
    ],
    low: [
      '（眼神闪躲）当…当然忠诚于主公。',
      '天下英雄良多，各有际遇罢了…（话里有话）',
      '忠诚？看情况吧。（小声嘀咕）',
    ],
  },
  ambition: {
    high: [
      '大丈夫生于天地间，岂能郁郁久居人下！',
      '王侯将相宁有种乎？！天下大势…（意识到失言，突然住口）',
      '属下以为，以主公之才，不应仅守此一隅。',
    ],
    mid: [
      '只求一展所长，无愧平生。',
      '能有个施展才华的地方就够了。',
    ],
    low: [
      '安分守己就好，不敢有非分之想。',
      '平平淡淡才是真。',
      '每天能吃饱饭就行。',
    ],
  },
};

export class InterviewSystem {
  constructor(charManager) {
    this.charManager = charManager;
    this.rng = new RNG();
  }

  // 玩家召见某个角色进行交流
  // topic: 提问话题方向
  // returns: { dialogue, clues: [{ stat, hint }], assessment }
  conductInterview(playerAssessment, character, topic) {
    const statValue = character.realStats[topic] || 50;
    const clues = [];

    // 根据角色属性选择一个对话
    let level;
    if (statValue >= 70) level = 'high';
    else if (statValue >= 40) level = 'mid';
    else level = 'low';

    const dialogues = DIALOGUES[topic];
    const options = dialogues[level];
    const dialogue = this._maybeAddTraitFlavor(character, this.rng.pick(options));

    // 生成线索（评估依据）
    clues.push({ stat: topic, hint: level, confidence: 0.15 });

    // 魅力高的角色谈判更有说服力（可能误导）
    if (character.realStats.charisma >= 70 && level !== 'high') {
      // 高魅力让人产生"他可能很懂"的错觉
      clues.push({
        stat: topic,
        hint: statValue >= 40 ? 'mid' : 'mid',
        confidence: 0.1,
        note: '此人谈吐不凡，言之有理',
      });
    }

    // 智谋高的角色可能藏拙
    if (character.realStats.intelligence >= 75 && level === 'mid') {
      clues.push({
        stat: 'intelligence',
        hint: 'high',
        confidence: 0.1,
        note: '此人似乎有所保留，话中有话',
      });
    }

    // 更新玩家评估
    const updatedAssessment = this._updateAssessment(playerAssessment, clues, character);

    return {
      dialogue,
      clues,
      update: updatedAssessment,
    };
  }

  // 获取可提问的话题列表
  getTopics() {
    return [
      { key: 'governance', label: '治国' },
      { key: 'military', label: '军事' },
      { key: 'intelligence', label: '智谋' },
      { key: 'charisma', label: '人事' },
      { key: 'loyalty', label: '忠义' },
      { key: 'ambition', label: '志向' },
    ];
  }

  _maybeAddTraitFlavor(character, dialogue) {
    if (character.traits.includes('arrogant')) {
      dialogue += '（语气傲慢，带着几分不屑）';
    } else if (character.traits.includes('humble')) {
      dialogue += '（态度谦逊，言辞恳切）';
    } else if (character.traits.includes('deceitful')) {
      dialogue += '（说话间眼珠微转，似有未尽之言）';
    } else if (character.traits.includes('honest')) {
      dialogue += '（目光坦荡，直言不讳）';
    }
    return dialogue;
  }

  _updateAssessment(assessment, clues, character) {
    assessment = assessment || {
      estimated: { governance: 'unknown', military: 'unknown', intelligence: 'unknown', charisma: 'unknown', loyalty: 'unknown', ambition: 'unknown' },
      confidence: { governance: 0, military: 0, intelligence: 0, charisma: 0, loyalty: 0, ambition: 0 },
      interviews: [],
      playerTags: [],
      playerNotes: '',
    };

    for (const clue of clues) {
      const currentConf = assessment.confidence[clue.stat] || 0;
      const newConf = Math.min(1, currentConf + clue.confidence);

      // 置信度越高，评估越接近真相
      if (newConf > currentConf) {
        const truthLevel = character.realStats[clue.stat] >= 80 ? 'exceptional'
          : character.realStats[clue.stat] >= 60 ? 'high'
          : character.realStats[clue.stat] >= 35 ? 'mid'
          : 'low';

        // 有概率看走眼（受玩家自身intelligence影响）
        const seeCorrect = this.rng.next() < (clue.confidence * 0.7 + 0.2);
        assessment.estimated[clue.stat] = seeCorrect ? truthLevel : this._randomWrongGuess(truthLevel);
      }

      assessment.confidence[clue.stat] = newConf;
    }

    return assessment;
  }

  _randomWrongGuess(truth) {
    const options = ['low', 'mid', 'high', 'exceptional'].filter(o => o !== truth);
    return this.rng.pick(options);
  }
}
