export class SiegeSystem {
  constructor() {
    this.activeSieges = [];
  }

  startSiege(army, cityTile) {
    if (!cityTile?.city) return false;
    const existing = this.activeSieges.find(s => s.cityTile === cityTile);
    if (existing) return false;

    this.activeSieges.push({
      armyId: army.id,
      cityTile,
      siegeDays: 0,
      defenseRemaining: cityTile.city.defense,
      breached: false,
    });
    return true;
  }

  update(deltaDays) {
    for (const siege of this.activeSieges) {
      siege.siegeDays += deltaDays;
      // 每10天降低城防
      const reduction = deltaDays * 5;
      siege.defenseRemaining -= reduction;

      if (siege.defenseRemaining <= 0) {
        siege.breached = true;
      }
    }

    // 移除已攻破的围城
    this.activeSieges = this.activeSieges.filter(s => !s.breached);
  }

  getSiege(armyId) {
    return this.activeSieges.find(s => s.armyId === armyId);
  }

  removeSiege(cityTile) {
    this.activeSieges = this.activeSieges.filter(s => s.cityTile !== cityTile);
  }
}
