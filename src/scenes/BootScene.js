import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // 未来可加载字体、图标等资源
  }

  create() {
    this.scene.start('MainMenuScene');
  }
}
