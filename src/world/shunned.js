// Los lugares que el pueblo descartó hace poco (give-up.js): ahí no vuelven a planear lo mismo hasta que se les pase.
// village.shunned: { x, y, until }. Va aparte, sin importar nada, porque lo miran todos los que eligen lugar.
export const shunned = (village, x, y, r, tick) => !!village?.shunned?.some(s => s.until > tick && Math.hypot(s.x - x, s.y - y) < r);
