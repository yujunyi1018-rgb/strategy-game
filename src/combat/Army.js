export class Army {
  constructor(ownerFactionId, generalId) {
    this.id = `army_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.ownerFactionId = ownerFactionId;
    this.generalId = generalId;
    this.soldiers = 1000;
    this.morale = 75;
    this.x = -1;
    this.y = -1;
    this.targetX = -1;
    this.targetY = -1;
    this.isMoving = false;
    this.speed = 1;
  }

  getStrength(modifiers = {}) {
    return this.soldiers * (this.morale / 100) * (modifiers.generalBonus || 1) *
           (modifiers.terrainBonus || 1) * (modifiers.techBonus || 1);
  }

  takeCasualties(percent) {
    const lost = Math.floor(this.soldiers * percent);
    this.soldiers -= lost;
    this.morale = Math.max(10, this.morale - percent * 50);
    return lost;
  }

  isAlive() {
    return this.soldiers > 0;
  }
}
