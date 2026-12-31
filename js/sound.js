// Zvuk krytu, celý syntetizovaný: žádné nahrávky. Vypnutý, když je sv-zvuk 'off'.
import { Music } from './hudba.js?v=16';
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
export class Sound {
  constructor() { let v = null; try { v = localStorage.getItem('sv-zvuk'); } catch { /* nic */ } this.on = v === null ? true : !/off|false/.test(v); try { this.air = !/off|false/.test(localStorage.getItem('sv-radio') ?? 'on'); } catch { this.air = true; } try { this.music = !/off|false/.test(localStorage.getItem('sv-hudba') ?? 'off'); } catch { this.music = false; } document.addEventListener('visibilitychange', () => this.score?.volume(document.hidden ? 0 : this.loud(), 1)); const go = () => { this.unlock(); removeEventListener('pointerdown', go); removeEventListener('keydown', go); }; addEventListener('pointerdown', go); addEventListener('keydown', go); }
  unlock() {
    if (this.ctx || !(this.on || this.air || this.music)) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C({ latencyHint: 'interactive' }), g = this.out = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = 0.5; g.connect(k).connect(c.destination);
    const n = this.white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const L = c.sampleRate * 1.6 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < L; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); } // betonová ozvěna
    this.room = c.createConvolver(); this.room.buffer = ir; const w = c.createGain(); w.gain.value = 0.22; this.room.connect(w).connect(g); if (this.air) this.hum(true); this.tune();
  }
  loud() { return this.quiet ? 0.55 : 1; } // při partii hraje hudba tišeji
  tune() { if (!this.ctx) return; if (this.music) (this.score ||= new Music(this.ctx, this.out)).start(this.loud()); else this.score?.stop(); }
  hush(v) { if (this.quiet === v) return; this.quiet = v; if (this.music && !document.hidden) this.score?.volume(this.loud()); }
  all(on) { const was = (k, v) => { try { const p = localStorage.getItem(k); if (!on) localStorage.setItem(k, v ? 'on' : 'off'); else { localStorage.removeItem(k); if (p) return p === 'on'; } } catch { /* nic */ } return v; }, m = was('sv-hudba-pred', this.music), a = was('sv-radio-pred', this.air); this.set(on); this.setMusic(on && m); this.setAir(on && a); } // tlačítko Zvuk v partii ztiší i hudbu a vzduch a zpátky vrátí, co hrálo
  setMusic(on) { this.music = on; try { localStorage.setItem('sv-hudba', on ? 'on' : 'off'); } catch { /* nic */ } if (on) this.unlock(); this.tune(); }
  set(on) { this.on = on; try { localStorage.setItem('sv-zvuk', on ? 'on' : 'off'); } catch { /* nic */ } if (on) { this.unlock(); this.play('klik'); } }
  setAir(on) { this.air = on; try { localStorage.setItem('sv-radio', on ? 'on' : 'off'); } catch { /* nic */ } if (on) this.unlock(); this.hum(on); }
  tone(f, t, len, { type = 'sine', a = 0.2, to = f, at = 0.004, wet = true } = {}) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + at); g.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(g); g.connect(this.side || this.out); if (wet) g.connect(this.room); o.start(t); o.stop(t + len + 0.05); }
  hiss(t, len, { f = 1200, q = 0.8, a = 0.2, to = f, type = 'bandpass', at = 0.003 } = {}) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.white; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + at); g.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(b).connect(g); g.connect(this.side || this.out); if (!this.side) g.connect(this.room); s.start(t, Math.random()); s.stop(t + len + 0.05); }
  play(n, o = 0) {
    if (!this.on || !this.ctx) return; if (this.ctx.state === 'suspended') this.ctx.resume(); const t = this.ctx.currentTime + 0.005 + o, S = this;
    ({
      klik() { S.hiss(t, 0.03, { f: 2600, a: 0.16 }); S.tone(190, t, 0.05, { a: 0.12 }); },
      pero() { for (let i = 0; i < 5; i++) S.hiss(t + i * 0.085 + Math.random() * 0.02, 0.07, { f: 3600 + Math.random() * 1500, a: 0.05, q: 1.4, at: 0.02 }); },
      razitko() { S.tone(92, t + 0.09, 0.16, { a: 0.5, to: 46 }); S.hiss(t + 0.09, 0.07, { f: 700, a: 0.4 }); S.hiss(t, 0.06, { f: 2200, a: 0.06 }); },
      sluchatko() { S.hiss(t + 0.1, 0.04, { f: 1500, a: 0.3 }); S.tone(240, t + 0.1, 0.07, { a: 0.16, to: 150 }); S.tone(425, t + 0.75, 0.9, { a: 0.035, wet: false }); },
      zaveseno() { S.hiss(t + 0.35, 0.05, { f: 1100, a: 0.32 }); S.tone(190, t + 0.35, 0.09, { a: 0.2, to: 110 }); S.tone(1240, t + 0.37, 0.5, { type: 'triangle', a: 0.035 }); },
      klavesa() { S.hiss(t, 0.03, { f: 1700, a: 0.3 }); S.tone(150, t, 0.07, { a: 0.24, to: 90 }); S.hiss(t + 0.07, 0.02, { f: 2600, a: 0.1 }); },
      ladeni() { S.hiss(t, 0.75, { f: 900, to: 2800, a: 0.11, at: 0.06, q: 1.6 }); S.tone(620, t + 0.08, 0.5, { a: 0.03, to: 1700, at: 0.1 }); S.tone(1900, t + 0.3, 0.38, { a: 0.02, to: 780, at: 0.1 }); },
      papir() { S.hiss(t, 0.16, { f: 2600, to: 4200, a: 0.12, at: 0.05, q: 0.6 }); S.hiss(t + 0.13, 0.08, { f: 3400, a: 0.07, q: 0.6 }); },
      list() { S.hiss(t, 0.34, { f: 1500, to: 4600, a: 0.11, at: 0.12, q: 0.5 }); S.hiss(t + 0.46, 0.09, { f: 1200, a: 0.12, q: 0.6 }); },
      kniha() { S.tone(110, t, 0.16, { a: 0.2, to: 70 }); S.hiss(t + 0.1, 0.5, { f: 900, to: 2600, a: 0.08, at: 0.2, q: 0.5 }); S.tone(84, t + 0.78, 0.14, { a: 0.24, to: 55 }); },
      suplik() { S.hiss(t, 0.5, { f: 320, to: 620, a: 0.2, at: 0.1, q: 1.2 }); S.tone(96, t + 0.46, 0.14, { a: 0.32, to: 60 }); S.hiss(t + 0.46, 0.05, { f: 1900, a: 0.16 }); },
      skartace() { for (let i = 0; i < 9; i++) S.hiss(t + i * 0.045, 0.05, { f: 1900 + Math.random() * 1600, a: 0.14, q: 0.8 }); },
      pojistka() { for (let i = 0; i < 4; i++) S.hiss(t + i * 0.085, 0.05, { f: 2300 - i * 120, a: 0.09, q: 3 }); S.tone(180, t + 0.4, 0.06, { a: 0.24, to: 110 }); S.hiss(t + 0.4, 0.03, { f: 3000, a: 0.18 }); },
      dvere() { for (const [d, k] of [[0.2, 1], [0.8, 0.6]]) S.tone(66, t + d, 0.6, { a: 0.62 * k, to: 38 }); }, // jen hluboký úder do pancíře
      jistic() { S.hiss(t, 0.02, { f: 2600, a: 0.3, q: 2 }); S.tone(240, t + 0.004, 0.05, { type: 'square', a: 0.08, to: 120 }); S.tone(120, t + 0.01, 0.09, { a: 0.3, to: 70 }); },
      zapadka() { const p = S.ctx.createStereoPanner?.(); if (p) { p.pan.value = 0.85; p.connect(S.out); S.side = p; } S.hiss(t, 0.03, { f: 1800, a: 0.5, q: 2 }); S.tone(210, t, 0.08, { a: 0.4, to: 120, wet: false }); S.hiss(t + 0.13, 0.05, { f: 900, a: 0.55 }); S.tone(96, t + 0.13, 0.2, { a: 0.5, to: 58, wet: false }); S.side = null; }, // něco cvaklo vpravo
      kolo() { S.tone(116, t, 1.5, { a: 0.07, to: 88, at: 0.35 }); for (let i = 0; i < 6; i++) S.hiss(t + 0.12 + i * 0.22, 0.06, { f: 900 - i * 40, a: 0.17, q: 2 }); S.tone(150, t + 1.42, 0.3, { a: 0.13, to: 95 }); S.hiss(t + 1.42, 0.05, { f: 800, a: 0.3 }); },
      skrin() { S.hiss(t, 2.1, { f: 420, to: 560, a: 0.36, at: 0.35, q: 1.1 }); S.tone(92, t, 2.1, { a: 0.05, to: 80, at: 0.4 }); S.tone(130, t + 2.0, 0.22, { a: 0.14, to: 85 }); S.hiss(t + 2.0, 0.05, { f: 700, a: 0.14 }); },
      dvirka() { S.hiss(t, 0.32, { f: 700, to: 1100, a: 0.06, at: 0.1, q: 6 }); S.tone(150, t + 0.36, 0.12, { a: 0.26, to: 90 }); S.hiss(t + 0.36, 0.04, { f: 1500, a: 0.16 }); },
      lampa() { S.tone(1450, t, 0.5, { type: 'triangle', a: 0.05, to: 1380 }); S.hiss(t, 0.02, { f: 2600, a: 0.12 }); for (const d of [0.5, 1.7]) S.hiss(t + d, 0.16, { f: 1500, to: 1900, a: 0.02, at: 0.06, q: 14 }); }, // ťuknutí do plechu a vrznutí závěsu
      krok() { S.hiss(t, 0.5, { f: 260, to: 520, a: 0.05, at: 0.15 }); },
      vyber() { S.tone(620, t, 0.05, { type: 'triangle', a: 0.07 }); S.hiss(t, 0.02, { f: 3400, a: 0.06 }); },
      kostka() { for (const d of [0, 0.3]) { S.hiss(t + d, 0.05, { f: 900, a: d ? 0.3 : 0.1 }); S.tone(d ? 210 : 260, t + d, 0.09, { a: d ? 0.26 : 0.08, to: 120 }); } },
      tah() { S.hiss(t, 0.2, { f: 700, to: 420, a: 0.05, at: 0.05 }); S.tone(170, t + 0.24, 0.1, { a: 0.24, to: 95 }); S.hiss(t + 0.24, 0.04, { f: 1500, a: 0.16 }); },
      brani() { S.tone(120, t, 0.16, { a: 0.4, to: 60 }); S.hiss(t, 0.12, { f: 600, a: 0.3 }); S.tone(980, t + 0.02, 0.25, { type: 'triangle', a: 0.05 }); },
      prace() { for (let i = 0; i < 9; i++) S.hiss(t + 0.05 + Math.pow(Math.random(), 1.4) * 0.6, 0.012, { f: 3800, a: 0.22, q: 2 }); }, // Geigerův počítač
      hlaseni() { for (let i = 0; i < 7; i++) S.hiss(t + i * 0.055, 0.018, { f: 2100 + (i % 3) * 300, a: 0.12 }); S.tone(1180, t + 0.42, 0.12, { a: 0.07 }); },
      silo() { S.hiss(t, 0.7, { f: 180, to: 320, a: 0.22, at: 0.08 }); S.tone(74, t, 0.7, { type: 'sawtooth', a: 0.05, to: 98 }); S.tone(140, t + 0.68, 0.2, { a: 0.35, to: 60 }); },
      sirena() { for (let i = 0; i < 2; i++) { S.tone(330, t + i * 1.5, 1.5, { type: 'triangle', a: 0.11, to: 560, at: 0.4 }); S.tone(333, t + i * 1.5, 1.5, { type: 'sawtooth', a: 0.025, to: 566, at: 0.4 }); } },
      poplach() { S.tone(300, t, 1.1, { type: 'triangle', a: 0.1, to: 620, at: 0.3 }); S.tone(303, t, 1.1, { type: 'sawtooth', a: 0.02, to: 626, at: 0.3 }); },
      tik() { S.hiss(t, 0.02, { f: 2900, a: 0.16, q: 3 }); S.tone(1250, t, 0.03, { a: 0.05 }); },
      strela() { S.hiss(t, 1, { f: 500, to: 2600, a: 0.22, at: 0.1 }); },
      vybuch() { S.hiss(t, 1.4, { f: 900, to: 60, type: 'lowpass', a: 0.7 }); S.tone(70, t, 1.1, { a: 0.6, to: 28 }); },
      start() { S.hiss(t, 2.4, { f: 220, to: 1500, type: 'lowpass', a: 0.7, at: 0.3 }); S.tone(46, t, 2.2, { type: 'sawtooth', a: 0.14, to: 70, at: 0.3 }); },
      telefon() { for (const d of [0, 0.5]) for (let i = 0; i < 9; i++) S.tone(i % 2 ? 1320 : 1050, t + d + i * 0.042, 0.05, { type: 'triangle', a: 0.12 }); },
      pulnoc() { for (let i = 0; i < 4; i++) { S.tone(NOTE(52), t + i * 0.9, 1.5, { a: 0.26 }); S.tone(NOTE(52) * 2.76, t + i * 0.9, 0.9, { a: 0.07 }); } },
      vyhra() { [57, 61, 64, 69].forEach((n, i) => S.tone(NOTE(n), t + i * 0.13, 0.9, { type: 'triangle', a: 0.14 })); },
      mir() { [60, 64, 67, 72, 76].forEach((n, i) => S.tone(NOTE(n), t + i * 0.16, 1.4, { a: 0.12 })); },
      prohra() { [57, 53, 50].forEach((n, i) => S.tone(NOTE(n), t + i * 0.22, 1, { type: 'triangle', a: 0.13 })); },
    })[n]?.();
  }
  hum(on) { // větrání: nízký šum ventilátoru
    if (this.fan) { this.fan.g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6); const f = this.fan; setTimeout(() => f.s.stop(), 800); this.fan = null; } if (!on || !this.ctx) return;
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), m = c.createGain(); s.buffer = this.white; s.loop = true; b.type = 'lowpass'; b.frequency.value = 210; g.gain.value = 0; g.gain.linearRampToValueAtTime(0.11, c.currentTime + 1.5); l.frequency.value = 7.2; m.gain.value = 0.02; l.connect(m).connect(g.gain); s.connect(b).connect(g).connect(this.out); s.start(); l.start(); this.fan = { s, g };
  }
}
