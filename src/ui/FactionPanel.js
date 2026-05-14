// 阵营概览面板
export class FactionPanel {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.panel = null;
  }

  create() {
    this.panel = document.createElement('div');
    this.panel.id = 'faction-panel';
    this.panel.style.cssText = `
      position: absolute; left: 50%; top: 36px; transform: translateX(-50%);
      background: rgba(20, 20, 30, 0.9); border: 1px solid #34495e;
      border-radius: 6px; padding: 12px 20px; color: #ecf0f1;
      font-family: 'Microsoft YaHei', 'SimHei', sans-serif;
      display: none; z-index: 100;
    `;
    this.container.appendChild(this.panel);
  }

  show(factions, playerFactionId) {
    if (!this.panel) this.create();

    let html = `<table style="font-size: 12px; border-collapse: collapse;">
      <tr style="border-bottom: 1px solid #34495e;">
        <th style="padding: 4px 12px; text-align: left;">阵营</th>
        <th style="padding: 4px 12px;">领地</th>
        <th style="padding: 4px 12px;">人口</th>
        <th style="padding: 4px 12px;">科技</th>
        <th style="padding: 4px 12px;">稳定</th>
        <th style="padding: 4px 12px;">人才</th>
      </tr>
    `;

    for (const f of factions) {
      const isPlayer = f.id === playerFactionId;
      const colorHex = `#${f.color.toString(16).padStart(6, '0')}`;
      const charCount = f.characters?.length || 0;

      html += `
        <tr style="${isPlayer ? 'background: rgba(241,196,15,0.1);' : ''} border-bottom: 1px solid #2c3e50;">
          <td style="padding: 4px 12px;">
            <span style="color: ${colorHex}; font-weight: bold;">■</span>
            ${f.name}${isPlayer ? ' (玩家)' : ''}
          </td>
          <td style="padding: 4px 12px; text-align: center;">${f.tiles?.length || 0}</td>
          <td style="padding: 4px 12px; text-align: center;">${(f.population / 10000).toFixed(1)}万</td>
          <td style="padding: 4px 12px; text-align: center;">${f.techLevel || 0}</td>
          <td style="padding: 4px 12px; text-align: center; color: ${f.stability > 60 ? '#2ecc71' : f.stability > 30 ? '#f39c12' : '#e74c3c'}">
            ${f.stability || 0}
          </td>
          <td style="padding: 4px 12px; text-align: center;">${charCount}</td>
        </tr>
      `;
    }

    html += `</table>`;
    this.panel.innerHTML = html;
    this.panel.style.display = 'block';
  }

  hide() {
    if (this.panel) this.panel.style.display = 'none';
  }
}
