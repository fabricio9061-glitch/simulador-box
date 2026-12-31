// Las fichas «Pueblos» y «Oficios» (botones de Civilizaciones). Los datos los junta world/census.js; acá solo se arma el HTML, con las piezas de siempre.
// Tres vistas: la lista de todos los pueblos, un pueblo por dentro y quién hace qué en ese pueblo.
import { res, sec } from './card.js?v=823';
import { cap, row } from './card-bits.js?v=823';
import { cardIcon } from './icons-card.js?v=823';
import { daysText, idleJobs } from '../world/census.js?v=823';
import { ownWay } from '../world/plea.js?v=823';

const flag = c => cardIcon('flag', c), folk = n => `${n} ${n === 1 ? 'persona' : 'personas'}`;
// Las banderas para pasar de un pueblo a otro sin volver a la lista. what: 'town' o 'jobs'.
const flags = (all, me, what) => (all.length > 1 ? `<div class="flags" role="group" aria-label="Elegir un pueblo">${all.map(t => `<button data-${what}="${t.id}" aria-pressed="${t.id === me.id}"><img class="pix" src="${flag(t.color)}" alt="">${t.name}</button>`).join('')}</div>` : '');

export function townsCard(all, { img, crowned }) {
  const n = all.reduce((a, t) => a + t.n, 0);
  return { img, title: 'Pueblos', sub: `${all.length} ${all.length === 1 ? 'pueblo' : 'pueblos'} · ${folk(n)}`,
    top: `<div class="towns">${all.map(t => `<button data-town="${t.id}"><img class="pix" src="${flag(t.color)}" alt=""><span><b>${t.name}</b>${crowned(t.v) ? `<img class="pix" src="${cardIcon('crown')}" alt="Capital" title="Capital">` : ''}<small>${folk(t.n)}</small><small>${cap(daysText(t.days))}</small>${t.lacks[0] ? `<small class="${t.lacks[0][2] >= 0.6 ? 'bad' : 'warn'}">${cap(t.lacks[0][1])}${t.lacks.length > 1 ? ` (+${t.lacks.length - 1})` : ''}</small>` : '<small class="good">No les falta nada</small>'}</span></button>`).join('')}</div>` };
}
// sub: de qué reino es y quién manda; happy: cuánto les gusta cómo se vive (0 a 1); trade, store: secciones que ya sabe armar main.js.
export function townCard(t, all, { img, face, sub, happy, race = [], trade, store, jobs, plea }) {
  return { img, face, title: t.name, pen: 'Cambiarle el nombre al pueblo', sub, top: flags(all, t, 'town'), act: t.lacks[0] ? cap(t.lacks[0][1]) : 'No les falta nada',
    tiles: [res('pals', 'Gente', null, '#9fd7ff', t.n, t.kids ? `los que viven acá. ${t.kids} todavía ${t.kids === 1 ? 'es chico' : 'son chicos'}.` : 'los que viven acá.'),
      res('food', 'Comida', t.days / 6, '#f2c94c', t.days >= 10 ? '+10 d' : t.days < 1 ? '<1 d' : `${Math.floor(t.days)} d`, `los días que aguantan con lo guardado (${t.food} cosas para comer), si nadie trae más.`, 'Comida', t.days < 2),
      res('bed', 'Camas', t.beds / Math.max(1, t.n), '#e7b35a', t.beds, t.homeless ? `${folk(t.homeless)} sin casa.` : 'todos tienen dónde dormir.', 'Camas', t.homeless > 0),
      res('calm', 'Ánimo', happy, '#8fd45f', null, 'cuánto les gusta cómo se vive y quién los manda.', happy > 0.6 ? 'Contentos' : happy > 0.4 ? 'Más o menos' : 'Descontentos', happy < 0.4)],
    secs: [
      ...race,
      sec('lesfalta', 'Qué les falta', t.lacks.length ? cap(t.lacks[0][1]) : 'Nada por ahora', t.lacks.length ? t.lacks.map(([icon, text]) => row(icon, cap(text))).join('') : row('calm', 'Tienen comida, techo y materiales'), 'chest'),
      sec('trabajan', 'Oficios', jobs.map(j => `${j.name}: ${j.who.length}`).join(' · '), jobs.map(j => row(j.icon, String(j.who.length), `${j.name}:`)).join('') + `<div><button class="dip" data-jobs="${t.id}">Ver quién hace qué</button></div>`, 'axe'),
      sec('pedidos', 'Pedidos', plea ? `${plea.say}: ${plea.text}` : 'Podés pedirles algo, y cada uno decide', `${plea ? said(plea) : row('info', 'Podés pedirles algo, y cada uno decide')}<div><button class="dip" data-asks="${t.id}">${plea ? 'Ver quién dijo que sí' : 'Pedirles algo'}</button></div>`, 'alarm'),
      store, trade,
    ] };
}
const said = S => `<p class="voice ${S.tone}"><b>«${S.say}»</b> <span>${S.text}</span></p>`;
// Los pedidos: qué se les puede pedir y, del último, quién dijo que sí, quién que no y por qué. P: v.plea; S: pleaStatus (world/plea.js).
export function asksCard(t, all, { img, kinds, S, P, past, kin }) {
  if (t.v?.race) return { img, full: true, title: 'Pedidos', sub: `${t.name} · ${folk(t.n)}`, top: flags(all, t, 'asks'), act: ownWay(t.v), secs: [] };
  const L = Object.entries(P?.who ?? {}).map(([e, q]) => [+e, q]), group = f => L.filter(([, q]) => f(q)), line = ([e, q], text) => `<div class="does">${kin(e)}<span>${cap(text)}</span></div>`;
  const yes = group(q => q.yes), no = group(q => q.yes === false), wait = group(q => q.out == null && q.yes == null), out = group(q => q.out != null);
  const how = q => (P.over ? `${q.kept ? 'cumplió' : 'no llegó a cumplir'}${q.end ? `: ${q.end}` : ''}` : q.why);
  const part = (k, name, list, text, icon) => (list.length ? sec(`of-${k}`, `${name} <span class="rel">${list.length}</span>`, '', list.map(x => line(x, text(x[1], x[0]))).join(''), icon) : null);
  return { img, full: true, title: 'Pedidos', sub: `${t.name} · ${folk(t.n)}`,
    top: `${flags(all, t, 'asks')}<div class="ideas" role="group" aria-label="Qué pedirles">${kinds.map(([k, say]) => `<button data-ask="${k}" data-town2="${t.id}" aria-pressed="${!!P && !P.over && P.what === k}">${say}</button>`).join('')}</div>${S ? said(S) : ''}`,
    act: S ? '' : 'Elegí qué pedirles. Cada uno lo piensa y decide si cumple',
    secs: [part('si', 'Dijeron que sí', yes, how, 'heart'), part('no', 'Dijeron que no', no, q => (q.end ? `${q.why}. ${cap(q.end)}` : q.why), 'self'),
      part('piensan', 'Lo están pensando', wait, q => (q.wait === 'sleep' ? 'duerme: lo piensa cuando se despierte' : q.wait ? 'está en un apuro: lo piensa después' : 'lo está pensando'), 'think'),
      part('nopueden', 'No pueden', out, q => q.out, 'shield'),
      past.length ? sec('antes', 'Pedidos de antes', '', past.map(([day, say, p]) => row('scroll', p.yes ? `${p.yes} dijeron que sí y ${p.kept} cumplieron` : 'nadie quiso', `${day} · ${say}:`)).join(''), 'scroll') : null] };
}
// kin(e): el botón con la cara y el nombre; doing(e): qué está haciendo ahora.
export function jobsCard(t, all, { img, jobs, kin, doing, name }) {
  const idle = idleJobs(jobs);
  return { img, full: true, title: 'Oficios', sub: `${t.name} · ${folk(t.n)}`, top: flags(all, t, 'jobs'), act: 'Nadie tiene un oficio fijo: cada uno cambia según lo que hace falta',
    secs: [...jobs.map(j => sec(`of-${j.k}`, `${j.name} <span class="rel">${j.who.length}</span>`, j.who.map(name).join(', '), j.who.map(e => `<div class="does">${kin(e)}<span>${doing(e)}</span></div>`).join(''), j.icon)),
      idle.length ? sec('of-nadie', 'Nadie hace de', idle.join(', '), row('info', cap(idle.join(', '))), 'info') : null] };
}
