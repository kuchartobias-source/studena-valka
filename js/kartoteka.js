// Kartotéka: vysune se zásuvka, na kterou hráč klikl. V každé jsou spisy velitelů, proti kterým už hráč hrál, a jeden s ostatními partiemi.
import { TITLE, rounds } from './play.js?v=17';
import { SIDE } from './hud.js?v=17';
import { PEOPLE } from './people.js?v=17';
import { trans, rot, scale, mul, chain } from './mat.js?v=17';
import { smooth, path } from './ink.js?v=17';
import { FIVE, beaten, met, opened, setPart } from './tajemstvi.js?v=17';
import * as store from './store.js?v=17';

const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const cross = `<svg class="skrtnuti" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${path(smooth([[4, 9], [30, 33], [61, 66], [96, 93]]), 'psano')}${path(smooth([[95, 6], [70, 31], [36, 63], [5, 96]]), 'psano')}</svg>`;
const many = (n) => (n ? `${n} ${n === 1 ? 'partie' : n < 5 ? 'partie' : 'partií'}` : 'zatím nic');

export function cabinet(app) {
  const t = app.table, S = app.sound, wrap = el('div', 'suplik', '<h2 class="skryt">Kartotéka</h2><p class="skryt" role="status"></p>'), WHO = [...FIVE.filter(met), null]; let no = t.plan.open ?? 5, cards = [], pulled = null, prize = null, busy = false;
  const name = () => 'zasuvka' + no, mine = (k) => store.archive.list().filter((g) => (k ? g.mode === 'ai' && g.style === k : !(g.mode === 'ai' && FIVE.includes(g.style))));
  const short = (g) => { const [a, b] = g.over.score; if (a === b) return { mir: 'mír', zanik: 'zánik' }[g.over.kind] || 'remíza'; const w = a > b ? 0 : 1; return g.mode === 'hot' ? `vyhrál ${SIDE[w]}` : w === g.side ? 'výhra' : 'prohra'; };
  const slide = (k, out, ms) => { const i = t.things[k]; if (!i) return Promise.resolve(); const a = i.out || 0, b = out ? 2.72 : 0; i.out = b; return t.tween(ms || 1, (q) => { const v = a + (b - a) * q; i.move = v ? trans(0, 0, v) : null; }); };
  const clear = () => { for (const c of cards) { delete t.things[c.key]; delete t.things[c.lid]; c.b.remove(); c.card?.remove(); } delete t.things.nalez; prize?.remove(); prize = pulled = null; cards = []; wrap.classList.remove('cte'); };
  const tags = () => t.labels(Object.fromEntries(WHO.map((k, i) => ['jmeno' + i, [k ? PEOPLE[k].name : 'Ostatní partie', many(mine(k).length)]]))); // jméno je napsané přímo na složce
  const fill = () => {
    clear(); const N = !!t.plan.N; wrap.classList.toggle('uzky', N); const gift = opened(no + 1); wrap.querySelector('p').textContent = `Zásuvka číslo ${no + 1}.`;
    if (gift) { // spisy jsou pryč, na dně leží jistič
      if (!t.flat) t.things.nalez = { mesh: 'jistic', T: trans(0, 0, 0), local: chain(trans(0.3, -1.0, -1.25), rot(-Math.PI / 2, 1, 0, 0), rot(0.8, 0, 0, 1)), rider: name(), glow: 0 };
      prize = el('button', 'nalez', '<span class="skryt">Vzít jistič</span>'); prize.onclick = async () => { prize.disabled = true; if (!t.flat) app.pocket.away.add('lustr'); setPart('lustr', 1); S.play('jistic'); app.say('Máte jistič.'); const n = t.things.nalez; if (n) { n.W = t.where('nalez'); n.rider = null; await t.carry('nalez', t.hold(cam(), t.w / 2, t.h * 0.5, t.h * 0.34, 1, rot(0.5, 0, 1, 0)), 620, 0.4); if (t.things.nalez === n) await app.pocket.take('lustr', 'nalez'); else { app.pocket.away.delete('lustr'); app.pocket.draw(); return; } delete t.things.nalez; t.need(); } prize?.remove(); prize = null; app.pin(); }; wrap.append(prize); return;
    }
    if (!t.flat) tags(); WHO.forEach((k, i) => { const cols = N ? [-0.6, 0.6] : [-0.82, 0, 0.82], G = mine(k), b = el('button', 'spis', `<b>${k ? PEOPLE[k].name : 'Ostatní partie'}</b><span>${many(G.length)}</span>`), c = { k, b, key: 'spis' + i, lid: 'viko' + i, page: 0, local: chain(trans(0, -0.2, -0.5 - i * 0.37), rot(-0.3, 1, 0, 0)), tab: trans(cols[i % cols.length], 1.045, 0.02), w: N ? 1.12 : 0.76, z: N ? 150 : 230 }; b.onclick = () => pull(c); const shine = (v) => () => { const f = t.things?.[c.key]; if (f) { f.glow = pulled ? 0 : v; t.need(); } }; b.onpointerenter = b.onfocus = shine(0.16); b.onpointerleave = b.onblur = shine(0); wrap.append(b);
      if (!t.flat) { t.things[c.key] = { mesh: 'slozka' + i, T: c.local, local: c.local, rider: name(), glow: 0 }; t.things[c.lid] = { mesh: 'viko', T: trans(0, 0, 0), local: trans(0, -0.83, 0.115), rider: c.key, glow: 0 }; } cards.push(c); });
  };
  const sheet = (c) => { // list ve spisu: fotka, čím je velitel nebezpečný a partie s ním
    const p = c.k && PEOPLE[c.k], low = t.h < 520, PER = low ? 3 : 5, k = c.card || el('div', 'list-spisu'), G = mine(c.k); if (c.page * PER >= G.length) c.page = Math.max(0, c.page - 1); const L = G.slice(c.page * PER, c.page * PER + PER), more = G.length > (c.page + 1) * PER;
    k.innerHTML = `${p ? `<span class="foto-s"><span class="snimek">${p.art}${beaten(c.k, 3) ? cross : ''}</span><i class="spona"></i></span>` : ''}<p class="cj">Osobní spis č. ${(c.k ? FIVE.indexOf(c.k) : FIVE.length) + 1}</p><h3>${p ? p.name : 'Ostatní partie'}</h3>${p ? `<p>${p.spis[0]}</p><p class="rada-s"><u>Doporučení:</u> ${p.spis[1]}</p>` : '<p>Partie ve dvou u stolu, hry na dálku a velitelé, kteří už neslouží.</p>'}<h4>Sehrané partie</h4>${L.length ? `<ul>${L.map((g, i) => `<li><button class="hraj" data-i="${i}"${g.r >= 4 ? '' : ' disabled title="Hrálo se podle starých pravidel"'} aria-label="Přehrát partii: ${new Date(g.date).toLocaleDateString('cs-CZ')}, ${TITLE[g.over.kind] || short(g)}">${new Date(g.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })} <b>${short(g)}</b>, ${rounds(g.ply)}</button><button class="smazat" data-i="${i}">skartovat</button></li>`).join('')}</ul>` : '<p class="nic">Zatím žádná.</p>'}<div class="dole">${more ? '<button data-p="1">starší</button>' : ''}${c.page ? '<button data-p="-1">novější</button>' : ''}<button class="vratit">zavřít spis</button></div>`;
    k.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('vratit')) return back(); if (b.dataset.p) { S.play('papir'); c.page += +b.dataset.p; return sheet(c); } const g = L[+b.dataset.i]; if (b.classList.contains('hraj')) return app.replay(g); if (!b.dataset.jiste) { b.dataset.jiste = 1; b.textContent = 'opravdu?'; b.onblur = () => { delete b.dataset.jiste; b.textContent = 'skartovat'; }; return; } b.onblur = null; S.play('skartace'); store.archive.remove(g.id); c.b.querySelector('span').textContent = many(G.length - 1); if (!t.flat) tags(); sheet(c); }; return k;
  };
  const lid = (c, to, ms) => { const v = t.things[c.lid]; if (!v) return Promise.resolve(); const a = v.k || 0; v.k = to; return t.tween(ms, (q) => { const x = a + (to - a) * q; v.move = x ? rot(x * 3.1, 1, 0, 0) : null; }); };
  const pose = () => { const N = t.plan.N, s = t.h < 520 ? 0.5 : 1, u = N ? t.w * 0.88 / 1.7 : Math.min(t.h * 0.93 / 2.42, t.w * 0.94 / 3.8); return t.hold(cam(), N ? t.w - 6 - u * 0.85 : t.w / 2 + u * 0.68, t.h * (N ? 0.53 : 0.5), u, s, mul(rot(-Math.PI / 2, 0, 0, 1), scale(s))); }; // spis se otočí na výšku; na telefonu z levé strany čouhá jen kraj
  const pull = async (c) => {
    if (pulled || busy) return; busy = true; pulled = c; if (t.things?.[c.key]) t.things[c.key].glow = 0; S.play('papir'); wrap.classList.add('cte'); c.b.classList.add('ven'); c.card = sheet(c); wrap.append(c.card); app.pin();
    if (!t.flat) { const n = t.things[c.key]; n.W = t.where(c.key); n.rider = null; await t.carry(c.key, pose(), 640, 0.5); if (pulled !== c) return; S.play('list'); await lid(c, 1, 560); } busy = false; if (pulled !== c || !c.card?.isConnected) return; c.card.classList.add('citelna'); c.card.querySelector('.vratit').focus({ preventScroll: true });
  };
  const back = async (fast) => { const c = pulled; if (!c || busy) return; busy = true; const card = c.card; card.classList.remove('citelna'); await new Promise((r) => setTimeout(r, fast ? 0 : 170)); card.remove(); c.card = null; wrap.classList.remove('cte'); c.b.classList.remove('ven'); S.play('papir'); app.pin(); const n = t.things[c.key]; if (n) { await lid(c, 0, fast ? 180 : 360); await t.carry(c.key, mul(t.where(name()), c.local), fast ? 220 : 460, 0.4); if (t.things[c.key] === n) { n.W = null; n.rider = name(); } } pulled = null; busy = false; app.pin(); };
  const cam = () => { const C = t.plan.cab, k = C?.k || 1, T0 = chain(t.things.kartoteka.T, trans((app.moved || 0) / 4 * C.go / k, 0, 0), t.things[name()].local) /* skříň může být ještě na cestě, kamera letí tam, kde zastaví */, T = chain(trans(T0[12], T0[13] + 0.3 * k, T0[14] + 1.28 * k), rot(-Math.PI / 3, 1, 0, 0)); return { expo: 1.75, ...t.facing({ T, w: 3.2 * k, h: 3.5 * k }, { fov: 0.6, fw: 0.97, fh: t.h < 520 ? 1.4 : 0.94, sy: t.plan.N ? -0.08 : t.h < 520 ? -0.26 : 0 }) }; };
  fill();
  return {
    els: [wrap], cam: () => (t.flat ? {} : cam()), miss: () => (pulled ? (back(), true) : false), get focus() { return prize || cards[0]?.b; },
    async tap(n) { if (pulled) return back(); if (n === no || busy) return; busy = true; const old = name(); S.play('suplik'); clear(); app.pin(); no = t.plan.open = n; slide(old, false, 420); fill(); app.pin(); t.fly(cam(), 560); await slide(name(), true, 560); busy = false; },
    pins: () => [...cards.flatMap((c) => [{ el: c.b, at: () => mul(t.where(c.key), c.tab), w: c.w, h: 0.36, W: c.w * c.z, H: 0.36 * c.z }, ...(c.card ? [(() => { const K = t.plan.N ? 285 : t.h < 520 ? 235 : 400; return { el: c.card, at: () => mul(t.where(c.key), chain(trans(0, 0, 0.094), rot(Math.PI / 2, 0, 0, 1))), w: 1.52, h: 2.3, W: 1.52 * K, H: 2.3 * K }; })()] : [])]), ...(prize ? [{ el: prize, at: () => mul(t.where('nalez'), trans(0, 0, 0.3)), w: 1.2, h: 1.2, W: 240, H: 240 }] : [])],
    layout(ms, first) { if (t.flat) return; if (!first) { busy = false; fill(); app.pin(); } S.play('suplik'); slide(name(), true, ms * 0.8); },
    leave(ms) { if (t.flat) return; const k = name(), all = cards, p = pulled; pulled = null; if (p && t.things[p.lid]) { lid(p, 0, ms * 0.25); t.carry(p.key, mul(t.where(k), p.local), ms * 0.4, 0.3); } S.play('suplik'); setTimeout(() => slide(k, false, ms * 0.55).then(() => { if (document.querySelector('.suplik')) return; for (const c of all) { delete t.things[c.key]; delete t.things[c.lid]; } delete t.things.nalez; t.need(); }), p ? ms * 0.42 : 0); },
  };
}
