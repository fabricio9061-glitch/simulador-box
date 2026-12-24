// Fabrica los sonidos en un hilo aparte: el juego no se traba mientras se calcula una voz.
import { render } from './render.js';
self.onmessage = e => { let b; try { b = render(e.data.q); } catch { b = new Float32Array(1); } self.postMessage({ n: e.data.n, b }, [b.buffer]); };
