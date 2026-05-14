// 游戏常量配置
export const CONFIG = {
  // 地图
  MAP_WIDTH: 80,
  MAP_HEIGHT: 60,
  TILE_SIZE: 32,

  // 阵营
  FACTION_COLORS: [
    0xe74c3c, 0x3498db, 0x2ecc71, 0xf39c12,
    0x9b59b6, 0x1abc9c, 0xe67e22, 0x34495e,
    0xc0392b, 0x2980b9, 0x27ae60, 0xd35400,
  ],
  MIN_FACTIONS: 4,
  MAX_FACTIONS: 8,

  // 时间
  BASE_TIME_SCALE: 1,           // 1游戏日 = 2现实秒
  SPEEDS: [0, 0.5, 1, 2, 5],   // 速度挡位，0=暂停
  AI_DECISION_INTERVAL: 10,     // AI决策最小间隔（游戏日）

  // 城市
  CITIES_PER_FACTION_MIN: 3,
  CITIES_PER_FACTION_MAX: 5,

  // 地形类型
  TERRAIN: {
    WATER: 'water',
    PLAIN: 'plain',
    FOREST: 'forest',
    HILL: 'hill',
    MOUNTAIN: 'mountain',
    DESERT: 'desert',
    SWAMP: 'swamp',
  },

  // 角色
  STAT_RANGE: [0, 100],
  GENIUS_CHANCE: 0.05,         // 天才出现概率
  TALENT_REFRESH_DAYS: [60, 120], // 人才刷新间隔（游戏日）
};
