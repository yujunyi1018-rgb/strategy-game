// 角色面板 — ★只显示模糊评估，不显示数字属性
export class CharacterPanel {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.panel = null;
    this.visible = false;
  }

  show(character, assessment, playerFactionId) {
    this._createPanel();
    this._render(character, assessment, playerFactionId);
    this.panel.classList.remove('hidden');
    this.visible = true;
  }

  hide() {
    if (this.panel) {
      this.panel.classList.add('hidden');
      this.visible = false;
    }
  }

  _createPanel() {
    if (this.panel) return;
    this.panel = document.createElement('div');
    this.panel.id = 'character-panel';
    this.panel.className = 'hidden';
    this.panel.style.cssText = `
      position: absolute; right: 0; top: 36px; width: 280px; height: calc(100% - 36px);
      background: rgba(20, 20, 30, 0.92); border-left: 1px solid #34495e;
      padding: 16px; overflow-y: auto; color: #ecf0f1; font-size: 13px;
      font-family: 'Microsoft YaHei', 'SimHei', sans-serif;
    `;
    this.container.appendChild(this.panel);
  }

  _render(character, assessment, playerFactionId) {
    const isMyFaction = character.factionId === playerFactionId;
    const roleLabels = { leader: '首领', advisor: '谋士', general: '将军', talent: '人才', wandering: '在野' };

    let html = `
      <div style="border-bottom: 1px solid #34495e; padding-bottom: 12px; margin-bottom: 12px;">
        <h2 style="font-size: 18px; color: #f1c40f; margin: 0;">${character.name}</h2>
        <span style="font-size: 12px; color: #95a5a6;">${roleLabels[character.role] || '在野'} · ${character.age}岁</span>
        ${character.isGenius ? '<span style="color: #e74c3c; font-size: 12px; margin-left: 8px;">⚡ 奇才</span>' : ''}
      </div>
    `;

    // 才略评估（模糊）
    html += `<div style="margin-bottom: 12px;"><h3 style="font-size: 14px; color: #bdc3c7; margin: 0 0 8px 0;">才略评估</h3>`;

    const statLabels = {
      governance: '治理', military: '军事', intelligence: '智谋',
      charisma: '魅力', loyalty: '忠诚', ambition: '野心',
    };
    const levelLabels = {
      unknown: '未知', low: '平庸', mid: '中平', high: '出众', exceptional: '卓越',
    };
    const levelColors = {
      unknown: '#7f8c8d', low: '#e74c3c', mid: '#f39c12', high: '#2ecc71', exceptional: '#f1c40f',
    };

    for (const [key, label] of Object.entries(statLabels)) {
      const est = assessment?.estimated?.[key] || 'unknown';
      const conf = assessment?.confidence?.[key] || 0;
      const confidenceLabel = conf < 0.3 ? ' (印象模糊)' : conf < 0.7 ? ' (略有把握)' : ' (确信)';

      html += `
        <div style="display: flex; justify-content: space-between; padding: 2px 0;">
          <span style="color: #bdc3c7;">${label}</span>
          <span style="color: ${levelColors[est]};">
            ${levelLabels[est]}<span style="color: #7f8c8d; font-size: 11px;">${confidenceLabel}</span>
          </span>
        </div>
      `;
    }

    html += `</div>`;

    // 特质
    if (character.traits?.length > 0) {
      html += `<div style="margin-bottom: 12px;">
        <h3 style="font-size: 14px; color: #bdc3c7; margin: 0 0 8px 0;">性格特质</h3>
        <span>${character.traits.map(t => `<span style="background: #34495e; padding: 2px 8px; border-radius: 3px; margin-right: 4px;">${t}</span>`).join('')}</span>
      </div>`;
    }

    // 技能
    if (character.skills?.length > 0) {
      html += `<div style="margin-bottom: 12px;">
        <h3 style="font-size: 14px; color: #bdc3c7; margin: 0 0 8px 0;">技能</h3>
        <span>${character.skills.map(s => `<span style="background: #2c3e50; padding: 2px 8px; border-radius: 3px; margin-right: 4px;">${s}</span>`).join('')}</span>
      </div>`;
    }

    // 私人备注
    html += `
      <div style="margin-bottom: 12px;">
        <h3 style="font-size: 14px; color: #bdc3c7; margin: 0 0 8px 0;">领主备注</h3>
        <div style="display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 8px;">
          ${['可信','可疑','重点培养','监视','可用'].map(tag => `
            <span style="background: #2c3e50; padding: 2px 8px; border-radius: 3px; cursor: pointer;
              ${assessment?.playerTags?.includes(tag) ? 'border: 1px solid #f1c40f;' : ''}"
              onclick="console.log('toggle tag ${tag}')">${tag}</span>
          `).join('')}
        </div>
        <textarea placeholder="记录你对这个人的看法…" style="
          width: 100%; height: 80px; background: #1a1a2e; border: 1px solid #34495e;
          color: #ecf0f1; padding: 8px; border-radius: 4px; resize: none;
          font-family: inherit; font-size: 12px;
        ">${assessment?.playerNotes || ''}</textarea>
      </div>
    `;

    // 历史事迹
    if (character.history?.notableDeeds?.length > 0) {
      html += `<div>
        <h3 style="font-size: 14px; color: #bdc3c7; margin: 0 0 8px 0;">事迹</h3>
        ${character.history.notableDeeds.slice(-5).map(d => `
          <div style="font-size: 12px; color: #95a5a6; padding: 2px 0;">· ${d.description}</div>
        `).join('')}
      </div>`;
    }

    html += `<div style="text-align: center; margin-top: 16px;">
      <button id="btn-interview" style="
        background: #2980b9; color: white; border: none; padding: 8px 24px;
        border-radius: 4px; cursor: pointer; font-size: 13px; font-family: inherit;
      ">召见交流</button>
    </div>`;

    this.panel.innerHTML = html;

    // 绑召见按钮事件
    const btn = this.panel.querySelector('#btn-interview');
    if (btn) {
      btn.onclick = () => {
        document.dispatchEvent(new CustomEvent('interview-character', {
          detail: { characterId: character.id },
        }));
      };
    }
  }
}
