// 底部事件通知条
export class EventLogPanel {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.bar = null;
    this.entries = [];
    this.maxVisible = 3;
  }

  create() {
    this.bar = document.createElement('div');
    this.bar.style.cssText = `
      position: absolute; bottom: 0; left: 0; width: 100%; height: 28px;
      background: rgba(0,0,0,0.75); border-top: 1px solid #2c3e50;
      display: flex; align-items: center; padding: 0 12px; gap: 16px;
      font-family: 'Microsoft YaHei', 'SimHei', sans-serif; z-index: 100;
      overflow: hidden;
    `;

    // 类型标签
    this.typeLabels = {
      battle: { label: '⚔ 战事', color: '#e74c3c' },
      diplomacy: { label: '🤝 外交', color: '#3498db' },
      talent: { label: '🌟 人才', color: '#f1c40f' },
      assassination: { label: '🗡 刺杀', color: '#e67e22' },
      domestic: { label: '🏛 内政', color: '#2ecc71' },
      event: { label: '📜 事件', color: '#9b59b6' },
    };

    this.container.appendChild(this.bar);
  }

  push(entry) {
    this.entries.unshift(entry);
    if (this.entries.length > 20) this.entries = this.entries.slice(0, 20);
    this._render();
  }

  _render() {
    if (!this.bar) return;
    const visible = this.entries.slice(0, this.maxVisible);
    this.bar.innerHTML = visible.map(e => {
      const meta = this.typeLabels[e.type] || { label: '📌 消息', color: '#95a5a6' };
      const time = e.timestamp ? new Date(e.timestamp).toLocaleTimeString() : '';
      return `<span style="color: ${meta.color}; font-size: 12px; white-space: nowrap;">
        ${meta.label} ${e.title} — ${e.description.substring(0, 40)}
        <span style="color: #5a6a7a; margin-left: 4px;">${time}</span>
      </span>`;
    }).join('');
  }
}
