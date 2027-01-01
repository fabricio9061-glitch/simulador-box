// Las fichas «Pueblos» y «Oficios» (botones de Civilizaciones). Los datos los junta world/census.js; acá solo se arma el HTML, con las piezas de siempre.
// Tres vistas: la lista de todos los pueblos con lo más urgente de cada uno (v855), un pueblo por dentro y quién hace qué en ese pueblo.
import { chev, link, pair, res, sec } from './card.js?v=864';
import { cap, pix, row } from './card-bits.js?v=864';
import { cardIcon } from './icons-card.js?v=864';
import { daysText, idleJobs } from '../world/census.js?v=864';
import { ownWay } from '../world/plea.js?v=864';

export const flag = c => cardIcon('flag', c), folk = n => `${n} ${n === 1 ? 'persona' : 'personas'}`;
// Las banderas para pasar de un pueblo a otro sin volver a la lista. what: 'town' o 'jobs'.
export const flags = (all, me, what) => (all.length > 1 ? `<div class="flags${all.length === 2 ? ' two' : ''}" role="group" aria-label="Elegir un pueblo">${all.map(t => `<button data-${what}="${t.id}" aria-pressed="${t.id === me.id}"><img class="pix" src="${flag(t.color)}" alt=""><span>${t.name}</span></button>`).join('')}</div>` : '');

// En Oficios y Pedidos, el nombre del pueblo vuelve a su ficha.
export const up = t => `<button class="up" data-town="${t.id}">‹ ${t.name}</button> · ${folk(t.n)}`;

// Lo más urgente, en un renglón que se toca para ver todo lo demás (la página «Lo que hace falta»).
const alert = (t, key) => (t.lacks[0] ? `<button class="calert${t.lacks[0][2] >= 0.6 ? ' bad' : ''}" data-tab="${key}" aria-label="Ver todo lo que hace falta en ${t.name}">${pix(t.lacks[0][0])}<span>${cap(t.lacks[0][1])}</span>${t.lacks.length > 1 ? `<b>+${t.lacks.length - 1}</b>` : chev}</button>` : `<p class="calert good">${pix('heart')}<span>No les falta nada</span></p>`);
const doors = t => pair(link(`data-jobs="${t.id}"`, 'jobs', 'Oficios'), link(`data-realm="${t.realm}"`, 'realms', 'Reino'));
const needs = (t, img, face) => ({ img: img ?? flag(t.color), face, title: t.name, sub: `${folk(t.n)} · ${t.lacks.length} ${t.lacks.length === 1 ? 'aviso' : 'avisos'}`, head: 'Lo que hace falta',
  html: `<div class="clines">${t.lacks.length ? t.lacks.map(([icon, text, , who]) => `<div class="cline">${pix(icon)}<span><b>${cap(text)}</b>${who ? `<small>${who}</small>` : ''}</span></div>`).join('') : row('heart', 'No les falta nada')}</div>${doors(t)}` });

