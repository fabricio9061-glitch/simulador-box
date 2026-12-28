// La pantalla de «Pelea» (Mundo nuevo): los dos bandos, a quién sumar, dónde y cómo pelean. Dibuja y guarda lo elegido; la pelea la arma main.js.
import { SIDES, PLACES, PEOPLE, MOST, canFight } from '../world/arena.js?v=530';
import { TOOLS, ROLES } from './tools.js?v=530';
import { unitName } from './arena-hud.js?v=530';

const KEEP = 'simuladorbox.pelea', HAS = new Set([...PEOPLE.map(p => p.id), ...TOOLS.filter(canFight).map(t => t.spawn ?? t.bug)]);
const STAR = HAS.has('gorilla') ? ['100 hombres contra un gorila', [['man', 100]], [['gorilla', 1]]] : ['100 hombres contra un oso', [['man', 100]], [['bear', 1]]];
// Las de un toque: [texto, bando rojo, bando azul].
const READY = [STAR, ['12 lobos contra un oso', [['wolf', 12]], [['bear', 1]]], ['León contra jaguar', [['lion', 1]], [['jaguar', 1]]], ['Un elefante contra 30 lanceros', [['elephant', 1]], [['spear', 30]]], ['Dos ejércitos', [['sword', 30], ['spear', 40], ['bow', 20]], [['sword', 30], ['spear', 40], ['bow', 20]]]];
const units = () => [{ role: 'people', label: 'Gente', ids: PEOPLE.map(p => p.id) }, ...ROLES.filter(r => r.id !== 'all').map(r => ({ role: r.id, label: r.id === 'tame' ? 'Ganado' : r.label, ids: TOOLS.filter(t => t.role === r.id && canFight(t)).map(t => t.spawn ?? t.bug) }))].filter(g => g.ids.length);
const isFolk = id => PEOPLE.some(p => p.id === id), total = L => L.reduce((s, [, n]) => s + n, 0);
const clean = L => (Array.isArray(L) ? L : []).filter(q => HAS.has(q?.[0]) && q[1] > 0).map(([id, n]) => [id, Math.min(MOST, Math.round(n))]);
export function lastSetup() {
  try { const s = JSON.parse(localStorage.getItem(KEEP)); if (s && s.sides) return { sides: [clean(s.sides[0]), clean(s.sides[1])], place: PLACES.some(p => p[0] === s.place) ? s.place : 'meadow', mode: s.mode === 'own' ? 'own' : 'end' }; } catch {}
  return { sides: [clean(STAR[1]), clean(STAR[2])], place: 'meadow', mode: 'end' };
}
const keep = s => { try { localStorage.setItem(KEEP, JSON.stringify(s)); } catch {} };

