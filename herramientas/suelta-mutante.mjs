// Para las pruebas: muta a uno de la especie que va y devuelve quién es (X). Se le pasa a pag.evaluate: await pag.evaluate(mutante, 'sobek')
export const mutante = async quien => {
  const S = __sb, g = S.grid, W = window.W = S.world, grown = (id, ticks = 0) => [...W.query('Species', 'Health', 'Age', 'Brain')].find(e => W.get(e, 'Species').id === id && W.get(e, 'Age').ticks > ticks && !W.has(e, 'Pregnancy') && !W.has(e, 'Carcass'));
  const RAZA = { socavon: 'dwarf', encono: 'orc', raigon: 'elf', amasijo: 'alien' };                                        // los que antes eran gente de otra raza
  const small = k => g.critters.find(c => c.k === k && !c.gone && !c.young && c.preg == null && c.mi && !c.zv); let o;
  if (quien === 'coloso') o = grown('gorilla', 45 * 3600); else if (quien === 'lobizon') o = [...W.query('Species', 'Health', 'Age', 'Brain')].filter(e => W.get(e, 'Species').id === 'wolf' && !W.has(e, 'Pregnancy') && !W.has(e, 'Carcass')).sort((a, b) => Math.abs(W.get(a, 'Age').ticks / W.get(a, 'Age').max - 0.4) - Math.abs(W.get(b, 'Age').ticks / W.get(b, 'Age').max - 0.4))[0];
  else if (quien === 'engendro') { for (let i = 0; i < 3; i++) S.summon(60 + i, 60); S.simulate(5); o = [...W.query('Person', 'Age')].find(e => W.get(e, 'Age').ticks > 21 * 3600 && !W.has(e, 'Pregnancy') && W.get(e, 'Person').race == null); }
  else if (quien in RAZA) { for (let i = 0; i < 3; i++) S.summon(60 + i, 60, RAZA[quien]); S.simulate(5); o = [...W.query('Person', 'Age')].find(e => W.get(e, 'Person').race === RAZA[quien] && !W.has(e, 'Pregnancy')); }
  else if (quien === 'aracne') { let at = null; for (let y = 12; y < g.h - 12 && !at; y++) for (let x = 12; x < g.w - 12; x++) if (g.passable(x, y, false)) { at = [x + 0.5, y + 0.5]; break; } const A = await import('/src/world/spiders.js?v=' + document.querySelector('script[src*="main.js"]').src.match(/v=(\d+)/)[1]); o = A.makeSpider(g, at[0], at[1], S.clock.tick, Math.random, { g: 1, sex: 'F', young: false, vf: 0.8 }); (g.bugs ??= []).push(o); S.simulate(3); }
  else o = small({ atomo: 'lizard', sobek: 'caiman', camazotz: 'bat' }[quien]);
  if (o == null) return `no hay de quién sacar ${quien}`; window.X = typeof o === 'object' ? o.e : o; const r = S.mutate(o); if (r !== 'ok') return `no mutó: ${r}`;
  for (let i = 0; i < 175; i++) S.simulate(1);
  const id = W.get(X, 'Species')?.id; return id === quien ? 'ok' : `salió ${id}`;
};
