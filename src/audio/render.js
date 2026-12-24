// Un pedido de sonido -> sus muestras. Es lo que corre en el hilo aparte.
import { renderVoice } from './voices.js';
import { renderFoley, renderLoop } from './foley.js';
import { renderNote } from './instruments.js';
export function render(q) {
  if (q.t === 'voice') return renderVoice(q.id, q.call, q.who, q.v);
  if (q.t === 'foley') return renderFoley(q.id, q.v);
  if (q.t === 'loop') return renderLoop(q.id);
  return renderNote(q.id, q.midi);
}
