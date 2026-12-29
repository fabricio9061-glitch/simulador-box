// Las fichas «Pueblos» y «Oficios» (botones de Civilizaciones). Los datos los junta world/census.js; acá solo se arma el HTML, con las piezas de siempre.
// Tres vistas: la lista de todos los pueblos, un pueblo por dentro y quién hace qué en ese pueblo.
import { res, sec } from './card.js?v=591';
import { cap, row } from './card-bits.js?v=591';
import { cardIcon } from './icons-card.js?v=591';
import { daysText, idleJobs } from '../world/census.js?v=591';

const flag = c => cardIcon('flag', c), folk = n => `${n} ${n === 1 ? 'persona' : 'personas'}`;
// Las banderas para pasar de un pueblo a otro sin volver a la lista. what: 'town' o 'jobs'.
const flags = (all, me, what) => (all.length > 1 ? `<div class="flags" role="group" aria-label="Elegir un pueblo">${all.map(t => `<button data-${what}="${t.id}" aria-pressed="${t.id === me.id}"><img class="pix" src="${flag(t.color)}" alt="">${t.name}</button>`).join('')}</div>` : '');

export function townsCard(all, { img, crowned }) {
  const n = all.reduce((a, t) => a + t.n, 0);
  return { img, title: 'Pueblos', sub: `${all.length} ${all.length === 1 ? 'pueblo' : 'pueblos'} · ${folk(n)}`,
    top: `<div class="towns">${all.map(t => `<button data-town="${t.id}"><img class="pix" src="${flag(t.color)}" alt=""><span><b>${t.name}</b>${crowned(t.v) ? `<img class="pix" src="${cardIcon('crown')}" alt="Capital" title="Capital">` : ''}<small>${folk(t.n)}</small><small>${cap(daysText(t.days))}</small>${t.lacks[0] ? `<small class="${t.lacks[0][2] >= 0.6 ? 'bad' : 'warn'}">${cap(t.lacks[0][1])}${t.lacks.length > 1 ? ` (+${t.lacks.length - 1})` : ''}</small>` : '<small class="good">No les falta nada</small>'}</span></button>`).join('')}</div>` };
}
// sub: de qué reino es y quién manda; happy: cuánto les gusta cómo se vive (0 a 1); trade, store: secciones que ya sabe armar main.js.
export function townCard(t, all, { img, face, sub, happy, trade, store, jobs }) {
  return { img, face, title: t.name, sub, top: flags(all, t, 'town'), act: t.lacks[0] ? cap(t.lacks[0][1]) : 'No les falta nada',
    tiles: [res('pals', 'Gente', null, '#9fd7ff', t.n, t.kids ? `los que viven acá. ${t.kids} todavía ${t.kids === 1 ? 'es chico' : 'son chicos'}.` : 'los que viven acá.'),
      res('food', 'Comida', t.days / 6, '#f2c94c', t.days >= 10 ? '+10 d' : t.days < 1 ? '<1 d' : `${Math.floor(t.days)} d`, `los días que aguantan con lo guardado (${t.food} cosas para comer), si nadie trae más.`, 'Comida', t.days < 2),
      res('bed', 'Camas', t.beds / Math.max(1, t.n), '#e7b35a', t.beds, t.homeless ? `${folk(t.homeless)} sin casa.` : 'todos tienen dónde dormir.', 'Camas', t.homeless > 0),
      res('calm', 'Ánimo', happy, '#8fd45f', null, 'cuánto les gusta cómo se vive y quién los manda.', happy > 0.6 ? 'Contentos' : happy > 0.4 ? 'Más o menos' : 'Descontentos', happy < 0.4)],
    secs: [
      sec('lesfalta', 'Qué les falta', t.lacks.length ? cap(t.lacks[0][1]) : 'Nada por ahora', t.lacks.length ? t.lacks.map(([icon, text]) => row(icon, cap(text))).join('') : row('calm', 'Tienen comida, techo y materiales'), 'chest'),
      sec('trabajan', 'Oficios', jobs.map(j => `${j.name}: ${j.who.length}`).join(' · '), jobs.map(j => row(j.icon, String(j.who.length), `${j.name}:`)).join('') + `<div><button class="dip" data-jobs="${t.id}">Ver quién hace qué</button></div>`, 'axe'),
      store, trade,
    ] };
}
// kin(e): el botón con la cara y el nombre; doing(e): qué está haciendo ahora.
export function jobsCard(t, all, { img, jobs, kin, doing, name }) {
  const idle = idleJobs(jobs);
  return { img, full: true, title: 'Oficios', sub: `${t.name} · ${folk(t.n)}`, top: flags(all, t, 'jobs'), act: 'Nadie tiene un oficio fijo: cada uno cambia según lo que hace falta',
    secs: [...jobs.map(j => sec(`of-${j.k}`, `${j.name} <span class="rel">${j.who.length}</span>`, j.who.map(name).join(', '), j.who.map(e => `<div class="does">${kin(e)}<span>${doing(e)}</span></div>`).join(''), j.icon)),
      idle.length ? sec('of-nadie', 'Nadie hace de', idle.join(', '), row('info', cap(idle.join(', '))), 'info') : null] };
}
