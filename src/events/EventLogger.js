// 事件日志
export class EventLogger {
  constructor(maxEntries = 500, bus = null) {
    this.entries = [];
    this.maxEntries = maxEntries;
    this.bus = bus;
  }

  log(type, title, description, data = {}) {
    const entry = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type, // 'battle','diplomacy','talent','assassination','domestic','event'
      title,
      description,
      timestamp: Date.now(),
      data,
    };

    this.entries.unshift(entry);

    // 限制数量
    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(0, this.maxEntries);
    }

    // 通过事件总线推送
    if (this.bus) {
      this.bus.emit('event-logged', entry);
    }

    return entry;
  }

  getRecent(count = 20) {
    return this.entries.slice(0, count);
  }

  getByType(type) {
    return this.entries.filter(e => e.type === type);
  }

  clear() {
    this.entries = [];
  }
}
