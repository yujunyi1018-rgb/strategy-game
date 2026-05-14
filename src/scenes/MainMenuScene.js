import Phaser from 'phaser';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create() {
    const { width, height } = this.scale;
    const cx = width / 2;

    this.cameras.main.setBackgroundColor('#0a0a15');

    // 装饰框
    const g = this.add.graphics();
    g.lineStyle(1, 0xf1c40f, 0.3);
    g.strokeRect(cx - 180, height * 0.18, 360, 60);
    g.lineStyle(1, 0xf1c40f, 0.15);
    g.strokeRect(cx - 200, height * 0.18 - 10, 400, 80);

    // 标题
    this.add.text(cx, height * 0.22, '群雄逐鹿', {
      fontSize: '52px', color: '#f1c40f',
      fontFamily: 'Microsoft YaHei, SimHei, sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(cx, height * 0.30, '—— 实时策略 · 争霸天下 ——', {
      fontSize: '16px', color: '#8e44ad',
      fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
    }).setOrigin(0.5);

    // 按钮
    const btnBase = {
      fontSize: '20px', color: '#ecf0f1',
      fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
    };
    const btnY = height * 0.48;

    this._createBtn(cx, btnY, '开 始 新 游 戏', btnBase, '#8e44ad', () => {
      this.scene.start('GameScene');
    });
    this._createBtn(cx, btnY + 65, '读  取  存  档', btnBase, '#2980b9', () => {
      try {
        const saves = JSON.parse(localStorage.getItem('strategy_game_saves') || '[]');
        if (saves.length === 0) {
          const t = this.add.text(cx, btnY + 100, '暂无存档', {
            fontSize: '16px', color: '#e74c3c',
            fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
          }).setOrigin(0.5);
          this.time.delayedCall(2000, () => t.destroy());
        } else {
          const names = saves.map(s => s.name).join('  |  ');
          const t = this.add.text(cx, btnY + 100, `存档列表: ${names}\n（在主界面读档功能待完善）`, {
            fontSize: '14px', color: '#f1c40f',
            fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
            align: 'center', lineSpacing: 6,
          }).setOrigin(0.5);
          this.time.delayedCall(3000, () => t.destroy());
        }
      } catch (e) {
        console.error('读取存档失败:', e);
      }
    });
    this._createBtn(cx, btnY + 120, '游  戏  设  置', btnBase, '#2c3e50', () => {
      const t = this.add.text(cx, btnY + 155, '设置功能开发中', {
        fontSize: '16px', color: '#7f8c8d',
        fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
      }).setOrigin(0.5);
      this.time.delayedCall(2000, () => t.destroy());
    });

    // 底部
    this.add.text(cx, height - 40, 'v0.1.0 · Phaser.js 构建', {
      fontSize: '12px', color: '#7f8c8d',
      fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
    }).setOrigin(0.5);
    this.add.text(cx, height - 20, '开发中版本', {
      fontSize: '11px', color: '#5a6a7a',
      fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
    }).setOrigin(0.5);
  }

  _createBtn(x, y, text, style, bgColor, cb) {
    const txt = this.add.text(0, 0, text, style).setOrigin(0.5);
    const w = txt.width + 80, h = txt.height + 16;
    const bg = this.add.graphics();
    const color = Phaser.Display.Color.HexStringToColor(bgColor).color;

    const draw = (brightness) => {
      bg.clear();
      bg.fillStyle(color, brightness);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 6);
    };
    draw(0.9);

    this.add.rectangle(x, y, w, h, 0xffffff, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => { draw(1); txt.setColor('#f1c40f'); })
      .on('pointerout', () => { draw(0.9); txt.setColor(style.color); })
      .on('pointerdown', cb);
  }
}
