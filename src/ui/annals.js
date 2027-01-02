// El Historial y el resumen de lo que pasó mientras el mundo iba rápido. Los sucesos los anota world/history.js: acá solo se muestran.
//
// buildAnnals(ui): ui = { annals(), tick(), sample(), species, animals(row), icon(id), go(x, y), speed(), setSpeed(s), onOpen(), onOption(v) }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { HOUR, YEAR_DAYS, dayParts, hourText, yearDay } from '../core/calendar.js?v=952';
import { MAX_SPEED, paceName } from '../core/pace.js?v=952';
import { settings } from '../core/settings.js?v=952';
import { cardIcon } from './icons-card.js?v=952';
import { speciesIn } from './news-icon.js?v=952';

export const FAST = 10;                                                   // desde esta velocidad se escapa lo que pasa: al bajar, se cuenta
export const ON_BIG = [['go', 'Seguir'], ['slow', 'Ir a x1'], ['pause', 'Pausar']];
const CHIPS = [['all', 'Todo', 'scroll'], ['big', 'Grandes', 'star'], ['gente', 'Gente', '', 'human'], ['reinos', 'Reinos', 'crown'], ['animales', 'Animales', '', 'cow'], ['mundo', 'Naturaleza', 'wind']];
const ICON = { reinos: 'crown', mundo: 'wind' };
const PAGE = 60, NOTES = 6;
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const signed = n => (n > 0 ? `<em class="up">+${n}</em>` : n < 0 ? `<em class="dn">−${-n}</em>` : '<em>igual</em>');
// Cuánto pasó: «3 días y 4 horas». Con años, sin las horas.
function spanText(ticks) {
  const d = Math.floor(ticks / TPD), y = Math.floor(d / YEAR_DAYS), h = Math.floor((ticks % TPD) / HOUR);
  const out = y ? [many(y, 'año', 'años'), d % YEAR_DAYS && many(d % YEAR_DAYS, 'día', 'días')] : [d && many(d, 'día', 'días'), h && many(h, 'hora', 'horas')];
  return out.filter(Boolean).join(' y ') || 'menos de una hora';
}