// ui: { img(unidad, bando) }. bits: las piezas de menu.js (seg, card).
export function arenaScreen(ui, bits) {
  let S = lastSetup(), to = 0;
  const row = (s, [id, n], i) => `<li><img src="${ui.img(id, s)}" alt=""><b>${unitName(id)}</b><span class="step"><button data-ar="less" data-s="${s}" data-i="${i}" aria-label="Menos">−</button><input inputmode="numeric" maxlength="3" value="${n}" data-n="${s}:${i}" aria-label="Cuántos"><button data-ar="more" data-s="${s}" data-i="${i}" aria-label="Más">+</button></span><button class="mx" data-ar="drop" data-s="${s}" data-i="${i}" aria-label="Sacar" title="Sacar">×</button></li>`;
  const sum = s => total(S.sides[s]) === 1 ? '1 en total' : `${total(S.sides[s])} en total`;
  const side = s => `<section class="aside${to === s ? ' on' : ''}" style="--c:${SIDES[s].color}" data-side="${s}"><header><h3>${SIDES[s].name}</h3><small data-sum="${s}">${sum(s)}</small></header>${S.sides[s].length ? `<ul>${S.sides[s].map((u, i) => row(s, u, i)).join('')}</ul>` : '<p class="mempty">Todavía no hay nadie</p>'}<button class="mb pickme" data-ar="to" data-s="${s}" aria-pressed="${to === s}">${to === s ? 'Sumando acá' : 'Sumar acá'}</button></section>`;
  const ready = () => S.sides.every(L => total(L) > 0);
  const add = id => { const L = S.sides[to], had = L.find(q => q[0] === id), n = isFolk(id) ? 10 : 1; if (had) had[1] = Math.min(MOST, had[1] + n); else L.push([id, n]); };
  return {
    get setup() { return S; }, set setup(v) { S = v; },
    html() {
      return bits.card('Simulador de peleas', `<div class="afight">
        <div class="aready">${READY.map(([l], i) => `<button data-ar="ready" data-i="${i}">${l}</button>`).join('')}<button data-ar="luck">Al azar</button></div>
        <div class="asides">${side(0)}${side(1)}</div>
        <div class="aset"><div class="mfield"><span>Dónde</span>${bits.seg('ar.place', S.place, PLACES)}</div>
        <div class="mfield"><span>Hasta cuándo</span>${bits.seg('ar.mode', S.mode, [['end', 'Hasta el final'], ['own', 'Cada uno decide']])}<small class="anote">${S.mode === 'own' ? 'El que se asusta o queda malherido puede escaparse' : 'Nadie se escapa: pelean hasta que quede un solo bando'}</small></div></div>
        <div class="aroster" style="--c:${SIDES[to].color}"><p>Tocá a quién sumar al bando <b>${SIDES[to].name.toLowerCase()}</b></p>${units().map(g => `<div><h4>${g.label}</h4><div class="aunits">${g.ids.map(id => `<button data-unit="${id}"><img src="${ui.img(id, to)}" alt=""><span>${unitName(id)}</span></button>`).join('')}</div></div>`).join('')}</div></div>`,
      `<button class="mbtn main" data-go="fight"${ready() ? '' : ' disabled'}><b>¡A pelear!</b></button>`, 'new arena');
    },
    // Un toque adentro de la pantalla. Devuelve si hay que volver a dibujarla.
    tap(b) {
      const { ar, s, i, unit } = b.dataset;
      if (unit) add(unit);
      else if (ar === 'to') to = +s;
      else if (ar === 'ready') S.sides = [READY[i][1].map(q => [...q]), READY[i][2].map(q => [...q])];
      else if (ar === 'luck') { const all = units().filter(g => g.role !== 'small').flatMap(g => g.ids), one = () => { const id = all[Math.floor(Math.random() * all.length)]; return [id, isFolk(id) ? 5 + Math.floor(Math.random() * 60) : 1 + Math.floor(Math.random() ** 2 * 20)]; }; const a = one(); let c = one(); while (c[0] === a[0]) c = one(); S.sides = [[a], [c]]; }
      else if (ar === 'drop') S.sides[s].splice(i, 1);
      else if (ar === 'less' || ar === 'more') { const q = S.sides[s][i], n = q[1], k = n >= 20 + (ar === 'less') ? 10 : n >= 10 + (ar === 'less') ? 5 : 1; q[1] = Math.max(1, Math.min(MOST, n + (ar === 'more' ? k : -k))); }
      else return false;
      keep(S); return true;
    },
    set(k, v) { S[k] = v; keep(S); },
    // Escribiendo un número: no se redibuja, para no perder el cursor.
    typed(t, el) { const [s, i] = t.dataset.n.split(':').map(Number), n = Math.min(MOST, parseInt(t.value, 10) || 0); S.sides[s][i][1] = n; if (n && String(n) !== t.value) t.value = n; el.querySelector(`[data-sum="${s}"]`).textContent = sum(s); el.querySelector('[data-go=fight]').disabled = !ready(); keep(S); },
    settle() { S.sides = S.sides.map(clean); keep(S); },
    get ok() { return ready(); },
  };
}
