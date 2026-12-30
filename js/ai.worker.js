// Počítačový soupeř ve vlastním vlákně. Dostane jen to, co smí vědět: svůj tajný list a veřejný průběh partie.
import { Game } from './game.js?v=11';
import { Brain, STYLES } from './ai.js?v=11';
const LEVELS = [{ noise: 26 }, { noise: 14 }, { noise: 7 }, { noise: 3 }];
self.onmessage = ({ data: q }) => {
  const { id, side, style, level, site, rules, events, ask } = q, sec = [null, null]; sec[side] = site;
  const g = new Game(sec, rules), b = new Brain(side, STYLES[style], { ...LEVELS[level], rules });
  for (const e of events) { if (e.build) { if (e.build[0] === side) g.rebuild(side, e.build[1]); else g.wait[side ^ 1] = -1; } else if (e.night) g.strike12(e.rep.fire, e.rep); else g.act(e.m, e.live, e.rep, e.job); }
  let out; if (ask === 'midnight') { const turn = b.midnight(g); out = { turn, live: g.live(side), q: b.q }; } else if (ask === 'rebuild') out = { sq: b.rebuild(g) }; else out = b.choose(g);
  self.postMessage({ id, ...out });
};
