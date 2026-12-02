// Valores base por especie. Tiempos en días de juego; velocidades en casillas por tick.
export const SPECIES = {
  cow: {
    name: 'Vaca', names: { M: 'Toro', F: 'Vaca', youngM: 'Ternero', youngF: 'Ternera' }, diet: 'grass', walk: 0.045, run: 0.085, tameable: true, product: 'milk',
    thirstDays: 2.5, hungerDays: 2, energyDays: 0.45, napAt: 0.3, alert: 0.45, shelter: 'tree', herd: true, maxHp: 100, maxAgeDays: 120, adultDays: 20,
    nocturnal: false, sight: 7, meat: 60,
    gestationDays: 7, restAfterBirth: 0.5, litter: [1, 1], twinChance: 0.15, crowdRadius: 12, crowdCap: 14, maxPop: 8,
    colors: ['#f4f1ea', '#c98b5a', '#8a5634'], spot: '#2e2620',
  },
  wolf: {
    name: 'Lobo', names: { M: 'Lobo', F: 'Loba', youngM: 'Lobezno', youngF: 'Lobezna' }, diet: 'meat', walk: 0.05, run: 0.12,
    thirstDays: 3, hungerDays: 5, energyDays: 0.7, napAt: 0.3, alert: 0.85, shelter: 'forest', deep: true, maxHp: 80, maxAgeDays: 100, adultDays: 25,
    nocturnal: true, sight: 14, meat: 35, attack: 16,
    gestationDays: 12, restAfterBirth: 2, litter: [1, 2], twinChance: 0, crowdRadius: 20, crowdCap: 4, maxPop: 6,
    prey: ['cow', 'rabbit', 'sheep'],
    preyNeeded: 6, // solo crían si hay al menos 6 presas en 25 casillas
    colors: ['#8d9299', '#6b7078', '#b8b2a6'], spot: '#2b2b2e',
  },
  sheep: {
    name: 'Oveja', names: { M: 'Carnero', F: 'Oveja', youngM: 'Cordero', youngF: 'Cordera' }, diet: 'grass', walk: 0.04, run: 0.09, scale: 0.85,
    thirstDays: 2.5, hungerDays: 2, energyDays: 0.45, napAt: 0.3, alert: 0.45, shelter: 'tree', herd: true, maxHp: 60, maxAgeDays: 100, adultDays: 15, tameable: true, product: 'wool',
    nocturnal: false, sight: 7, meat: 40,
    gestationDays: 7, restAfterBirth: 0.5, litter: [1, 2], twinChance: 0, crowdRadius: 12, crowdCap: 12, maxPop: 6,
    colors: ['#eeeae0', '#e2dccd', '#d8d2c4', '#4a4440'], spot: '#2e2a28',
  },
  chicken: {
    name: 'Gallina', names: { M: 'Gallo', F: 'Gallina', youngM: 'Pollito', youngF: 'Pollita' }, diet: 'grass', walk: 0.03, run: 0.08, scale: 0.5,
    thirstDays: 2, hungerDays: 2, energyDays: 0.35, napAt: 0.3, alert: 0.5, shelter: 'bush', herd: true, maxHp: 12, maxAgeDays: 60, adultDays: 8, tameable: true, product: 'egg', eggs: true,
    nocturnal: false, sight: 6, meat: 4,
    gestationDays: 1, restAfterBirth: 1, litter: [1, 3], twinChance: 0, crowdRadius: 8, crowdCap: 10, maxPop: 6, hatchDays: 3,
    colors: ['#f4f1ea', '#c8783a', '#8a5634'], spot: '#d23a3a',
  },
  rabbit: {
    name: 'Conejo', names: { M: 'Conejo', F: 'Coneja', youngM: 'Gazapo', youngF: 'Gazapa' }, diet: 'grass', walk: 0.04, run: 0.13, scale: 0.7,
    thirstDays: 3, hungerDays: 2, energyDays: 0.35, napAt: 0.3, alert: 0.55, shelter: 'bush', maxHp: 20, maxAgeDays: 50, adultDays: 7,
    nocturnal: false, sight: 7, meat: 8,
    gestationDays: 4, restAfterBirth: 1, litter: [1, 3], twinChance: 0, crowdRadius: 10, crowdCap: 8, maxPop: 8,
    colors: ['#b59a7a', '#9a8a78', '#e8e2d6'], spot: '#6e5a48',
  },
  fox: {
    name: 'Zorro', names: { M: 'Zorro', F: 'Zorra', youngM: 'Zorrito', youngF: 'Zorrita' }, diet: 'meat', walk: 0.05, run: 0.125, scale: 0.75,
    thirstDays: 3, hungerDays: 3, energyDays: 0.6, napAt: 0.3, alert: 0.85, shelter: 'bush', deep: true, maxHp: 40, maxAgeDays: 80, adultDays: 15,
    nocturnal: true, sight: 12, meat: 12, attack: 10, prey: ['rabbit', 'chicken'],
    gestationDays: 8, restAfterBirth: 2, litter: [1, 2], twinChance: 0, crowdRadius: 18, crowdCap: 3, maxPop: 6,
    preyNeeded: 5,
    colors: ['#d9772b', '#c0622a', '#e08a3c'], spot: '#f4f1ea',
  },
  bear: {
    name: 'Oso', names: { M: 'Oso', F: 'Osa', youngM: 'Osezno', youngF: 'Osezna' }, diet: 'meat', walk: 0.04, run: 0.1, scale: 1.2,
    thirstDays: 3.5, hungerDays: 6, energyDays: 0.9, napAt: 0.3, alert: 0.7, shelter: 'forest', deep: true, maxHp: 220, maxAgeDays: 200, adultDays: 40,
    nocturnal: false, sight: 10, meat: 90, attack: 30, prey: ['cow', 'rabbit', 'sheep'], hungryPrey: ['human'], hibernates: true, berries: true,
    gestationDays: 25, restAfterBirth: 3, litter: [1, 2], twinChance: 0, crowdRadius: 30, crowdCap: 2, maxPop: 6,
    preyNeeded: 8,
    colors: ['#6b4a2e', '#5a3c24', '#7d5a3a'], spot: '#3a2616',
  },
  human: {
    name: 'Aldeano', names: { M: 'Hombre', F: 'Mujer', youngM: 'Niño', youngF: 'Niña' }, diet: 'village', opensGates: true, walk: 0.05, run: 0.09,
    hungerDays: 3.5, energyDays: 1.3, maxHp: 100, maxAgeDays: 300, adultDays: 20,
    nocturnal: false, sight: 8, meat: 0, fears: ['wolf', 'bear'], carry: 8,
    gestationDays: 6, restAfterBirth: 0.5, litter: [1, 1], twinChance: 0.15, crowdRadius: 30, crowdCap: 400,
    colors: ['#c0504d', '#4f81bd', '#9bbb59', '#8064a2', '#e0a030'],          // camisa
    hair: ['#2b1d14', '#5a3a22', '#a0703a', '#d8b060', '#1a1a1a'],
    skin: ['#f1c8a5', '#d9a47a', '#a8703f', '#6e4526'],
  },
};
