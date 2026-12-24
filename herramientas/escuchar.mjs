// Guarda sonidos del juego en archivos .wav para escucharlos sueltos, sin abrir el juego.
//   node herramientas/escuchar.mjs                                  lista lo que hay
//   node herramientas/escuchar.mjs sheep:call human:laugh:12:M      especie:llamado:semilla:sexo (otra semilla, otro individuo)
//   node herramientas/escuchar.mjs foley:chop fondo:sea musica:luna --en carpeta
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { SR } from '../src/audio/dsp.js';
import { SPECIES_WITH_VOICE, callsOf, renderVoice } from '../src/audio/voices.js';
import { FOLEY, LOOPS, renderFoley, renderLoop } from '../src/audio/foley.js';
import { PIECES, score } from '../src/audio/music.js';
import { renderNote } from '../src/audio/instruments.js';

const args = process.argv.slice(2), k = args.indexOf('--en'), dir = k < 0 ? 'sonidos' : args.splice(k, 2)[1];
const names = x => (Array.isArray(x) ? x : Object.keys(x)).join(' ');
if (!args.length) {
  for (const id of SPECIES_WITH_VOICE) console.log(`${id}: ${names(callsOf(id))}`);
  console.log(`\nfoley: ${names(FOLEY)}\nfondo: ${names(LOOPS)}\nmusica: ${names(PIECES)}`);
  process.exit(0);
}
function wav(file, b) {
  const h = Buffer.alloc(44), d = Buffer.alloc(b.length * 2);
  h.write('RIFF'); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
  for (let i = 0; i < b.length; i++) d.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b[i])) * 32767), i * 2);
  writeFileSync(file, Buffer.concat([h, d])); console.log(file, (b.length / SR).toFixed(1) + ' s');
}
// Una pieza entera, en un solo canal y sin eco (en el juego lleva los dos).
function piece(id) {
  const s = score(id), out = new Float32Array(Math.ceil((s.dur + 3) * SR)), done = new Map();
  for (const [at, inst, midi, v, d] of s.notes) {
    const key = inst + midi; if (!done.has(key)) done.set(key, renderNote(inst, midi));
    const n = done.get(key), held = inst === 'flute' || inst === 'strings', len = held ? Math.min(n.length, Math.floor((d + 0.2) * SR)) : n.length, fall = 0.1 * SR, i0 = Math.floor(at * SR);
    for (let i = 0; i < len && i0 + i < out.length; i++) out[i0 + i] += n[i] * v * (held ? Math.min(1, (len - i) / fall) : 1);
  }
  let top = 0; for (const x of out) top = Math.max(top, Math.abs(x));
  return out.map(x => x * 0.8 / top);
}
mkdirSync(dir, { recursive: true });
for (const a of args) {
  const [id, what, seed = 5, sex = 'F'] = a.split(':'), list = { foley: FOLEY, fondo: LOOPS, musica: Object.keys(PIECES) }[id] ?? (SPECIES_WITH_VOICE.includes(id) ? callsOf(id) : []);
  if (!list.includes(what)) { console.error(`No hay "${a}". Sin nada más, el comando muestra la lista.`); process.exitCode = 1; continue; }
  wav(path.join(dir, a.replace(/:/g, '-') + '.wav'), id === 'foley' ? renderFoley(what) : id === 'fondo' ? renderLoop(what) : id === 'musica' ? piece(what) : renderVoice(id, what, { seed: +seed, sex, young: what === 'baby' }, 1));
}
