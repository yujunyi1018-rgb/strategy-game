// 暂停菜单
export class PauseOverlay {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.el = null;
    this.visible = false;
    this.callbacks = {};
  }

  show(timeController, saveManager) {
    if (!this.el) this._create();
    this.el.style.display = 'flex';
    this.visible = true;
    timeController.pause();
  }

  hide(timeController) {
    if (this.el) this.el.style.display = 'none';
    this.visible = false;
    timeController.resume();
  }

  _create() {
    this.el = document.createElement('div');
    this.el.style.cssText = `
      position: absolute; top: 0; left: 0; width: 100%; height: 100%;
      display: none; align-items: center; justify-content: center;
      background: rgba(0,0,0,0.7); z-index: 1500;
    `;

    this.el.innerHTML = `
      <div style="
        background: #1a1a2e; border: 1px solid #34495e; border-radius: 8px;
        padding: 32px 48px; text-align: center;
        font-family: 'Microsoft YaHei', 'SimHei', sans-serif;
      ">
        <h2 style="color: #f1c40f; margin: 0 0 24px 0; font-size: 22px;">游 戏 暂 停</h2>
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <button class="pause-btn resume-btn">▶ 继续游戏</button>
          <button class="pause-btn save-btn">💾 保存游戏</button>
          <button class="pause-btn menu-btn">🏠 返回主菜单</button>
        </div>
        <p style="color: #7f8c8d; font-size: 12px; margin-top: 20px;">按 ESC 或 空格 继续</p>
      </div>
    `;

    // 样式
    const style = document.createElement('style');
    style.textContent = `
      .pause-btn {
        background: #2c3e50; color: #ecf0f1; border: 1px solid #34495e;
        padding: 10px 32px; border-radius: 6px; cursor: pointer;
        font-size: 15px; font-family: inherit; transition: all 0.2s;
      }
      .pause-btn:hover { background: #34495e; border-color: #f1c40f; }
      .resume-btn { background: #8e44ad; border-color: #9b59b6; }
      .resume-btn:hover { background: #9b59b6; }
    `;
    this.el.appendChild(style);

    this.el.querySelector('.resume-btn').onclick = () => this._emit('resume');
    this.el.querySelector('.save-btn').onclick = () => this._emit('save');
    this.el.querySelector('.menu-btn').onclick = () => this._emit('menu');

    this.container.appendChild(this.el);
  }

  on(action, cb) { this.callbacks[action] = cb; }

  _emit(action) {
    if (this.callbacks[action]) this.callbacks[action]();
  }
}
