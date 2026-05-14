export class Faction {
  constructor(id, name, color) {
    this.id = id;
    this.name = name;
    this.color = color;
    this.leaderId = null;
    this.capital = null;
    this.tiles = [];
    this.resources = { gold: 1000, food: 500 };
    this.population = 10000;
    this.stability = 75;
    this.techLevel = 10;
    this.characters = [];
    this.armies = [];
    this.diplomacy = {};
  }
}
