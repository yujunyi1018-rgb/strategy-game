import { TimeController } from '../time/TimeController.js';
import { Character } from '../character/Character.js';

// 存档管理器
export class SaveManager {
  constructor() {
    this.SAVE_KEY = 'strategy_game_saves';
  }

  // 存档列表
  listSaves() {
    try {
      const data = localStorage.getItem(this.SAVE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  // 保存游戏
  save(slotName, gameState) {
    const saves = this.listSaves();
    const saveData = {
      name: slotName,
      timestamp: Date.now(),
      date: new Date().toLocaleString('zh-CN'),
      gameState: this._serialize(gameState),
    };

    const existing = saves.findIndex(s => s.name === slotName);
    if (existing >= 0) {
      saves[existing] = saveData;
    } else {
      saves.push(saveData);
    }

    try {
      localStorage.setItem(this.SAVE_KEY, JSON.stringify(saves));
      return true;
    } catch (e) {
      console.error('保存失败:', e);
      return false;
    }
  }

  // 读档
  load(slotName) {
    const saves = this.listSaves();
    const save = saves.find(s => s.name === slotName);
    return save ? this._deserialize(save.gameState) : null;
  }

  // 删除存档
  delete(slotName) {
    const saves = this.listSaves().filter(s => s.name !== slotName);
    localStorage.setItem(this.SAVE_KEY, JSON.stringify(saves));
  }

  _serialize(state) {
    return {
      _version: 1,
      mapData: state.mapData,
      factions: state.factions,
      characters: (state.characters || []).map(c =>
        c instanceof Character ? c.toJSON() : c
      ),
      timeController: state.timeController ? {
        gameTime: state.timeController.gameTime,
        year: state.timeController.year,
        month: state.timeController.month,
        day: state.timeController.day,
        speedIndex: state.timeController.speedIndex,
        _cachedSpeed: state.timeController._cachedSpeed,
      } : null,
      playerFactionId: state.playerFactionId,
    };
  }

  _deserialize(data) {
    // 重建 TimeController（保留方法）
    const tc = new TimeController();
    if (data.timeController) {
      tc.gameTime = data.timeController.gameTime;
      tc.year = data.timeController.year;
      tc.month = data.timeController.month;
      tc.day = data.timeController.day;
      tc.speedIndex = data.timeController.speedIndex;
      tc._cachedSpeed = data.timeController._cachedSpeed;
      tc.lastTimestamp = performance.now();
    }

    // 重建 Characters（保留原型方法）
    const characters = (data.characters || []).map(c => Character.fromJSON(c));

    return {
      mapData: data.mapData,
      factions: data.factions,
      characters,
      timeController: tc,
      playerFactionId: data.playerFactionId,
    };
  }
}
