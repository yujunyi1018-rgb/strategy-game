import Phaser from 'phaser';
import { CharacterPanel } from '../ui/CharacterPanel.js';
import { InterviewDialog } from '../ui/InterviewDialog.js';
import { FactionPanel } from '../ui/FactionPanel.js';
import { PauseOverlay } from '../ui/PauseOverlay.js';
import { EventLogPanel } from '../ui/EventLogPanel.js';
import { eventBus } from '../events/EventBus.js';

export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' });
    this._handlers = {}; // 存储所有需要清理的 handler 引用
  }

  init(data) {
    this.gameScene = data.gameScene;
    this.timeController = data.timeController;
    this.factions = data.factions;
    this.charManager = data.charManager;
    this.interviewSystem = data.interviewSystem;
    this.saveManager = data.saveManager;
    this.eventLogger = data.eventLogger;
  }

  create() {
    // UI组件
    this.charPanel = new CharacterPanel('ui-layer');
    this.interviewDialog = new InterviewDialog('ui-layer', this.interviewSystem);
    this.factionPanel = new FactionPanel('ui-layer');
    this.factionPanelVisible = false;

    // 暂停菜单
    this.pauseOverlay = new PauseOverlay('ui-layer');
    this._wirePauseOverlay();

    // 底部事件通知条
    this.eventLogPanel = new EventLogPanel('ui-layer');
    this.eventLogPanel.maxVisible = 4;
    this.eventLogPanel.create();

    // 地块信息提示
    this.tileInfoEl = this._createTileInfo();

    // 意见通知DOM
    this._createOpinionToast();

    this._createHUD();
    this._setupEventListeners();
    this._setupKeyboard();
  }

  // ★ 场景关闭时清理所有监听器，防止内存泄漏和重复绑定
  shutdown() {
    this._removeEventListeners();
    this._removeKeyboard();
  }

  _createHUD() {
    const { width } = this.scale;
    const hudBg = this.add.graphics();
    hudBg.fillStyle(0x000000, 0.6);
    hudBg.fillRect(0, 0, width, 36);
    hudBg.setScrollFactor(0).setDepth(200);

    const style = {
      fontSize: '14px', color: '#ecf0f1',
      fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
    };

    this.dateText = this.add.text(16, 10, '', style).setScrollFactor(0).setDepth(201);
    this.speedText = this.add.text(200, 10, '', style).setScrollFactor(0).setDepth(201);

    this.add.text(340, 10, '[ ⏸ ]', {
      ...style, fontSize: '16px', color: '#f1c40f',
    }).setScrollFactor(0).setDepth(201).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.timeController.togglePause());

    this.add.text(380, 10, '[-]', style).setScrollFactor(0).setDepth(201)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.timeController.setSpeed(this.timeController.speedIndex - 1));

    this.add.text(410, 10, '[+]', style).setScrollFactor(0).setDepth(201)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.timeController.setSpeed(this.timeController.speedIndex + 1));

    this.add.text(width - 180, 10, '📊 阵营', style).setScrollFactor(0).setDepth(201)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this._toggleFactionPanel());

    this.add.text(width - 100, 10, '💾 存档', style).setScrollFactor(0).setDepth(201)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this._quickSave());
  }

  _setupEventListeners() {
    this._handlers = {};

    // 保存 handler 引用以便后续清理
    this._handlers.interviewCharacter = (e) => {
      const char = this.charManager?.getCharacter(e.detail.characterId);
      if (char && char.isAlive()) {
        const assessment = this.gameScene?.charManager?.getAssessmentFor(char.id);
        this.interviewDialog.show(char, assessment);
        this.interviewDialog.onEndInterview = (updated) => {
          if (updated && this.gameScene?.charManager) {
            this.gameScene.charManager.updateAssessment(char.id, updated);
          }
        };
      }
    };

    this._handlers.gamePause = () => this.timeController.pause();
    this._handlers.gameResume = () => this.timeController.resume();
    this._handlers.opinion = (opinion) => this._showOpinionToast(opinion);
    this._handlers.talents = (talents) => {
      const names = talents.map(t => `${t.name}`).join('、');
      this._showToast(`🌟 人才出世：${names}`, '#f1c40f');
    };
    this._handlers.eventLogged = (entry) => this.eventLogPanel.push(entry);
    this._handlers.tileSelected = (data) => this._showTileInfo(data);

    // 注册 DOM 事件
    document.addEventListener('interview-character', this._handlers.interviewCharacter);
    document.addEventListener('game-pause', this._handlers.gamePause);
    document.addEventListener('game-resume', this._handlers.gameResume);

    // 注册 EventBus 事件
    eventBus.on('opinion', this._handlers.opinion);
    eventBus.on('talents-discovered', this._handlers.talents);
    eventBus.on('event-logged', this._handlers.eventLogged);
    eventBus.on('tile-selected', this._handlers.tileSelected);
  }

  _removeEventListeners() {
    document.removeEventListener('interview-character', this._handlers.interviewCharacter);
    document.removeEventListener('game-pause', this._handlers.gamePause);
    document.removeEventListener('game-resume', this._handlers.gameResume);

    eventBus.off('opinion', this._handlers.opinion);
    eventBus.off('talents-discovered', this._handlers.talents);
    eventBus.off('event-logged', this._handlers.eventLogged);
    eventBus.off('tile-selected', this._handlers.tileSelected);
  }

  _setupKeyboard() {
    this._handlers.keydown = (e) => {
      if (e.key === ' ' || e.key === 'Space') {
        e.preventDefault();
        if (this.pauseOverlay.visible) {
          this.pauseOverlay.hide(this.timeController);
          return;
        }
        this.timeController.togglePause();
      }
      if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this._quickSave();
      }
      if (e.key === 'Escape') {
        if (this.interviewDialog.visible) {
          this.interviewDialog.hide();
        } else if (this.factionPanelVisible) {
          this._toggleFactionPanel();
        } else if (this.pauseOverlay.visible) {
          this.pauseOverlay.hide(this.timeController);
        } else {
          this.pauseOverlay.show(this.timeController, this.saveManager);
        }
      }
    };
    document.addEventListener('keydown', this._handlers.keydown);
  }

  _removeKeyboard() {
    document.removeEventListener('keydown', this._handlers.keydown);
  }

  _quickSave() {
    if (!this.saveManager) return;
    const state = {
      mapData: this.gameScene?.mapData,
      factions: this.factions,
      characters: this.charManager?.characters,
      timeController: this.timeController,
      playerFactionId: this.gameScene?.playerFactionId,
    };
    const ok = this.saveManager.save(`自动存档_${this.timeController.getDateString()}`, state);
    this._showToast(ok ? '✅ 存档成功' : '❌ 存档失败', ok ? '#2ecc71' : '#e74c3c');
  }

  _createOpinionToast() {
    this.toastEl = document.createElement('div');
    this.toastEl.id = 'toast';
    this.toastEl.style.cssText = `
      position: absolute; bottom: 50px; left: 50%; transform: translateX(-50%);
      background: rgba(20,20,30,0.9); border: 1px solid #34495e; border-radius: 6px;
      padding: 10px 20px; color: #ecf0f1; font-size: 13px; z-index: 2000;
      max-width: 500px; text-align: center; display: none;
      font-family: 'Microsoft YaHei', 'SimHei', sans-serif;
      transition: opacity 0.3s;
    `;
    document.getElementById('ui-layer').appendChild(this.toastEl);
  }

  _showToast(text, color = '#ecf0f1') {
    this.toastEl.textContent = text;
    this.toastEl.style.color = color;
    this.toastEl.style.display = 'block';
    this.toastEl.style.opacity = '1';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.style.opacity = '0';
      setTimeout(() => { this.toastEl.style.display = 'none'; }, 300);
    }, 4000);
  }

  _showOpinionToast(opinion) {
    const color = opinion.direction > 0.3 ? '#2ecc71' : opinion.direction < -0.3 ? '#e74c3c' : '#f1c40f';
    this._showToast(opinion.text, color);
  }

  _toggleFactionPanel() {
    if (this.factionPanelVisible) {
      this.factionPanel.hide();
      this.factionPanelVisible = false;
    } else {
      this.factionPanel.show(this.factions, this._getPlayerFactionId());
      this.factionPanelVisible = true;
    }
  }

  _getPlayerFactionId() {
    return this.gameScene?.playerFactionId || this.factions?.[0]?.id;
  }

  _wirePauseOverlay() {
    this.pauseOverlay.on('resume', () => {
      this.pauseOverlay.hide(this.timeController);
    });

    this.pauseOverlay.on('save', () => {
      const state = {
        mapData: this.gameScene?.mapData,
        factions: this.factions,
        characters: this.charManager?.characters,
        timeController: this.timeController,
        playerFactionId: this.gameScene?.playerFactionId,
      };
      const name = `手动存档_${this.timeController.getDateString()}`;
      const ok = this.saveManager.save(name, state);
      this._showToast(ok ? '✅ 存档成功' : '❌ 存档失败', ok ? '#2ecc71' : '#e74c3c');
      this.pauseOverlay.hide(this.timeController);
    });

    this.pauseOverlay.on('menu', () => {
      this.timeController.pause();
      this.scene.stop('GameScene');
      this.scene.stop('UIScene');
      this.scene.start('MainMenuScene');
    });
  }

  _createTileInfo() {
    const el = document.createElement('div');
    el.id = 'tile-info';
    el.style.cssText = `
      position: absolute; bottom: 36px; left: 12px;
      background: rgba(20,20,30,0.9); border: 1px solid #34495e; border-radius: 4px;
      padding: 6px 12px; color: #ecf0f1; font-size: 12px; z-index: 2000;
      display: none; font-family: 'Microsoft YaHei', 'SimHei', sans-serif;
      pointer-events: none; max-width: 300px;
    `;
    document.getElementById('ui-layer').appendChild(el);
    return el;
  }

  _showTileInfo(data) {
    const { tile, x, y } = data;
    if (!tile) return;

    const terrainNames = {
      water: '水域', plain: '平原', forest: '森林',
      hill: '丘陵', mountain: '山地', desert: '沙漠', swamp: '沼泽',
    };
    const terrainColors = {
      water: '#3498db', plain: '#2ecc71', forest: '#27ae60',
      hill: '#f39c12', mountain: '#7f8c8d', desert: '#e67e22', swamp: '#8e44ad',
    };

    const faction = tile.ownerFactionId
      ? this.factions?.find(f => f.id === tile.ownerFactionId)
      : null;
    const cityInfo = tile.city ? ` | 🏘 ${tile.city.name} Lv.${tile.city.level}` : '';

    this.tileInfoEl.innerHTML = `
      <span style="color: ${terrainColors[tile.terrain] || '#95a5a6'}">■</span>
      ${terrainNames[tile.terrain] || tile.terrain}
      <span style="color: #5a6a7a; margin: 0 4px;">|</span>
      (${x}, ${y})
      ${cityInfo}
      ${faction ? `<span style="color: #5a6a7a; margin: 0 4px;">|</span> ${faction.name}` : ''}
    `;
    this.tileInfoEl.style.display = 'block';
    clearTimeout(this._tileInfoTimer);
    this._tileInfoTimer = setTimeout(() => {
      this.tileInfoEl.style.display = 'none';
    }, 5000);
  }

  update() {
    const tc = this.timeController;
    this.dateText.setText(tc.getDateString());
    this.speedText.setText(`速度: ${tc.isPaused ? '暂停' : `${tc.speed}x`}`);
  }
}
