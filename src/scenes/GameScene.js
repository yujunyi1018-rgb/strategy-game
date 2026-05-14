import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { MapGenerator } from '../map/MapGenerator.js';
import { MapRenderer } from '../map/MapRenderer.js';
import { FactionManager } from '../faction/FactionManager.js';
import { TimeController } from '../time/TimeController.js';
import { EventScheduler } from '../time/EventScheduler.js';
import { CharacterManager } from '../character/CharacterManager.js';
import { TalentPool } from '../character/TalentPool.js';
import { LordAI } from '../ai/LordAI.js';
import { GeniusAI } from '../ai/GeniusAI.js';
import { AIConfig } from '../ai/AIConfig.js';
import { EventLogger } from '../events/EventLogger.js';
import { RandomEvents } from '../events/RandomEvents.js';
import { eventBus } from '../events/EventBus.js';
import { InterviewSystem } from '../character/InterviewSystem.js';
import { OpinionSystem } from '../character/OpinionSystem.js';
import { SaveManager } from '../save/SaveManager.js';
import { Army } from '../combat/Army.js';
import { CombatResolver } from '../combat/CombatResolver.js';
import { SiegeSystem } from '../combat/SiegeSystem.js';
import { Assassination } from '../character/Assassination.js';
import { TalentDiscovery } from '../character/TalentDiscovery.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    this.cameras.main.setBounds(0, 0, CONFIG.MAP_WIDTH * CONFIG.TILE_SIZE, CONFIG.MAP_HEIGHT * CONFIG.TILE_SIZE);

    // 生成地图
    const mapData = MapGenerator.generate(CONFIG.MAP_WIDTH, CONFIG.MAP_HEIGHT);

    // 生成阵营
    this.factionManager = new FactionManager();
    const factions = this.factionManager.generateFactions(mapData);

    // 生成角色 + AI决策器
    this.charManager = new CharacterManager();
    this.lordAIs = [];
    this.eventLogger = new EventLogger(500, eventBus);
    this.randomEvents = new RandomEvents();

    const aiLevels = ['low', 'low', 'normal', 'normal', 'normal', 'high', 'high', 'genius'];
    for (const faction of factions) {
      const aiLvl = aiLevels[Math.floor(Math.random() * aiLevels.length)];
      const leader = this.charManager.generateLeader(faction.id, aiLvl);
      faction.leaderId = leader.id;
      const talents = this.charManager.generateInitialTalents(faction.id, 3);
      faction.characters = [leader, ...talents].map(c => c.id);

      // 创建AI决策器
      const config = AIConfig.fromLevel(aiLvl);
      this.lordAIs.push(new LordAI(faction, config));
    }

    // 人才刷新池
    this.talentPool = new TalentPool(this.charManager, mapData);

    // ★ GeniusAI 实例（为每个天才角色创建）
    this.geniusAIs = [];
    for (const char of this.charManager.characters) {
      if (char.isGenius) {
        this.geniusAIs.push({ character: char, ai: new GeniusAI(char) });
      }
    }

    // ★ 子系统
    this.interviewSystem = new InterviewSystem(this.charManager);
    this.opinionSystem = new OpinionSystem(this.charManager);
    this.saveManager = new SaveManager();
    this.combatResolver = new CombatResolver();
    this.siegeSystem = new SiegeSystem();
    this.assassination = new Assassination(this.charManager);
    this.talentDiscovery = new TalentDiscovery(this.charManager);

    // 渲染地图
    this.mapRenderer = new MapRenderer(this, mapData, factions);

    // 摄像头设置
    this.cameras.main.setZoom(1);
    this.setupCamera();

    // 时间系统
    this.timeController = new TimeController();
    this.eventScheduler = new EventScheduler();
    this.timeController.start();

    // 定时任务
    this._scheduleEvents();

    // 启动UI场景
    this.scene.launch('UIScene', {
      gameScene: this,
      timeController: this.timeController,
      factions,
      charManager: this.charManager,
      interviewSystem: this.interviewSystem,
      saveManager: this.saveManager,
      eventLogger: this.eventLogger,
    });

    // 存储引用
    this.mapData = mapData;
    this.factions = factions;
    this.playerFactionId = factions[0]?.id;

    // FPS文本
    this.fpsText = this.add.text(16, 16, '', {
      fontSize: '12px', color: '#95a5a6',
      fontFamily: 'monospace',
    }).setScrollFactor(0).setDepth(100);
  }

  _scheduleEvents() {
    // AI决策
    this.eventScheduler.schedule(() => this._runAIDecisions(), CONFIG.AI_DECISION_INTERVAL, null, true);
    // 天才AI行为
    this.eventScheduler.schedule(() => this._runGeniusAI(), CONFIG.AI_DECISION_INTERVAL * 3, null, true);
    // 人才刷新
    this.eventScheduler.schedule(() => this._refreshTalents(), 60, null, true);
    // 随机事件
    this.eventScheduler.schedule(() => this._checkRandomEvents(), 30, null, true);
    // 属臣意见
    this.eventScheduler.schedule(() => this._generateOpinions(), 45, null, true);
  }

  _runAIDecisions() {
    const bb = {
      mapData: this.mapData,
      factions: this.factions,
      allCharacters: this.charManager.characters,
      rng: { next: () => Math.random() },
    };

    for (const ai of this.lordAIs) {
      const decisions = ai.think(bb);
      for (const d of decisions.slice(0, 2)) {
        this._executeDecision(d, ai.faction);
      }
    }
  }

  _runGeniusAI() {
    for (const entry of this.geniusAIs) {
      const result = entry.ai.evaluate(this.mapData, this.factions, this.charManager.characters);
      if (result && result.action !== 'stay' && result.action !== 'none') {
        const char = entry.character;
        if (result.action === 'join' && result.targetFactionId) {
          char.factionId = result.targetFactionId;
          this.eventLogger.log('talent', '天才归附',
            `${char.name}加入了${this.factions.find(f => f.id === result.targetFactionId)?.name || '某阵营'}。${result.reason}`);
        } else if (result.action === 'independent') {
          this.eventLogger.log('talent', '天才自立',
            `${char.name}自立为王！${result.reason}`);
          // 找一块无人占领的格子作为自立据点
          const startTile = this._findEmptyTile() || { x: 5, y: 5 };
          this.mapData[startTile.y][startTile.x].ownerFactionId = `faction_genius_${char.id}`;
          this.mapData[startTile.y][startTile.x].city = {
            name: `${char.name}城`, level: 1, population: 1500, defense: 30, buildings: [],
          };
          const newFaction = {
            id: `faction_genius_${char.id}`,
            name: `${char.name}部`,
            color: 0x9b59b6,
            leaderId: char.id,
            capital: { x: startTile.x, y: startTile.y },
            tiles: [{ x: startTile.x, y: startTile.y }],
            resources: { gold: 300, food: 200 },
            population: 3000,
            stability: 50,
            techLevel: 5,
            characters: [char.id],
            armies: [],
            diplomacy: {},
          };
          this.factions.push(newFaction);
          this.lordAIs.push(new LordAI(newFaction, AIConfig.fromLevel('genius')));
        } else if (result.action === 'defect' && result.targetFactionId) {
          char.factionId = result.targetFactionId;
          this.eventLogger.log('talent', '人才叛逃',
            `${char.name}叛逃至${this.factions.find(f => f.id === result.targetFactionId)?.name || '他方'}！`);
        }
        eventBus.emit('genius-action', { character: char, action: result.action });
      }
    }
  }

  _generateOpinions() {
    // 为玩家所在阵营生成属臣意见
    const playerFaction = this.factions.find(f => f.id === this.playerFactionId);
    if (!playerFaction) return;

    const opinion = this.opinionSystem.spontaneousOpinion(
      this.charManager.characters, this.playerFactionId
    );
    if (opinion) {
      eventBus.emit('opinion', opinion);
    }
  }

  _executeDecision(decision, faction) {
    switch (decision.type) {
      case 'DIPLOMACY':
        if (decision.action === 'IMPROVE_RELATIONS') {
          const target = this.factions.find(f => f.id === decision.target);
          if (target && faction) {
            if (!faction.diplomacy[target.id]) {
              faction.diplomacy[target.id] = { relation: 0, status: 'peace' };
            }
            faction.diplomacy[target.id].relation = Math.min(100, faction.diplomacy[target.id].relation + 10);
          }
        }
        break;

      case 'ASSASSINATION':
        if (decision.action === 'ASSASSINATE' && faction) {
          const target = this.charManager.getCharacter(decision.target);
          const leader = this.charManager.getCharacter(faction.leaderId);
          if (target && leader && target.isAlive()) {
            const result = this.assassination.planAssassination(leader, target);
            if (result.success) {
              target.age = 999; // 标记死亡
              this.eventLogger.log('assassination', '刺杀成功',
                `${leader.name}策划的刺杀成功：${result.message}`);
            } else {
              this.eventLogger.log('assassination', '刺杀失败',
                `${result.message}`);
            }
          }
        }
        break;

      case 'DOMESTIC':
        if (decision.action === 'DEVELOP' && faction) {
          faction.resources.gold += 50;
          faction.stability = Math.min(100, (faction.stability || 75) + 2);
        }
        break;

      case 'MILITARY':
        if (!faction) break;
        if (decision.action === 'ATTACK') {
          this._executeAttack(faction, decision);
        } else if (decision.action === 'CONSCRIPT') {
          this._executeConscript(faction);
        }
        break;
    }
  }

  _executeAttack(attackerFaction, decision) {
    const targetFaction = this.factions.find(f => f.id === decision.target);
    if (!targetFaction) return;

    // 找目标阵营有城市的领地
    const targetCities = targetFaction.tiles.filter(t => this.mapData[t.y][t.x]?.city);
    if (targetCities.length === 0) return;
    const targetTile = targetCities[0];

    // 找进攻方将领（优先选军事属性最高的角色）
    const attackerChars = this.charManager.characters.filter(
      c => c.factionId === attackerFaction.id && c.isAlive()
    );
    const general = attackerChars.sort(
      (a, b) => b.realStats.military - a.realStats.military
    )[0];

    // 计算将军加成（基于将军 military 属性，0.8~1.5）
    const attBonus = general ? 0.8 + (general.realStats.military / 100) * 0.7 : 0.8;
    const defGeneral = attackerChars[0]; // 防守方用攻击方最高军事人才近似
    const defBonus = defGeneral ? 0.8 + (defGeneral.realStats.military / 100) * 0.7 : 0.8;

    const attArmy = new Army(attackerFaction.id, general?.id || null);
    attArmy.soldiers = 800 + Math.floor(Math.random() * 400);
    const defArmy = new Army(targetFaction.id, null);
    defArmy.soldiers = 400 + Math.floor(Math.random() * 300);

    // 执行战斗
    const terrain = this.mapData[targetTile.y][targetTile.x];
    const result = this.combatResolver.resolve(attArmy, defArmy, terrain, { att: attBonus, def: defBonus });

    // 处理结果
    const generalName = general ? general.name : '无名将领';
    if (result.result === 'attacker_victory') {
      // 转移领地所有权
      for (const t of decision.tiles || [targetTile]) {
        if (this.mapData[t.y]?.[t.x]) {
          const tile = this.mapData[t.y][t.x];
          // 从原阵营移除
          const idx = targetFaction.tiles.findIndex(t2 => t2.x === t.x && t2.y === t.y);
          if (idx >= 0) targetFaction.tiles.splice(idx, 1);
          // 添加到进攻方
          tile.ownerFactionId = attackerFaction.id;
          attackerFaction.tiles.push({ x: t.x, y: t.y });
        }
      }
      this.eventLogger.log('battle', '攻城略地',
        `${attackerFaction.name}的${generalName}攻占了${targetFaction.name}的城池！战损：进攻方${result.attackerCasualties}人，守军${result.defenderCasualties}人`);
    } else if (result.result === 'stalemate') {
      this.eventLogger.log('battle', '战事胶着',
        `${attackerFaction.name}进攻${targetFaction.name}未分胜负。战损：进攻方${result.attackerCasualties}人，守军${result.defenderCasualties}人`);
    } else {
      this.eventLogger.log('battle', '进攻受挫',
        `${attackerFaction.name}进攻${targetFaction.name}被击退！战损：进攻方${result.attackerCasualties}人，守军${result.defenderCasualties}人`);
    }

    // 阵营覆灭检查
    if (targetFaction.tiles.length === 0) {
      this.eventLogger.log('event', '阵营覆灭',
        `${targetFaction.name}已被${attackerFaction.name}消灭！`);
      this._onFactionDestroyed(targetFaction);
    }
  }

  _executeConscript(faction) {
    faction.resources.gold = Math.max(0, (faction.resources.gold || 0) - 200);
    // 增加人口转化为兵力储备的抽象表示
    this.eventLogger.log('battle', '征兵',
      `${faction.name}下达征兵令，消耗200金币扩充军备。`);
  }

  _onFactionDestroyed(faction) {
    // 将覆灭阵营的角色变为在野
    for (const char of this.charManager.characters) {
      if (char.factionId === faction.id) {
        char.factionId = null;
        char.role = 'wandering';
      }
    }
    // 移除 AI
    this.lordAIs = this.lordAIs.filter(ai => ai.faction.id !== faction.id);
  }

  _findEmptyTile() {
    const margin = 10;
    for (let attempt = 0; attempt < 50; attempt++) {
      const x = Math.floor(Math.random() * (CONFIG.MAP_WIDTH - margin * 2)) + margin;
      const y = Math.floor(Math.random() * (CONFIG.MAP_HEIGHT - margin * 2)) + margin;
      const tile = this.mapData[y][x];
      if (!tile.ownerFactionId && tile.terrain !== CONFIG.TERRAIN.WATER) {
        return { x, y };
      }
    }
    return null;
  }

  _refreshTalents() {
    const newTalents = this.talentPool.check(this.timeController.totalDays);
    if (newTalents.length > 0) {
      const names = newTalents.map(t => t.name).join('、');
      this.eventLogger.log('talent', '人才出世',
        `民间出现了新的才俊：${names}。`,
        { talents: newTalents.map(t => t.id) });
      eventBus.emit('talents-discovered', newTalents);

      // 偶尔触发推举/传闻事件
      if (Math.random() < 0.3) {
        this._triggerTalentDiscovery();
      }
    }
  }

  _triggerTalentDiscovery() {
    // 为玩家阵营触发人才发现事件
    const playerFaction = this.factions.find(f => f.id === this.playerFactionId);
    if (!playerFaction) return;

    const mode = Math.random();
    if (mode < 0.4) {
      // 推举：找一个高魅力的属臣来推荐
      const recommenders = this.charManager.characters.filter(
        c => c.factionId === this.playerFactionId && c.isAlive() && c.realStats.charisma > 50
      ).sort((a, b) => b.realStats.charisma - a.realStats.charisma);
      if (recommenders.length > 0) {
        const result = this.talentDiscovery.recommend(recommenders[0]);
        if (result) {
          this.eventLogger.log('talent', '推举',
            `${result.recommendation}`);
        }
      }
    } else if (mode < 0.7) {
      // 传闻
      const result = this.talentDiscovery.rumor();
      if (result) {
        this.eventLogger.log('talent', '传闻',
          result.rumor);
      }
    } else {
      // 考试（自动进行）
      const examiners = this.charManager.characters.filter(
        c => c.factionId === this.playerFactionId && c.isAlive()
      ).sort((a, b) => b.realStats.governance - a.realStats.governance);
      if (examiners.length > 0) {
        const result = this.talentDiscovery.conductExam(examiners[0], playerFaction);
        if (result) {
          this.eventLogger.log('talent', '考试',
            `考官${examiners[0].name}评价${result.talent.name}：${result.rating}`);
        }
      }
    }
  }

  _checkRandomEvents() {
    const event = this.randomEvents.generate(this.factions);
    if (event) {
      this.eventLogger.log('event', event.title, event.description);
      eventBus.emit('random-event', event);
    }
  }

  setupCamera() {
    this.input.on('pointermove', (pointer) => {
      if (!pointer.isDown) {
        const scrollSpeed = 8;
        const edge = 20;
        const cam = this.cameras.main;
        const w = this.scale.width;
        const h = this.scale.height;

        if (pointer.x < edge) cam.scrollX -= scrollSpeed;
        if (pointer.x > w - edge) cam.scrollX += scrollSpeed;
        if (pointer.y < edge) cam.scrollY -= scrollSpeed;
        if (pointer.y > h - edge) cam.scrollY += scrollSpeed;
      }
    });

    this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY) => {
      const cam = this.cameras.main;
      const zoom = Phaser.Math.Clamp(cam.zoom - deltaY * 0.001, 0.5, 2);
      cam.setZoom(zoom);
    });

    // 地图点击交互
    this.input.on('pointerdown', (pointer) => {
      const cam = this.cameras.main;
      const tileX = Math.floor((pointer.x + cam.scrollX) / CONFIG.TILE_SIZE);
      const tileY = Math.floor((pointer.y + cam.scrollY) / CONFIG.TILE_SIZE);

      if (tileX >= 0 && tileX < CONFIG.MAP_WIDTH && tileY >= 0 && tileY < CONFIG.MAP_HEIGHT) {
        const tile = this.mapData[tileY][tileX];
        eventBus.emit('tile-selected', { tile, x: tileX, y: tileY });
      }
    });
  }

  update(time, delta) {
    const result = this.timeController.tick(time);
    if (result.dateChanged) {
      this.eventScheduler.update(this.timeController.totalDays);
    }

    this.fpsText.setText(`FPS: ${this.game.loop.actualFps.toFixed(0)}`);
  }
}
