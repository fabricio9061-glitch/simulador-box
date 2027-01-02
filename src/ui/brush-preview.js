// El contorno sigue las filas de casillas del pincel. En el mapa solo se recorta el dibujo,
// así que la medida sigue indicando qué pincel se eligió al pasar por el borde de la isla.
function disk(ctx, cx, cy, t, n, limit) {
  for (const sign of [1, -1]) {
    for (let i = 1 - n; i < n; i++) {
      const x = cx + sign * t * (Math.floor(Math.sqrt(limit - i * i)) + 0.5);
      ctx.lineTo(x, cy + sign * (i - 0.5) * t);
      ctx.lineTo(x, cy + sign * (i + 0.5) * t);
    }
  }
  ctx.closePath();
}

export function drawBrush(ctx, cam, t, grid, vw, bottom, sx, sy, area, above = false) {   // above: con el dedo, la medida va arriba, donde la mano no la tapa
  const { x, y, w, h, size, diskLimit, radius, text, color } = area;
  const left = cam.x + x * t, top = cam.y + y * t;
  const cx = left + w * t / 2, cy = top + h * t / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(cam.x, cam.y, grid.w * t, grid.h * t); ctx.clip();
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (radius) ctx.arc(cx, cy, radius * t, 0, Math.PI * 2);
  else if (diskLimit != null) disk(ctx, cx, cy, t, size, diskLimit);
  else ctx.rect(left, top, w * t, h * t);
  ctx.fillStyle = color + '30'; ctx.fill();
  ctx.strokeStyle = 'rgba(11,12,18,.8)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  if (area.grid && t >= 12) {
    ctx.beginPath();
    for (let i = 1; i < w; i++) { ctx.moveTo(left + i * t, top); ctx.lineTo(left + i * t, top + h * t); }
    for (let i = 1; i < h; i++) { ctx.moveTo(left, top + i * t); ctx.lineTo(left + w * t, top + i * t); }
    ctx.lineWidth = 1; ctx.strokeStyle = color + '66'; ctx.stroke();
  }
  ctx.restore();
  if (!text) return;

  // Debajo del puntero, dejando libre el centro. Si choca con la barra, pasa arriba.
  ctx.save();
  ctx.font = '600 13px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const width = Math.ceil(ctx.measureText(text).width) + 18, height = 24;
  const dx = Math.round(Math.max(4, Math.min(vw - width - 4, sx - width / 2)));
  const edge = top + h * t - sy;
  const gap = edge > 96 ? 28 : Math.max(19, edge + 7);
  const dy = Math.round(above && Math.min(sy - 20, top - 7) - height > 4 ? Math.min(sy - 20, top - 7) - height : sy + gap + height < bottom ? sy + gap : Math.max(4, Math.min(sy - 20, top - 7) - height));
  ctx.fillStyle = 'rgba(20,22,31,.96)'; ctx.strokeStyle = color; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(dx, dy, width, height, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f4efe2'; ctx.fillText(text, dx + width / 2, dy + height / 2);
  ctx.restore();
}
