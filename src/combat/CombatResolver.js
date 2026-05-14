import { RNG } from '../utils/RNG.js';

export class CombatResolver {
  constructor() {
    this.rng = new RNG();
  }

  resolve(attacker, defender, terrain, generalBonus = { att: 1, def: 1 }) {
    const attStr = attacker.getStrength({
      generalBonus: this._getGeneralBonus(attacker.generalId),
      terrainBonus: 1,
    });
    const defStr = defender.getStrength({
      generalBonus: this._getGeneralBonus(defender.generalId),
      terrainBonus: 1 + (terrain?.getDefenseBonus?.() || 0),
    });

    const totalStr = attStr + defStr;
    const attRatio = attStr / Math.max(1, totalStr);
    const defRatio = defStr / Math.max(1, totalStr);

    // 兰彻斯特方程简化版
    const attLoss = 0.3 * defRatio + this.rng.nextFloat(-0.05, 0.05);
    const defLoss = 0.3 * attRatio + this.rng.nextFloat(-0.05, 0.05);

    const attCasualties = attacker.takeCasualties(Math.max(0.01, attLoss));
    const defCasualties = defender.takeCasualties(Math.max(0.01, defLoss));

    let result;
    if (!defender.isAlive()) {
      result = 'attacker_victory';
    } else if (!attacker.isAlive()) {
      result = 'defender_victory';
    } else {
      result = 'stalemate';
    }

    return {
      result,
      attackerCasualties: attCasualties,
      defenderCasualties: defCasualties,
      attackerRemaining: attacker.soldiers,
      defenderRemaining: defender.soldiers,
    };
  }

  _getGeneralBonus(generalId) {
    // 将领加成依赖CharacterManager查找，此处返回默认值
    return generalId ? 1.0 : 0.8;
  }
}
