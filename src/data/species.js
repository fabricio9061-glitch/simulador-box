// Valores base por especie. Tiempos en días de juego; velocidades en casillas por tick.
export const SPECIES = {
  cow: {
    name: 'Vaca', names: { M: 'Toro', F: 'Vaca', youngM: 'Ternero', youngF: 'Ternera' }, diet: 'grass', walk: 0.045, run: 0.085,
    hungerDays: 2, energyDays: 1.4, maxHp: 100, maxAgeDays: 120, adultDays: 20,
    nocturnal: false, sight: 7, meat: 60,
    gestationDays: 7, restAfterBirth: 0.5, litter: [1, 1], twinChance: 0.15, crowdRadius: 12, crowdCap: 14,
    colors: ['#f4f1ea', '#c98b5a', '#8a5634'], spot: '#2e2620',
  },
  wolf: {
    name: 'Lobo', names: { M: 'Lobo', F: 'Loba', youngM: 'Lobezno', youngF: 'Lobezna' }, diet: 'meat', walk: 0.05, run: 0.12,
    hungerDays: 5, energyDays: 1.6, maxHp: 80, maxAgeDays: 100, adultDays: 25,
    nocturnal: true, sight: 14, meat: 35, attack: 16, prey: ['cow'],
    gestationDays: 12, restAfterBirth: 2, litter: [1, 2], twinChance: 0, crowdRadius: 20, crowdCap: 4,
    preyNeeded: 6, // solo crían si hay al menos 6 presas en 25 casillas
    colors: ['#8d9299', '#6b7078', '#b8b2a6'], spot: '#2b2b2e',
  },
};
