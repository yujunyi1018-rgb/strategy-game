# 群雄逐鹿 — 实时策略游戏

> 扮演随机阵营的首领，通过治理、外交、军事手段统一天下。

---

## 快速开始

### 环境要求
- **Node.js** >= 18.x
- **npm** >= 9.x

### 安装与运行

```bash
# 安装依赖
npm install

# 启动开发服务器（浏览器）
npm run dev

# 生产构建
npm run build

# 运行测试
npm test
```

启动后浏览器打开 `http://localhost:5173` 即可开始游戏。

---

## 玩法指南

### 基本操作

| 操作 | 按键/方式 |
|------|-----------|
| 移动视野 | 鼠标移到屏幕边缘 |
| 缩放地图 | 鼠标滚轮 |
| 选择地块 | 左键点击（显示地形/城市信息） |
| 暂停/恢复 | `空格键` 或 HUD 的 ⏸ 按钮 |
| 加速/减速 | HUD 的 `[-]` `[+]` 按钮（0.5x / 1x / 2x / 5x） |
| 保存游戏 | `Ctrl+S` 或 HUD 的 💾 按钮 |
| 关闭面板 | `ESC`（按优先级：对话→阵营→暂停） |
| 打开暂停菜单 | `ESC`（无其他面板时） |

### 游戏界面

```
┌──────────────────────────────────────────────────────────────┐
│  第1年 1月 1日    速度: 1x    [⏸] [-] [+]    📊 阵营  💾 存档│  ← HUD
├──────────────────────────────────────────────────────────────┤
│                                                              │
│                     [地图区域 · 80×60]                        │
│                                                              │
│   ■ 水域 | (12, 8)                            🌟 人才出世：   │  ← 地块提示
│                                              张三           │  ← Toast通知
│  ⚔ 战事 — 天策进攻龙渊...                       │  ← 事件通知条
└──────────────────────────────────────────────────────────────┘
```

### 核心系统

#### 地图
- 80×60 格，7种地形：水域/平原/森林/丘陵/山地/沙漠/沼泽
- Perlin 噪声生成，元胞自动机平滑
- 城市显示为带阵营色边框的白色方块，首都为金色粗边框

#### 阵营
- 每局 4~8 个随机阵营，Voronoi 距离法分配领地
- 每个阵营 3~5 个城市（含首都）
- 12 种阵营颜色

#### 角色 — 双面模型
- **隐藏属性**（仅 AI 可见）：治理/军事/智谋/魅力/忠诚/野心（0~100）
- **模糊评估**（玩家可见）：unknown / low / mid / high / exceptional
- **性格特质**：战略/鲁莽/残忍/仁厚/诚实/欺诈等 14 种
- **技能**：后勤/伏击/水军/攻城/外交等 10 种

#### 召见交流
1. 点击角色详情面板右侧的 **"召见交流"** 按钮
2. 选择话题方向（治国/军事/智谋/人事/忠义/志向）
3. 角色根据隐藏属性生成个性化对话
4. 你的评估会随交流更新（高魅力可能误导，高智谋可藏拙）
5. 旁人的评价也可能失真（7种偏差因素）

#### AI 领主
- 5层行为树：生存评估→战略扩张→外交→内政→人才管理
- 智能等级：low / normal / high / genius
- 天才角色会评估阵营实力，可能叛逃或自立

#### 战斗
- 兰彻斯特方程简化版战斗结算
- 将军 `military` 属性影响战斗力（0.8~1.5 倍加成）
- 地形提供防御加成
- 阵营覆灭时角色变为在野

#### 随机事件
- 10% 概率触发：瘟疫/丰收/匪患/节庆/人口流入
- 影响阵营的人口、稳定度、资源

---

## 项目架构

