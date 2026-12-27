import { B } from './biomes.js';
import { hash } from '../core/rng.js';
import { initFarms } from './farm.js';
import { initBuild, blocks } from './build.js';
import { plantTrees } from './trees.js';
import { initRoads, ROAD_MUL } from './roads.js';
import { who } from './height.js';
import { wasteGrass } from './waste-grass.js';
import { isleTile } from './ice-isle.js';
import { initVolcano, basaltGrass } from './volcano.js';

// Costo de paso por bioma (Infinity = bloqueado). Lo leen A* y el movimiento.
const COST = [];
COST[B.deep] = Infinity; COST[B.ocean] = Infinity; COST[B.shallow] = Infinity;
COST[B.beach] = 1; COST[B.savanna] = 1.2; COST[B.meadow] = 1; COST[B.forest] = 1.8;
COST[B.hills] = 1.5; COST[B.mountain] = 3.5; COST[B.snow] = Infinity; COST[B.cherry] = 1.4;
COST[B.desert] = 1.35;                                  // la arena suelta cansa
COST[B.waste] = 1.3; COST[B.frost] = 1.7; COST[B.jungle] = 2.1;                // en la nieve se hunden las patas; entre raíces, lianas y helechos se avanza despacio

// Pasto máximo que puede tener una casilla según su bioma.
const GRASS_MAX = new Array(COST.length).fill(0);
GRASS_MAX[B.beach] = 0.1; GRASS_MAX[B.savanna] = 0.8; GRASS_MAX[B.meadow] = 1;
GRASS_MAX[B.forest] = 0.45; GRASS_MAX[B.hills] = 0.5; GRASS_MAX[B.cherry] = 0.7;
GRASS_MAX[B.desert] = 0.12; GRASS_MAX[B.waste] = 0.12; GRASS_MAX[B.frost] = 0.3; GRASS_MAX[B.jungle] = 0.35;   // al piso de la selva casi no llega luz

export const BERRY_MAX = 5;

export class Grid {
  constructor(map) {
    this.map = map; this.w = map.W; this.h = map.H;
    this.grass = new Float32Array(this.w * this.h);
    for (let i = 0; i < this.grass.length; i++) this.grass[i] = isleTile(map, i) ? 0 : GRASS_MAX[map.bio[i]];
    // Arbustos de bayas: pocos en praderas y en la sabana (ahí los comen elefantes, suricatas y monos), más en bosques. berries = bayas maduras (máx. BERRY_MAX).
    this.berries = new Float32Array(this.w * this.h);
    this.bushList = [];
    for (let i = 0; i < this.grass.length; i++) {
      const b = map.bio[i], r = hash(i % this.w, (i / this.w) | 0, map.seed + 4242);
      if ((b === B.forest && r < 0.07) || (b === B.jungle && r < 0.035) || (b === B.savanna && r < 0.014) || (b === B.frost && r < 0.02 && !isleTile(map, i)) || ((b === B.meadow || b === B.cherry) && r < 0.025)) { this.bushList.push(i); this.berries[i] = BERRY_MAX; }
    }
    this.bush = new Uint8Array(this.w * this.h);
    for (const i of this.bushList) this.bush[i] = 1;
    this.blocked = new Uint8Array(this.w * this.h);   // casillas con construcciones (no se cultivan)
    initFarms(this);
    initBuild(this);
    plantTrees(this);
    initRoads(this);
    initVolcano(this);
  }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  // gates: si puede abrir puertas (los aldeanos sí, los animales no).
  cost(x, y, gates = true) {
    if (!this.inside(x, y)) return Infinity;
    const i = y * this.w + x;
    if (blocks(this, i, gates)) return Infinity;
    if (this.lava && this.lava[i] > 0.02) return Infinity;            // lava fundida: nadie la cruza
    if (this.cone?.[i] === 1 || this.map.peak?.[i]) return Infinity;                        // el cono del volcán: se lo rodea
    if (this.height?.cliff[i] && !who.climb) return Infinity;          // paredón, o una repisa sin cuesta (height.js)
    const c = COST[this.map.bio[i]];
    if (c === Infinity && this.lakeWet && this.lakeId[i] >= 0 && !this.lakeWet[i]) return 2;   // lecho de lago seco: barro
    return c * (this.street?.[i] === 2 ? Math.min(0.6, ROAD_MUL[this.road[i]]) : ROAD_MUL[this.road[i]]);   // por un camino se va más rápido
  }
  passable(x, y, gates = true) { return this.cost(x, y, gates) !== Infinity; }
  terrainPassable(x, y) {
    if (!this.inside(x, y)) return false;
    const i = y * this.w + x;
    if ((this.lava && this.lava[i] > 0.02) || this.cone?.[i] === 1 || this.map.peak?.[i]) return false;
    return COST[this.map.bio[i]] !== Infinity || (!!this.lakeWet && this.lakeId[i] >= 0 && !this.lakeWet[i]);
  }
  grassMax(i) { return isleTile(this.map, i) || this.rocky?.[i] || this.craterAt?.[i] ? 0 : this.basalt?.[i] ? GRASS_MAX[this.map.bio[i]] * basaltGrass(this, i) : this.map.bio[i] === B.waste ? wasteGrass(this.map, i) : GRASS_MAX[this.map.bio[i]]; }
  // Casilla transitable al azar cuyo bioma esté en la lista (o cualquiera si no hay lista).
  randomTile(rng, biomes = null, tries = 4000) {
    for (let k = 0; k < tries; k++) {
      const x = Math.floor(rng() * this.w), y = Math.floor(rng() * this.h);
      if (!this.passable(x, y) || isleTile(this.map, y * this.w + x)) continue;   // en la isla de hielo no nace nadie de tierra: no hay qué comer
      if (biomes && !biomes.includes(this.map.bio[y * this.w + x])) continue;
      return [x, y];
    }
    return null;
  }
  // Casilla transitable cerca de (x, y) en un radio, al azar (puede quedar al otro lado del agua).
  nearbyTile(rng, x, y, radius, tries = 30) {
    for (let k = 0; k < tries; k++) {
      const nx = Math.round(x + (rng() * 2 - 1) * radius), ny = Math.round(y + (rng() * 2 - 1) * radius);
      if (this.passable(nx, ny)) return [nx, ny];
    }
    return null;
  }
}
