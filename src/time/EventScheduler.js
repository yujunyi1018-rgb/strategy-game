// 定时事件调度器
export class EventScheduler {
  constructor() {
    this.events = []; // [{ triggerDay: number, callback: fn, data: any, recurring: boolean, interval: number }]
    this.eventId = 0;
  }

  schedule(callback, delayDays, data = null, recurring = false) {
    const id = this.eventId++;
    this.events.push({
      id,
      triggerDay: delayDays,
      callback,
      data,
      recurring,
      interval: delayDays,
    });
    return id;
  }

  cancel(id) {
    this.events = this.events.filter(e => e.id !== id);
  }

  update(totalDays) {
    const triggered = [];
    this.events = this.events.filter(e => {
      if (totalDays >= e.triggerDay) {
        triggered.push(e);
        if (e.recurring) {
          e.triggerDay += e.interval;
          return true;
        }
        return false;
      }
      return true;
    });

    for (const event of triggered) {
      event.callback(event.data);
    }
  }
}
