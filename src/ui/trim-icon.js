// Un ícono sin el borde vacío que lo rodea. Los retratos vienen encuadrados a la misma escala: a 20 puntos, el pato o el bagre quedaban como una
// manchita en un rincón. Se recorta una sola vez por dibujo; hasta que termina (un instante) devuelve el original.
const done = new Map();
export function trimIcon(url) {
  if (!url?.startsWith?.('data:image')) return url;
  if (done.has(url)) return done.get(url);
  done.set(url, url);
  const im = new Image();
  im.onload = () => {
    const { width: w, height: h } = im, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, w, h).data; let a = w, b = h, r = -1, s = -1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 20) { if (i < a) a = i; if (i > r) r = i; if (j < b) b = j; if (j > s) s = j; }
    if (r < 0) return;
    const t = document.createElement('canvas'); t.width = r - a + 1; t.height = s - b + 1; t.getContext('2d').drawImage(im, -a, -b); done.set(url, t.toDataURL());
  };
  im.src = url;
  return url;
}