export function townsCard(all, { img, crowned }) {
  const n = all.reduce((a, t) => a + t.n, 0);
  return { civ: true, kind: 'list', img, title: 'Pueblos', sub: `${all.length} ${all.length === 1 ? 'pueblo' : 'pueblos'} · ${folk(n)}`,
    top: all.map(t => `<section class="ctown"><button class="crow" data-town="${t.id}"><img class="pix" src="${flag(t.color)}" alt=""><span><b>${t.name}${crowned(t.v) ? `<img class="pix" src="${cardIcon('crown')}" alt="Capital" title="Capital">` : ''}</b><small><i>${pix('pals')}${folk(t.n)}</i><i>${pix('wheat')}${cap(daysText(t.days))}</i></small></span>${chev}</button>${alert(t, `av-${t.id}`)}${doors(t)}</section>`).join(''),
    pages: k => { const t = k.startsWith('av-') && all.find(t => `av-${t.id}` === k); return t ? needs(t) : null; } };
}
// sub: de qué reino es y quién manda; happy: cuánto les gusta cómo se vive (0 a 1); trade, store: secciones que ya sabe armar main.js.
export function townCard(t, all, { img, face, sub, happy, race = [], trade, store }) {
  return { civ: true, kind: 'town', img, face, title: t.name, pen: 'Cambiarle el nombre al pueblo', sub, top: flags(all, t, 'town'), front: alert(t, 'av'), line: t.lacks[0] ? cap(t.lacks[0][1]) : 'No les falta nada',
    tiles: [res('pals', 'Gente', null, '#9fd7ff', t.n, t.kids ? `los que viven acá. ${t.kids} todavía ${t.kids === 1 ? 'es chico' : 'son chicos'}.` : 'los que viven acá.'),
      res('food', 'Comida', t.days / 6, '#c69735', t.days >= 10 ? '+10 d' : t.days < 1 ? '<1 d' : `${Math.floor(t.days)} d`, `los días que aguantan con lo guardado (${t.food} cosas para comer), si nadie trae más.`, 'Comida', t.days < 2),
      res('bed', 'Camas', t.beds / Math.max(1, t.n), '#b48c55', t.beds, t.homeless ? `${folk(t.homeless)} sin casa.` : 'todos tienen dónde dormir.', 'Camas', t.homeless > 0),
      res('calm', 'Ánimo', happy, '#679841', null, 'cuánto les gusta cómo se vive y quién los manda.', happy > 0.6 ? 'Contentos' : happy > 0.4 ? 'Más o menos' : 'Descontentos', happy < 0.4)],
    links: pair(link(`data-jobs="${t.id}"`, 'jobs', 'Oficios'), link(`data-realm="${t.realm}"`, 'realms', 'Reino'), link(`data-asks="${t.id}"`, 'asks', 'Pedidos')),   // estos abren su propia ficha
    secs: [...race, store, trade], pages: k => (k === 'av' ? needs(t, img, face) : null) };
}
const PLEA_ICON = { comida: 'bread', siembra: 'wheat', lena: 'log', casa: 'home', piedra: 'rock' };
const said = S => `<p class="voice ${S.tone}"><b>«${S.say}»</b> <span>${S.text}</span></p>`;
// Los pedidos: qué se les puede pedir y, del último, quién dijo que sí, quién que no y por qué. P: v.plea; S: pleaStatus (world/plea.js).
export function asksCard(t, all, { img, kinds, S, P, past, kin }) {
  if (t.v?.race) return { civ: true, img, full: true, title: 'Pedidos', sub: up(t), top: flags(all, t, 'asks'), act: ownWay(t.v), secs: [] };
  const L = Object.entries(P?.who ?? {}).map(([e, q]) => [+e, q]), group = f => L.filter(([, q]) => f(q)), line = ([e, q], text) => `<div class="does">${kin(e)}<span>${cap(text)}</span></div>`;
  const yes = group(q => q.yes), no = group(q => q.yes === false), wait = group(q => q.out == null && q.yes == null), out = group(q => q.out != null);
  const how = q => (P.over ? `${q.kept ? 'cumplió' : 'no llegó a cumplir'}${q.end ? `: ${q.end}` : ''}` : q.why);
  const part = (k, name, list, text, icon) => (list.length ? sec(`of-${k}`, `${name} <span class="rel">${list.length}</span>`, '', list.map(x => line(x, text(x[1], x[0]))).join(''), icon) : null);
  return { civ: true, img, full: true, title: 'Pedidos', sub: up(t),
    top: `${flags(all, t, 'asks')}<div class="ideas" role="group" aria-label="Qué pedirles">${kinds.map(([k, say]) => `<button data-ask="${k}" data-town2="${t.id}" aria-pressed="${!!P && !P.over && P.what === k}"><img class="pix" src="${cardIcon(PLEA_ICON[k] ?? 'alarm')}" alt="">${say}</button>`).join('')}</div>${S ? said(S) : ''}`,
    act: S ? '' : 'Elegí qué pedirles. Cada uno lo piensa y decide si cumple',
    secs: [part('si', 'Dijeron que sí', yes, how, 'heart'), part('no', 'Dijeron que no', no, q => (q.end ? `${q.why}. ${cap(q.end)}` : q.why), 'self'),
      part('piensan', 'Lo están pensando', wait, q => (q.wait === 'sleep' ? 'duerme: lo piensa cuando se despierte' : q.wait ? 'está en un apuro: lo piensa después' : 'lo está pensando'), 'think'),
      part('nopueden', 'No pueden', out, q => q.out, 'shield'),
      past.length ? sec('antes', 'Pedidos de antes', '', past.map(([day, say, p]) => row('scroll', p.yes ? `${p.yes} dijeron que sí y ${p.kept} cumplieron` : 'nadie quiso', `${day} · ${say}:`)).join(''), 'scroll') : null] };
}
// people: [{ e, face, name, sub, job, icon, now, ill, rank, load }], ya en orden: quien manda primero y los chicos al final; cada uno se queda en su lugar aunque cambie de tarea.
const LAST = { kid: 1 };
export function jobsCard(t, all, { img, jobs, people }) {
  const idle = idleJobs(jobs), P = [...people].sort((a, b) => !!b.rank - !!a.rank || (LAST[a.k] ?? 0) - (LAST[b.k] ?? 0) || a.e - b.e);
  return { civ: true, kind: 'jobs', img, title: 'Oficios', sub: up(t), line: `${t.name} · ${folk(t.n)}`, top: flags(all, t, 'jobs'), act: 'Cambian de oficio según lo que hace falta',
    front: `<div class="cfolk">${P.map(p => `<button class="crow" data-tab="p-${p.e}"><img class="cface" src="${p.face}" alt=""><span><b data-nolang>${p.name}</b><small><i>${pix(p.icon)}${p.job}</i></small></span><em class="${p.ill ? 'bad' : ''}">${p.ill ? `Tiene ${p.ill}` : p.now}</em>${chev}</button>`).join('')}</div>`
      + `<div class="cfeel cjobs"><h4 class="bh">Cuántos hacen cada cosa</h4><p>${jobs.map(j => `<i>${pix(j.icon)}${j.name} <b>${j.who.length}</b></i>`).join('')}</p>${idle.length ? row('info', cap(idle.join(', ')), 'Nadie hace de:') : ''}</div>`,
    pages: k => { const p = k.startsWith('p-') && P.find(p => `p-${p.e}` === k); return p ? personPage(p, t) : null; } };
}
// Uno solo: qué hace y qué lleva, con las puertas a su ficha entera y a su familia.
export const personPage = (p, t) => ({ img: p.face, face: true, title: `<span data-nolang>${p.name}</span>`, sub: `${t.name} · ${p.sub}`, head: '',
  html: `<h3 class="ctask">${pix(p.icon)}${p.job}</h3><p class="cread">${p.now}.</p>${p.ill ? `<p class="cread bad">Tiene ${p.ill}.</p>` : ''}${p.load ? `<p class="cread">${p.load}</p>` : ''}${pair(link(`data-id="${p.e}"`, 'self', 'Ver su ficha'), link(`data-kin="${p.e}"`, 'kin', 'Ver en el árbol'))}` });
