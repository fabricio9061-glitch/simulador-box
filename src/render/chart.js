// Mini gráfico de población (vacas, lobos y aldeanos) en la esquina del mapa.
const COLORS = { cow: '#f4f1ea', wolf: '#9fb4d8', human: '#f2a65a' };

export function drawChart(canvas, history) {
  const dpr = window.devicePixelRatio || 1, W = 280, H = 80;
  if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = '#2a3658'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, H - 0.5); ctx.lineTo(W, H - 0.5); ctx.stroke();
  if (history.length < 2) return;
  const max = Math.max(4, ...history.map(h => Math.max(h.cow, h.wolf, h.human ?? 0)));
  for (const key of ['cow', 'wolf', 'human']) {
    if (history.at(-1)[key] == null) continue;
    ctx.strokeStyle = COLORS[key]; ctx.lineWidth = 1.5; ctx.beginPath();
    history.forEach((h, i) => {
      const x = i / (history.length - 1) * (W - 24), y = H - 4 - h[key] / max * (H - 10);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
    const lastV = history.at(-1)[key];
    ctx.fillStyle = COLORS[key]; ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(String(lastV), W - 20, H - 4 - lastV / max * (H - 10) + 4);
  }
}
