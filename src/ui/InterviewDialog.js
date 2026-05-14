// 召见交流对话界面（暂停时居中显示）
export class InterviewDialog {
  constructor(containerId, interviewSystem) {
    this.container = document.getElementById(containerId);
    this.interviewSystem = interviewSystem;
    this.dialog = null;
    this.visible = false;
    this.currentCharacter = null;
    this.currentAssessment = null;
    this.onEndInterview = null;
  }

  show(character, assessment) {
    this.currentCharacter = character;
    this.currentAssessment = assessment || this._defaultAssessment(character.id);
    this._createDialog();
    this._renderTopics();
    this.dialog.classList.remove('hidden');
    this.visible = true;
    document.dispatchEvent(new CustomEvent('game-pause'));
  }

  hide() {
    if (this.dialog) {
      this.dialog.classList.add('hidden');
      this.visible = false;
    }
    document.dispatchEvent(new CustomEvent('game-resume'));
    if (this.onEndInterview) this.onEndInterview(this.currentAssessment);
  }

  _createDialog() {
    if (this.dialog) return;
    this.dialog = document.createElement('div');
    this.dialog.id = 'interview-dialog';
    this.dialog.className = 'hidden';
    this.dialog.style.cssText = `
      position: absolute; top: 0; left: 0; width: 100%; height: 100%;
      display: flex; align-items: center; justify-content: center;
      background: rgba(0,0,0,0.6); z-index: 1000;
    `;
    this.container.appendChild(this.dialog);
  }

  _renderTopics() {
    const char = this.currentCharacter;
    this.dialog.innerHTML = `
      <div style="
        background: #1a1a2e; border: 1px solid #34495e; border-radius: 8px;
        width: 500px; max-height: 80vh; overflow-y: auto; padding: 24px;
        color: #ecf0f1; font-family: 'Microsoft YaHei', 'SimHei', sans-serif;
      ">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h2 style="font-size: 18px; color: #f1c40f; margin: 0;">
            召见 ${char.name}
          </h2>
          <span style="font-size: 12px; color: #7f8c8d;">
            ${char.role === 'wandering' ? '在野' : '本阵营'}
          </span>
        </div>

        <div id="dialogue-area" style="
          background: #0d0d1a; border-radius: 6px; padding: 16px; margin-bottom: 16px;
          min-height: 120px; font-size: 14px; line-height: 1.6;
        ">选择一个话题，与${char.name}交谈…</div>

        <div id="topic-buttons" style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px;">
          <button data-topic="governance" style="topic-btn">🏛 治国</button>
          <button data-topic="military" style="topic-btn">⚔ 军事</button>
          <button data-topic="intelligence" style="topic-btn">🧠 智谋</button>
          <button data-topic="charisma" style="topic-btn">🤝 人事</button>
          <button data-topic="loyalty" style="topic-btn">🛡 忠义</button>
          <button data-topic="ambition" style="topic-btn">👑 志向</button>
        </div>

        <div id="assessment-update" style="
          font-size: 12px; color: #95a5a6; padding: 8px; margin-bottom: 12px;
          background: #0d0d1a; border-radius: 4px; min-height: 20px;
        "></div>

        <div style="text-align: right;">
          <button id="end-interview" style="
            background: #2c3e50; color: #bdc3c7; border: none; padding: 8px 16px;
            border-radius: 4px; cursor: pointer; font-size: 13px; font-family: inherit;
          ">结束召见</button>
        </div>
      </div>
    `;

    const style = document.createElement('style');
    style.textContent = `
      button[topic-btn] {
        background: #2c3e50; color: #ecf0f1; border: 1px solid #34495e;
        padding: 6px 12px; border-radius: 4px; cursor: pointer;
        font-size: 12px; font-family: inherit;
      }
      button[topic-btn]:hover { background: #34495e; }
    `;
    this.dialog.appendChild(style);

    // 绑定话题按钮 → 使用 InterviewSystem
    const dialogueArea = this.dialog.querySelector('#dialogue-area');
    const assessmentArea = this.dialog.querySelector('#assessment-update');
    const topicBtns = this.dialog.querySelectorAll('[data-topic]');

    topicBtns.forEach(btn => {
      btn.onclick = () => {
        const topic = btn.dataset.topic;
        const result = this.interviewSystem.conductInterview(this.currentAssessment, char, topic);
        this.currentAssessment = result.update;

        // 显示对话
        dialogueArea.innerHTML = `<b>你</b>：请教关于${btn.textContent.replace(/^[^\s]+\s/, '')}的看法。<br><br>
          <b>${char.name}</b>：${result.dialogue}`;

        // 显示评估更新
        const hints = result.clues.map(c => {
          const labels = { governance: '治理', military: '军事', intelligence: '智谋', charisma: '魅力', loyalty: '忠诚', ambition: '野心' };
          return `${labels[c.stat]}: ${c.hint}`;
        }).join('；');
        assessmentArea.innerHTML = `💡 你的判断：${hints}`;
      };
    });

    this.dialog.querySelector('#end-interview').onclick = () => this.hide();
  }

  _defaultAssessment(charId) {
    return {
      characterId: charId,
      estimated: { governance: 'unknown', military: 'unknown', intelligence: 'unknown', charisma: 'unknown', loyalty: 'unknown', ambition: 'unknown' },
      confidence: { governance: 0, military: 0, intelligence: 0, charisma: 0, loyalty: 0, ambition: 0 },
      interviews: [], playerTags: [], playerNotes: '',
    };
  }
}