```
src/
├── scenes/          Phaser 场景
│   ├── BootScene.js         启动场景（资源预加载）
│   ├── MainMenuScene.js     主菜单
│   ├── GameScene.js         游戏主场景（核心+全系统联调）
│   └── UIScene.js           覆盖层 UI（HUD/面板/对话）
├── map/             地图系统
│   ├── MapGenerator.js      Perlin 噪声 + 元胞自动机
│   ├── MapRenderer.js       Phaser Graphics 渲染
│   └── TileData.js          地块数据模型
├── faction/         阵营系统
│   ├── Faction.js           阵营数据模型
│   └── FactionManager.js    Voronoi 领地分配
├── character/       角色系统
│   ├── Character.js         双面模型（隐藏属性+原型链序列化）
│   ├── CharacterManager.js  角色生成/管理/评估存储
│   ├── InterviewSystem.js   召见交流（话题模板+线索映射）
│   ├── OpinionSystem.js     旁人评价（7种失真因素）
│   ├── TalentPool.js        在野人才刷新
│   ├── TalentDiscovery.js   推举/考试/传闻发现
│   └── Assassination.js     刺杀系统
├── ai/              AI 系统
│   ├── AIConfig.js          智能/性格参数
│   ├── BehaviorTree.js      轻量行为树引擎
│   ├── LordAI.js            领主 5 层决策
│   └── GeniusAI.js          天才角色叛逃/自立
├── combat/          战斗系统
│   ├── Army.js              军队模型
│   ├── CombatResolver.js    兰彻斯特方程结算
│   └── SiegeSystem.js       围城系统
├── time/            时间系统
│   ├── TimeController.js    时钟/暂停/加速
│   └── EventScheduler.js    定时事件调度
├── events/          事件系统
│   ├── EventBus.js          全局发布/订阅总线
│   ├── EventLogger.js       事件日志（500条上限）
│   └── RandomEvents.js      随机事件生成
├── ui/              DOM 覆盖层
│   ├── CharacterPanel.js    角色详情（模糊评估）
│   ├── InterviewDialog.js   召见对话界面
│   ├── FactionPanel.js      阵营概览表格
│   ├── PauseOverlay.js      暂停菜单
│   └── EventLogPanel.js     事件通知条
├── save/            存档系统
│   └── SaveManager.js       LocalStorage + 手动序列化
├── utils/           工具
│   ├── RNG.js               种子随机数生成器
│   └── NameGenerator.js     中文名称生成器
├── config.js         游戏常量配置
└── main.js           Phaser 游戏入口
```

### 核心设计理念

**信息不对称**：角色属性对玩家隐藏，只能通过交流对话和旁人评价推断。评价可能因说话者的忠诚/野心/能力而失真。

**种子随机**：`RNG.js` 提供可复现的随机序列（Mulberry32 算法），便于调试和 replay。

**DOM + Canvas 混合**：游戏地图用 Phaser Canvas 渲染，UI 面板用 DOM 覆盖层，简化样式开发。

---

## 开发指南

### 配置文件

`src/config.js` — 修改地图尺寸、阵营数量、速度档位等：

```js
MAP_WIDTH: 80,        // 地图宽度（格）
MAP_HEIGHT: 60,       // 地图高度（格）
TILE_SIZE: 32,        // 每格像素
MIN_FACTIONS: 4,      // 最少阵营
MAX_FACTIONS: 8,      // 最多阵营
SPEEDS: [0, 0.5, 1, 2, 5],  // 速度档位
```

### 增加新内容

- **地形类型**：在 `config.js` 的 `TERRAIN` 添加 → `MapGenerator.js` 映射高度 → `TileData.js` 添加移动/防御系数 → `MapRenderer.js` 添加颜色
- **角色特质**：在 `CharacterManager.js` 的 `TRAIT_POOL` 添加 → `InterviewSystem.js` 添加语风
- **事件类型**：在 `RandomEvents.js` 的 `eventTypes` 添加 → 实现 `case` 分支
- **AI 决策**：在 `LordAI.js` 的 `_buildTree()` 添加行为树节点 → `GameScene._executeDecision()` 添加 `case`

### Electron 打包

```bash
npm run electron:dev     # 开发模式启动 Electron
npm run electron:build   # 打包为桌面应用
```

> 注意：国内网络问题可能导致 Electron 下载失败，需配置镜像或代理。

### 测试

```bash
npm test                 # 运行 Jest 测试套件
```

---

## FAQ

**Q: 存档存在哪里？**  
A: 浏览器 LocalStorage，key 为 `strategy_game_saves`。

**Q: 如何修改游戏速度？**  
A: 修改 `config.js` 的 `BASE_TIME_SCALE`（默认 1 游戏日 = 2 现实秒）或 `SPEEDS` 数组。

**Q: 角色属性范围？**  
A: 全部隐藏属性为 0~100，普通角色 20~80，天才可达 100。

---

## 技术栈

| 技术 | 用途 |
|------|------|
| [Vite](https://vitejs.dev/) | 开发服务器 + 构建 |
| [Phaser.js 3.x](https://phaser.io/) | Canvas 游戏引擎 |
| [simplex-noise](https://github.com/jwagner/simplex-noise) | Perlin 噪声地图生成 |
| [d3-delaunay](https://github.com/d3/d3-delaunay) | Voronoi 阵营领地分配 |
| [Electron](https://www.electronjs.org/) | 桌面应用打包 |
| [Jest](https://jestjs.io/) | 单元测试 |

---

## 许可证

MIT