export function buildAnnals(ui) {
  const box = $('annals'), list = $('annalList'), recap = $('recap');
  let chip = 'all', shown = PAGE, drawn = '', at = 0, holding = false, from = null, last = 0;
  const pic = e => (/contó que hay una? dios/.test(e.text) ? cardIcon('want') : e.k === 'animales' ? ui.icon(e.sp ?? speciesIn(e.text) ?? '') || cardIcon('tuft') : e.ic || e.k !== 'gente' ? cardIcon(e.ic ?? ICON[e.k]) : ui.icon('human'));
  const when = (e, year) => year === 'h' ? (e.r ? '' : hourText(e.t)) : `${year ? yearDay(e.t) : `Día ${dayParts(e.t / TPD + 1).day}`}${e.r ? '' : ` · ${hourText(e.t)}`}`;
  const row = (e, i, year) => `<li${e.big ? ' class="big"' : ''}><${e.x != null ? `button data-i="${i}" title="Ver el lugar"` : 'div'}><img src="${pic(e)}" alt=""><span>${when(e, year) ? `<time>${when(e, year)}</time>` : ''}<b>${esc(e.text)}</b>${e.who ? `<small>${esc(e.who)}</small>` : ''}</span></${e.x != null ? 'button' : 'div'}></li>`;
  const fits = e => chip === 'all' || (chip === 'big' ? e.big : e.k === chip);
  const option = () => { $('annalBig').innerHTML = ON_BIG.map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === settings.onBig}">${l}</button>`).join(''); };

  // Del más nuevo al más viejo, por año. El año que corre lleva la cuenta de lo que va.
  function draw(force = false) {
    if (box.hidden) return;
    const now = performance.now(); if (!force && (holding || now - at < 900 || list.scrollTop + box.scrollTop > 60)) return;   // leyendo más abajo, la lista no se le mueve
    at = now;
    const A = ui.annals(), key = `${A.n ?? 0}|${chip}|${shown}|${dayParts(ui.tick() / TPD + 1).year}`;
    if (key === drawn && !force) return;
    drawn = key;
    const all = []; let more = false;
    for (let i = A.list.length - 1; i >= 0; i--) { if (!fits(A.list[i])) continue; if (all.length === shown) { more = true; break; } all.push([A.list[i], i]); }
    let html = '', year = 0, day = 0; const thisYear = dayParts(ui.tick() / TPD + 1).year;
    for (const [e, i] of all) {
      const y = dayParts(e.t / TPD + 1).year;
      const d = dayParts(e.t / TPD + 1).day;                                // un título por día; el primero de cada año lleva la cuenta del año
      if (y !== year || d !== day) {
        const Y = y === year ? null : A.years[y] ?? (y === thisYear ? { b: A.born - (A.sumB ?? 0), d: A.died - (A.sumD ?? 0) } : null);
        const sum = !Y ? '' : Y.b || Y.d || Y.p ? `En el año: ${many(Y.b, 'nacimiento', 'nacimientos')} · ${many(Y.d, 'muerte', 'muertes')}${Y.p != null ? ` · ${many(Y.p, 'persona', 'personas')}` : ''}` : Y.a != null ? many(Y.a, 'animal', 'animales') : '';
        html += `${day ? '</ul>' : ''}<h3>Año ${y} · Día ${d}</h3>${sum ? `<small class="ysum">${sum}</small>` : ''}<ul>`; year = y; day = d;
      }
      html += row(e, i, 'h');
    }
    list.innerHTML = all.length ? `${html}</ul>${more ? '<button class="btn" data-more>Ver más</button>' : A.cut ? '<p class="note">De más atrás quedan solo los sucesos grandes.</p>' : ''}` : '<p class="note">Todavía no pasó nada de esto. Dejá correr el tiempo.</p>';
  }
  const chips = () => { $('annalChips').innerHTML = CHIPS.map(([id, l, c, u]) => `<button data-c="${id}" aria-pressed="${id === chip}"><img src="${u ? ui.icon(u) : cardIcon(c)}" alt="">${l}</button>`).join(''); };
  const visit = e => { if (e?.x != null) ui.go(e.x, e.y); };

  box.addEventListener('pointerdown', () => { holding = true; });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => setTimeout(() => { holding = false; }, 0));   // después del clic: si no, la lista se rehace y el clic cae en otro renglón
  box.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.c) { chip = b.dataset.c; shown = PAGE; list.scrollTop = box.scrollTop = 0; chips(); draw(true); }
    else if (b.dataset.v) ui.onOption(b.dataset.v);
    else if (b.dataset.more != null) { shown += PAGE; draw(true); }
    else if (b.dataset.i) visit(ui.annals().list[+b.dataset.i]);
  });

  // ---- lo que pasó mientras iba rápido ----
  const mark = () => { const A = ui.annals(); return { t: ui.tick(), row: ui.sample(), born: A.born, died: A.died }; };
  // Las especies que más cambiaron: primero las que se perdieron, después por cuánto cambiaron para lo que había.
  function shifts(a, b) {
    return ui.species.map(([k, name]) => ({ k, name, was: Math.round(a[k] ?? 0), now: Math.round(b[k] ?? 0) }))
      .filter(s => s.was !== s.now && (s.now === 0 || s.was === 0 || Math.abs(s.now - s.was) >= 3))
      .sort((x, y) => (y.now === 0) - (x.now === 0) || Math.abs(Math.log((y.now + 2) / (y.was + 2))) - Math.abs(Math.log((x.now + 2) / (x.was + 2)))).slice(0, 4);
  }
  function show(stop) {
    const A = ui.annals(), a = from, now = ui.sample(), long = a && ui.tick() - a.t >= TPD / 2;
    if (!long && !stop) return;
    const mine = long ? A.list.filter(e => e.t >= a.t && !e.r && e !== stop) : [];
    const pick = [...mine].reverse().sort((x, y) => (y.big ?? 0) - (x.big ?? 0)).slice(0, NOTES).sort((x, y) => x.t - y.t), moved = long ? shifts(a.row, now) : [];
    recap.innerHTML = `<div class="sumhead"><h2>${long ? 'Mientras tanto' : 'Suceso grande'}</h2><button class="sclose" data-x aria-label="Cerrar" title="Cerrar (Esc)">×</button></div>`
      + (stop ? `<div class="rstop"><small>${ui.speed() ? 'El mundo bajó a x1' : 'El mundo quedó en pausa'}</small><ul>${row(stop, A.list.indexOf(stop), true)}</ul></div>` : '')
      + (long ? `<p class="note">Pasaron ${spanText(ui.tick() - a.t)}</p><div class="sum-tiles">
        <div><b>${now.human ?? 0}</b><span>personas</span>${signed((now.human ?? 0) - (a.row.human ?? 0))}</div>
        <div class="born"><b>${A.born - a.born}</b><span>nacieron</span></div><div class="died"><b>${A.died - a.died}</b><span>murieron</span></div>
        <div><b>${ui.animals(now)}</b><span>animales</span>${signed(ui.animals(now) - ui.animals(a.row))}</div></div>` : '')
      + (moved.length ? `<div class="rmoved">${moved.map(s => `<span title="${s.name}"><img src="${ui.icon(s.k)}" alt=""><b>${s.name}</b><i>${s.was} → ${s.now}</i></span>`).join('')}</div>` : '')
      + (pick.length ? `<ul class="alist">${pick.map(e => row(e, A.list.indexOf(e), false)).join('')}</ul>` : long && !stop ? '<p class="note">No pasó nada fuera de lo común.</p>' : '')
      + `<div class="rbtns"><button class="btn" data-all>${mine.length > pick.length ? `Ver los otros ${mine.length - pick.length}` : 'Ver el historial'}</button>${last ? `<button class="btn go" data-go>Seguir a ${paceName(last)}</button>` : ''}</div>`;
    recap.hidden = false; recap.scrollTop = 0;
  }
  recap.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.i) { visit(ui.annals().list[+b.dataset.i]); return; }
    recap.hidden = true;
    if (b.dataset.all != null) api.open(); else if (b.dataset.go != null) ui.setSpeed(last);
  });

  const api = {
    get isOpen() { return !box.hidden; }, get recapOpen() { return !recap.hidden; },
    draw, option,
    open() { ui.onOpen(); box.hidden = false; list.scrollTop = box.scrollTop = 0; shown = PAGE; chips(); option(); draw(true); },
    close() { box.hidden = true; },
    closeRecap() { recap.hidden = true; },
    // Un mundo nuevo, u otro que se abrió: nada de lo que se venía contando vale.
    reset() { from = null; last = 0; recap.hidden = true; drawn = ''; if (!box.hidden) box.hidden = true; },
    // Cambió la velocidad. Al entrar en la rápida se anota cómo estaba todo; al salir, se cuenta. x10 y Máx son el mismo viaje.
    speed(was, now, stop = null) {
      if (now >= FAST) { recap.hidden = true; if (was < FAST) from = mark(); return; }
      if (now > 0 && was === 0 && !recap.hidden) recap.hidden = true;     // salió de la pausa: ya lo leyó
      if (stop || was >= FAST) { last = was; show(stop); from = null; }
    },
  };
  return api;
}
