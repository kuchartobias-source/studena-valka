// Bloček instruktora: kroužkový blok, na kterém je lekce napsaná rukou. Ukázáním se list nadzvedne, klepnutím se přetočí přes hřbet, po lekci se zavře.
const elm = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
export class Blok {
  constructor(box, name, no, app) {
    this.app = app; this.box = box; box.className = 'blok-misto'; box.innerHTML = `<h2 class="skryt">${name}</h2><div class="blok"><div class="b-zada"></div><div class="b-listy"></div><div class="b-obal"><div class="b-stitek"><small>Výcvik</small><b>${name}</b><i>${no}</i></div><em hidden>splněno</em></div><div class="b-hrbet" aria-hidden="true">${'<i></i>'.repeat(13)}</div></div><nav class="pod-blokem" hidden></nav>`;
    this.L = box.querySelector('.b-listy'); this.cover = box.querySelector('.b-obal'); this.top = null;
  }
  spin(e, a, b, ms) { if (this.app.reduced) return Promise.resolve(); return e.animate([{ transform: `rotateX(${a}deg)`, opacity: a > 170 ? 0 : 1 }, { opacity: 1, offset: a > b ? 0.25 : 0.75 }, { transform: `rotateX(${b}deg)`, opacity: b > 170 ? 0 : 1 }], { duration: ms, easing: 'cubic-bezier(.5, 0, .4, 1)' }).finished.catch(() => {}); }
  page(html, k, n) { const p = elm('b-list', `<div class="b-text">${html}</div><span class="b-cislo">${k + 1} / ${n}</span>`, 'button'); p.type = 'button'; p.disabled = true; return p; }
  async turn(html, k, n) { // nový list je pod starým, starý se přetočí nahoru
    const p = this.page(html, k, n), old = this.top; this.top = p; this.L.prepend(p); this.fit(p);
    if (!old) { this.app.sound.play('kniha'); await this.spin(this.cover, 0, 178, 620); this.cover.hidden = true; return; }
    old.classList.remove('klik'); this.app.sound.play('list'); await this.spin(old, old.lifted ? 9 : 0, 178, 480); old.remove();
  }
  fit(p) { const t = p.firstChild; let s = 25; do { t.style.fontSize = s + 'px'; s -= 0.5; } while (s > 15 && t.scrollHeight > t.clientHeight + 1); }
  refit() { if (this.top) this.fit(this.top); }
  ask() { const p = this.top; p.disabled = false; p.classList.add('klik'); p.setAttribute('aria-label', 'Otočit na další list'); p.onpointerenter = () => { p.lifted = true; }; p.onpointerleave = () => { p.lifted = false; }; return new Promise((ok) => { p.onclick = () => { p.disabled = true; ok(); }; }); }
  async close(links) { // desky se zavřou a pod nimi jsou cesty dál
    this.cover.hidden = false; this.cover.querySelector('em').hidden = false; this.app.sound.play('kniha'); await this.spin(this.cover, 178, 0, 620); this.L.replaceChildren(); this.top = null;
    const nav = this.box.querySelector('.pod-blokem'); nav.replaceChildren(...links.map(([t, go, main]) => { const b = elm(main ? 'hlavni' : '', t, 'button'); b.onclick = () => { this.app.sound.play('klik'); go(); }; return b; })); nav.hidden = false; if (matchMedia('(hover: hover)').matches) nav.querySelector('.hlavni')?.focus({ preventScroll: true });
  }
}
