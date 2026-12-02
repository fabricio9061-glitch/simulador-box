// Valores base por especie. Tiempos en días de juego; velocidades en casillas por tick.
export const SPECIES = {
  cow: {
    name: 'Vaca', diet: 'grass', walk: 0.045, run: 0.085,
    hungerDays: 2, energyDays: 1.4, maxHp: 100, maxAgeDays: 120,
    nocturnal: false, sight: 7, meat: 60,
    colors: ['#f4f1ea', '#c98b5a', '#8a5634'], spot: '#2e2620',
  },
  wolf: {
    name: 'Lobo', diet: 'meat', walk: 0.05, run: 0.12,
    hungerDays: 4, energyDays: 1.6, maxHp: 80, maxAgeDays: 100,
    nocturnal: true, sight: 14, meat: 35, attack: 16, prey: ['cow'],
    colors: ['#8d9299', '#6b7078', '#b8b2a6'], spot: '#2b2b2e',
  },
};
