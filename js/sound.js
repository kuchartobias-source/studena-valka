// Zvuk krytu, celý syntetizovaný: žádné nahrávky. Vypnutý, když je sv-zvuk 'off'.
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
export class Sound {
  constructor() { let v = null; try { v = localStorage.getItem('sv-zvuk'); } catch { /* nic */ } this.on = v === null ? true : !/off|false/.test(v); try { this.air = !/off|false/.test(localStorage.getItem('sv-radio') ?? 'false'); } catch { this.air = false; } const go = () => { this.unlock(); removeEventListener('pointerdown', go); removeEventListener('keydown', go); }; addEventListener('pointerdown', go); addEventListener('keydown', go); }
  unlock() {
    if (this.ctx || !(this.on || this.air)) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C({ latencyHint: 'interactive' }), g = this.out = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = 0.5; g.connect(k).connect(c.destination);
    const n = this.white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const L = c.sampleRate * 1.6 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < L; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); } // betonová ozvěna
    this.room = c.createConvolver(); this.room.buffer = ir; const w = c.createGain(); w.gain.value = 0.22; this.room.connect(w).connect(g); if (this.air) this.hum(true);
  }
  set(on) { this.on = on; try { localStorage.setItem('sv-zvuk', on ? 'on' : 'off'); } catch { /* nic */ } if (on) { this.unlock(); this.play('klik'); } }
  setAir(on) { this.air = on; try { localStorage.setItem('sv-radio', on ? 'on' : 'off'); } catch { /* nic */ } if (on) this.unlock(); this.hum(on); }
  tone(f, t, len, { type = 'sine', a = 0.2, to = f, at = 0.004, wet = true } = {}) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + at); g.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(g); g.connect(this.out); if (wet) g.connect(this.room); o.start(t); o.stop(t + len + 0.05); }
  hiss(t, len, { f = 1200, q = 0.8, a = 0.2, to = f, type = 'bandpass', at = 0.003 } = {}) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.white; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + at); g.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(b).connect(g); g.connect(this.out); g.connect(this.room); s.start(t, Math.random()); s.stop(t + len + 0.05); }
  play(n, o = 0) {
    if (!this.on || !this.ctx) return; if (this.ctx.state === 'suspended') this.ctx.resume(); const t = this.ctx.currentTime + 0.005 + o, S = this;
    ({
      klik() { S.hiss(t, 0.03, { f: 2600, a: 0.16 }); S.tone(190, t, 0.05, { a: 0.12 }); },
      krok() { S.hiss(t, 0.5, { f: 260, to: 520, a: 0.05, at: 0.15 }); },
      vyber() { S.tone(620, t, 0.05, { type: 'triangle', a: 0.07 }); S.hiss(t, 0.02, { f: 3400, a: 0.06 }); },
      kostka() { for (const d of [0, 0.3]) { S.hiss(t + d, 0.05, { f: 900, a: d ? 0.3 : 0.1 }); S.tone(d ? 210 : 260, t + d, 0.09, { a: d ? 0.26 : 0.08, to: 120 }); } },
      tah() { S.hiss(t, 0.2, { f: 700, to: 420, a: 0.05, at: 0.05 }); S.tone(170, t + 0.24, 0.1, { a: 0.24, to: 95 }); S.hiss(t + 0.24, 0.04, { f: 1500, a: 0.16 }); },
      brani() { S.tone(120, t, 0.16, { a: 0.4, to: 60 }); S.hiss(t, 0.12, { f: 600, a: 0.3 }); S.tone(980, t + 0.02, 0.25, { type: 'triangle', a: 0.05 }); },
      prace() { for (let i = 0; i < 9; i++) S.hiss(t + 0.05 + Math.pow(Math.random(), 1.4) * 0.6, 0.012, { f: 3800, a: 0.22, q: 2 }); }, // Geigerův počítač
      hlaseni() { for (let i = 0; i < 7; i++) S.hiss(t + i * 0.055, 0.018, { f: 2100 + (i % 3) * 300, a: 0.12 }); S.tone(1180, t + 0.42, 0.12, { a: 0.07 }); },
      silo() { S.hiss(t, 0.7, { f: 180, to: 320, a: 0.22, at: 0.08 }); S.tone(74, t, 0.7, { type: 'sawtooth', a: 0.05, to: 98 }); S.tone(140, t + 0.68, 0.2, { a: 0.35, to: 60 }); },
      sirena() { for (let i = 0; i < 2; i++) { S.tone(330, t + i * 1.5, 1.5, { type: 'triangle', a: 0.11, to: 560, at: 0.4 }); S.tone(333, t + i * 1.5, 1.5, { type: 'sawtooth', a: 0.025, to: 566, at: 0.4 }); } },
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
