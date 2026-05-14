import { CONFIG } from '../config.js';

export class TimeController {
  constructor() {
    this.gameTime = 0;
    this.year = 1;
    this.month = 1;
    this.day = 1;
    this.speedIndex = 2;
    this.speeds = CONFIG.SPEEDS;
    this.dayDuration = (1 / CONFIG.BASE_TIME_SCALE) * 2000; // 1x=2000ms/天
    this.accumulator = 0;
    this.lastTimestamp = 0;
    this.running = false;
  }

  get speed() { return this.speeds[this.speedIndex]; }
  get isPaused() { return this.speed === 0; }
  get totalDays() { return this.gameTime; }

  start() {
    this.running = true;
    this.lastTimestamp = performance.now();
  }

  pause() {
    if (this.speedIndex !== 0) this._cachedSpeed = this.speedIndex;
    this.speedIndex = 0;
  }

  resume() {
    this.speedIndex = this._cachedSpeed ?? 2;
  }

  setSpeed(index) {
    this.speedIndex = Math.max(0, Math.min(this.speeds.length - 1, index));
  }

  togglePause() {
    if (this.isPaused) {
      this.resume();
    } else {
      this.pause();
    }
  }

  tick(timestamp) {
    if (!this.running || this.isPaused) {
      this.lastTimestamp = timestamp;
      return { deltaDays: 0, dateChanged: false };
    }

    const delta = timestamp - this.lastTimestamp;
    this.lastTimestamp = timestamp;

    const effectiveDuration = this.dayDuration / this.speed;
    this.accumulator += delta;

    const daysElapsed = Math.floor(this.accumulator / effectiveDuration);
    if (daysElapsed === 0) return { deltaDays: 0, dateChanged: false };

    this.accumulator -= daysElapsed * effectiveDuration;

    // 更新日期
    this.gameTime += daysElapsed;
    let remaining = this.gameTime;

    const newYear = Math.floor(remaining / 360) + 1;
    remaining %= 360;
    const newMonth = Math.floor(remaining / 30) + 1;
    const newDay = (remaining % 30) + 1;

    const changed = newYear !== this.year || newMonth !== this.month || newDay !== this.day;
    this.year = newYear;
    this.month = newMonth;
    this.day = newDay;

    return { deltaDays: daysElapsed, dateChanged: changed };
  }

  getDateString() {
    return `第${this.year}年 ${this.month}月 ${this.day}日`;
  }
}
