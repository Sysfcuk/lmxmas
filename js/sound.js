// sound.js: a music box and a foley table, all synthesised. The carols are public domain,
// bent into a Persian-sounding scale by lowering the second and raising the third. They play backwards when time does.
(function (root) {
  let ac, out, mus, timer, tune, pos = 0, next = 0, dir = 1, fxOn = 1, musOn = 1;
  const f = (s, base = 329.63) => base * Math.pow(2, s / 12);
  const seq = (step, mel, bass) => ({ step, mel: mel.trim().split(/\s+/), bass: bass.trim().split(/\s+/) });
  const TUNES = [
    // God Rest Ye Merry, Gentlemen (trad.)
    seq(0.3, '0 0 7 7 5 4 1 0 -2 0 1 4 5 7 _ _ 0 0 7 7 5 4 1 0 -2 0 1 4 5 7 _ _ 7 8 5 7 8 10 12 7 5 4 0 1 4 5 _ 4 5 7 _ 8 7 7 5 4 1 0 _ 4 1 0 5 _ 4 5 7 8 10 12 7 5 4 1 0 _ _ _ _',
      '. -24 . -17 . -24 . -17 . -26 . -19 . -17 . . . -24 . -17 . -24 . -17 . -26 . -19 . -17 . . -16 . -19 . -14 . -17 . -24 . -23 . -19 . . -17 . -16 . -19 . -23 . -24 . -20 . -19 . -19 . -17 . -14 . -17 . -23 . -24 . . .'),
    // Carol of the Bells (Leontovych, 1914)
    seq(0.19, '3 _ 2 3 0 _ 3 _ 2 3 0 _ 3 _ 2 3 0 _ 3 _ 2 3 0 _ 7 _ 5 7 3 _ 7 _ 5 7 3 _ 12 _ 12 10 8 7 5 _ 5 7 8 5 3 _ 2 3 0 _ 3 _ 2 3 0 _ -5 -3 -1 0 2 3 5 7 5 _ 3 _ 3 _ 2 3 0 _ 3 _ 2 3 0 _',
      '-12 . . . . . -14 . . . . . -16 . . . . . -17 . . . . . -12 . . . -5 . -14 . . . -7 . -16 . . . . . -19 . . . . . -12 . . . . . -14 . . . . . -17 . . . . . -17 . . . . . -12 . . . . . -12 . . . . .'),
    // We Three Kings (Hopkins, 1857)
    seq(0.24, '7 _ 5 3 _ 0 2 3 2 0 _ _ 7 _ 5 3 _ 0 2 3 2 0 _ _ 3 _ 3 5 _ 5 7 _ 7 10 8 7 5 7 5 3 _ 2 0 _ _ _ _ _',
      '-12 . -5 -12 . -5 -13 . -5 -12 . -5 -12 . -5 -12 . -5 -13 . -5 -12 . -5 -9 . -5 -7 . -4 -5 . -9 -2 . -5 -7 . -4 -13 . -5 -12 . -5 -12 . .'),
    // midnight: very little, very low
    seq(0.42, '_ _ 0 _ _ _ 1 _ _ _ _ _ -4 _ _ _ _ _ _ _ 0 _ 1 _ 4 _ _ _ 1 _ _ _', '-24 . . . . . . . -23 . . . . . . . -28 . . . . . . . -24 . . . . . . .'),
    // Cranham, "In the Bleak Midwinter" (Holst, 1906), for the valleys. This one is left in its own scale.
    seq(0.27, '4 _ _ 5 7 _ 4 _ 2 _ _ _ 0 _ _ _ 2 _ 4 _ 2 _ -3 _ 2 _ _ _ _ _ _ _ 4 _ _ 5 7 _ 4 _ 2 _ _ _ 0 _ _ _ 2 _ 4 _ 2 _ 0 _ 0 _ _ _ _ _ _ _ 5 _ _ 4 5 _ 7 _ 9 _ _ _ 9 _ _ _ 7 _ _ _ 4 _ _ _ 2 _ _ _ _ _ _ _ 4 _ _ 5 7 _ 4 _ 2 _ _ _ 0 _ _ _ 2 _ 4 _ 2 _ 0 _ 0 _ _ _ _ _ _ _',
      '-12 . . . -8 . . . -14 . . . -15 . . . -10 . . . -17 . . . -17 . . . -13 . . . -12 . . . -8 . . . -14 . . . -15 . . . -17 . . . -17 . . . -24 . . . -17 . . . -19 . . . -14 . . . -15 . . . -10 . . . -17 . . . -20 . . . -17 . . . -17 . . . -12 . . . -8 . . . -14 . . . -15 . . . -17 . . . -17 . . . -24 . . . -17 . . .')];
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = root.AudioContext || root.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createGain(); out.gain.value = 0.9; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = musOn ? 0.34 : 0; mus.connect(out);
    const d = ac.createDelay(1), g = ac.createGain(); d.delayTime.value = 0.31; g.gain.value = 0.28; mus.connect(d); d.connect(g); g.connect(d); g.connect(out);
    timer = setInterval(pump, 40);
  }
  function env(node, t, a, peak, dec, dest = out) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); node.connect(g); g.connect(dest); node.start(t); node.stop(t + a + dec + 0.05); return g; }
  function osc(type, fr, t, a, p, d, to, dest) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d); env(o, t, a, p, d, dest); return o; }
  let nb; function noise(t, a, p, d, fr, q = 1, type = 'bandpass', to) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const b = nb.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(fr, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + a + d); s.connect(fl); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); fl.connect(g); g.connect(out); s.start(t); s.stop(t + a + d + 0.05); }
  function pump() {
    if (!tune || !ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + 0.03;
    while (next < ac.currentTime + 0.12) {
      const m = tune.mel[pos], b = tune.bass[pos % tune.bass.length], rev = dir < 0;
      if (m !== '_' && m !== '.') { const h = f(+m, 659.26); if (rev) { osc('sine', h, next, 0.22, 0.2, 0.05, 0, mus); } else { osc('sine', h, next, 0.004, 0.32, 1.1, 0, mus); osc('sine', h * 3.01, next, 0.003, 0.07, 0.35, 0, mus); osc('triangle', h / 2, next, 0.01, 0.07, 0.6, 0, mus); } }
      if (b && b !== '.' && b !== '_') osc('triangle', f(+b, 329.63), next, 0.02, 0.26, 1.2, 0, mus);
      pos = (pos + dir + tune.mel.length) % tune.mel.length; next += tune.step * (rev ? 0.45 : 1);
    }
  }
  const FX = {
    jump: t => noise(t, 0.01, 0.1, 0.12, 900, 0.8, 'bandpass', 2200), land: t => noise(t, 0.004, 0.22, 0.09, 260, 0.7, 'lowpass'), grab: t => { noise(t, 0.003, 0.16, 0.05, 1900, 2); noise(t + 0.05, 0.003, 0.12, 0.05, 1500, 2); },
    swat: t => noise(t, 0.02, 0.2, 0.1, 1500, 0.9, 'bandpass', 3800), ting: t => osc('sine', 2093, t, 0.002, 0.2, 0.6), shatter: t => { for (let i = 0; i < 6; i++) osc('sine', 1800 + i * 517, t + i * 0.022, 0.002, 0.09, 0.3); noise(t, 0.002, 0.3, 0.2, 4200, 0.6); },
    crack: t => { noise(t, 0.003, 0.3, 0.16, 700, 1.2); }, creak: t => osc('sawtooth', 190, t, 0.02, 0.05, 0.16, 120), smash: t => { noise(t, 0.003, 0.6, 0.3, 420, 0.7, 'lowpass'); osc('sine', 110, t, 0.003, 0.5, 0.3, 45); },
    plate: t => { osc('sine', 1568, t, 0.002, 0.28, 1.1); osc('sine', 2349, t, 0.002, 0.12, 0.8); }, gate: t => { for (let i = 0; i < 5; i++) noise(t + i * 0.05, 0.002, 0.14, 0.04, 1100 + i * 130, 3); }, gateshut: t => { osc('square', 130, t, 0.002, 0.12, 0.12, 60); noise(t, 0.002, 0.3, 0.1, 500, 1); },
    wind: t => { osc('sine', 1318, t, 0.004, 0.12, 0.2); osc('sine', 1976, t + 0.42, 0.004, 0.2, 0.18); }, whoosh: t => noise(t, 0.02, 0.3, 0.16, 700, 0.9, 'bandpass', 2600), parry: t => { osc('square', 1760, t, 0.001, 0.12, 0.25); osc('sine', 2637, t, 0.001, 0.3, 0.7); }, clang: t => osc('square', 880, t, 0.001, 0.08, 0.12),
    hit: t => { noise(t, 0.002, 0.4, 0.1, 600, 1); osc('triangle', 220, t, 0.002, 0.3, 0.14, 90); }, topple: t => { [0, 0.12, 0.2, 0.26].forEach((d, i) => noise(t + d, 0.002, 0.3 - i * 0.05, 0.07, 480, 1.5)); }, boing: t => { osc('sine', 190, t, 0.004, 0.45, 0.32, 560); noise(t, 0.004, 0.2, 0.1, 380, 0.8, 'lowpass'); }, yarn: t => [0, 4, 7, 12].forEach((s, i) => osc('sine', f(s, 1046), t + i * 0.07, 0.003, 0.2, 0.5)),
    exit: t => [12, 7, 4, 0].forEach((s, i) => osc('sine', f(s, 784), t + i * 0.06, 0.003, 0.16, 0.5)), dead: t => { osc('triangle', 520, t, 0.01, 0.25, 0.7, 120); noise(t, 0.05, 0.16, 0.7, 2400, 0.6, 'bandpass', 500); }, break: t => { osc('sine', 700, t, 0.01, 0.15, 0.3, 300); },
    slam: t => { osc('sine', 90, t, 0.003, 0.9, 0.6, 32); noise(t, 0.003, 0.5, 0.4, 240, 0.6, 'lowpass'); }, roar: t => { osc('sawtooth', 95, t, 0.1, 0.4, 0.8, 55); noise(t, 0.1, 0.3, 0.8, 420, 0.8); }, huff: t => noise(t, 0.15, 0.3, 0.5, 600, 0.7), sniff: t => { [0, 0.22, 0.44].forEach(d => noise(t + d, 0.06, 0.2, 0.08, 2600, 0.9)); purr(t + 0.6, 1.4); },
    rewind: t => noise(t, 0.2, 0.12, 0.2, 800, 1.4, 'bandpass', 3000), bell: t => [1, 2.0, 2.76, 5.4].forEach((r, i) => osc('sine', 196 * r, t, 0.004, 0.4 / (i + 1), 3.2 / (i + 1))), purr: t => purr(t, 1.6) };
  function purr(t, d) { for (let i = 0; i < d * 24; i++) noise(t + i / 24, 0.008, 0.16, 0.022, 170, 1.2, 'lowpass'); }
  function meow(id) {
    if (!ac || !fxOn) return; const t = ac.currentTime, b = id ? 430 : 640, d = id ? 0.42 : 0.34, o = ac.createOscillator(), f1 = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(b * 0.8, t); o.frequency.linearRampToValueAtTime(b * 1.25, t + d * 0.35); o.frequency.linearRampToValueAtTime(b * 0.72, t + d); f1.type = 'bandpass'; f1.Q.value = 3.5; f1.frequency.setValueAtTime(700, t); f1.frequency.linearRampToValueAtTime(1900, t + d * 0.4); f1.frequency.linearRampToValueAtTime(800, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(f1); f1.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
  }
  root.Sound = { init, meow, fx: k => { if (ac && fxOn && ac.state === 'running' && FX[k]) FX[k](ac.currentTime + 0.001); }, play: i => { const n = i < 0 ? null : TUNES[i]; if (n !== tune) { tune = n; pos = 0; } }, reverse: r => { dir = r ? -1 : 1; },
    levels: (m, f) => { musOn = m; fxOn = f; if (mus) mus.gain.value = m ? 0.34 : 0; }, pause: p => { if (ac) p ? ac.suspend() : ac.resume(); } };
})(self);
