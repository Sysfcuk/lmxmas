// game.js: input, the time globe, drawing order, and every screen around the rooms.
(function () {
  const { L, R, U, D, P, fy, rowOf, Session } = Sim, $ = id => document.getElementById(id);
  const cv = $('stage'), x = cv.getContext('2d', { alpha: false }), still = document.createElement('canvas');
  const NUM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'], NAME = ['Luna', 'Moon'], HOUR = 3600;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let save = { clock: HOUR, open: 0, yarn: [], best: [], extra: 0, seen: 0, mute: false, gentle: 0, left: 0, music: 1, fx: 1, buzz: 1, big: 0, clear: 0, plain: 0, ghost: 1, hats: [0, 0], daily: null, draft: '', built: 0 };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem('luna-moon.v1') || '{}')); } catch (e) { /* private mode */ }
  const store = () => { try { localStorage.setItem('luna-moon.v1', JSON.stringify(save)); } catch (e) { /* fine */ } };

  const has = h => h.quest ? save.open >= 12 : h.need <= total();   // the last hat is the one the quest was for
  const tidy = () => { save.hats = [0, 1].map(k => Art.HATS[save.hats[k]] && has(Art.HATS[save.hats[k]]) ? save.hats[k] : 0); };
  // your best run of each room, kept to race against: [cat, x, y, facing, state] fifteen times a second
  const GK = 'luna-moon.ghosts.v1', STS = ['ground', 'sit', 'air', 'hang', 'leap', 'climb', 'swat', 'out', 'dead']; let ghosts = {}; try { ghosts = JSON.parse(localStorage.getItem(GK) || '{}') || {}; } catch (e) { /* none */ }
  const sample = c => [c.id, Math.round(c.x * 40), Math.round(c.y * 40), c.face, STS.indexOf(c.st)];
  function keepBest() { if (!special && !s.w.gentle && rec.length < 1800 * 5 && (!ghosts[room] || spent < ghosts[room].t)) { ghosts[room] = { t: spent, f: rec }; try { localStorage.setItem(GK, JSON.stringify(ghosts)); } catch (e) { /* full: keep it for this visit */ } } }
  function ghostAt() { const g = !special && save.ghost && !demo && ghosts[room]; if (!g || !Array.isArray(g.f)) return null; const q = spent * 15, i = Math.floor(q) * 5, k = q % 1, f = g.f; if (i + 9 >= f.length || f[i + 4] === 7) return null; const same = f[i] === f[i + 5], mix = n => (same ? f[i + n] + (f[i + 5 + n] - f[i + n]) * k : f[i + n]) / 40, v = same ? (f[i + 6] - f[i + 1]) / 40 * 15 : 0; return { id: f[i] ? 1 : 0, x: mix(1), y: mix(2), vx: v, vy: same ? (f[i + 7] - f[i + 2]) / 40 * 15 : 0, face: f[i + 3] < 0 ? -1 : 1, st: STS[f[i + 4]] || 'ground', tm: 9, ph: mix(1) }; }

  let special = null, rec = [];
  let mode = 'title', scene = 0, room = 0, s = null, time = 0, spent = 0, over = 0, frozen = false, rewinding = false, held = 0, shake = 0, hint = '', sawPlate = false, ending = 0, paused = false, demo = null, scrub = null, falls = 0, stale = false, still_ = [0, 0], squash = [0, 0], lastX = [0, 0], close = 0;
  const got = () => save.yarn.slice(0, 11).filter(Boolean).length, crowns = i => [!!save.best[i], !!save.best[i] && (i === 11 ? got() === 11 : !!save.yarn[i]), save.best[i] <= LEVELS[i].par], total = () => LEVELS.reduce((t, _, i) => t + crowns(i).filter(Boolean).length, 0);
  let V = { w: 0, h: 0, d: 1, u: 39, ox: 0, oy: 0, tall: true }, parts = [], scarves = [new Art.Scarf(), new Art.Scarf()], trail = [];
  const flakes = Array.from({ length: calm ? 24 : 80 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, p: Math.random() * 6 }));

  // ---------------------------------------------------------------- layout
  function layout() {
    const w = innerWidth, h = innerHeight, d = Math.min(2.5, devicePixelRatio || 1), tall = h > w * 1.02;
    document.body.classList.toggle('tall', tall);
    const pad = tall ? Math.min(236, h * 0.34) : 0, top = tall ? 54 : 6;
    let size = tall ? Math.min(w, h - pad - top - 62) : Math.min(h - (h > 560 ? 74 : 48), w - 2 * Math.max(168, Math.min(230, w * 0.25)));
    const u = size / 10.6; V = { w, h, d, u, tall, ox: (w - u * 10) / 2, oy: tall ? top + u * 0.3 + Math.max(0, (h - pad - top - 62 - size) * 0.42) : (h - size) / 2 + u * 0.3 - (h > 560 ? 14 : 16), size };
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); still.width = cv.width; still.height = cv.height;
    const b = V.oy + u * 10.3; document.documentElement.style.setProperty('--under', b + 16 + 'px'); document.documentElement.style.setProperty('--pad', pad + 'px'); document.documentElement.style.setProperty('--side', (w - size) / 2 + 'px'); for (const [k, v] of [['tx', V.ox], ['ty', b - 14], ['tw', u * 10]]) document.documentElement.style.setProperty('--' + k, v + 'px'); document.body.classList.toggle('left', !!save.left); document.body.classList.toggle('big', !!save.big); Art.opt.clear = save.clear; Art.opt.plain = save.plain;
    if (mode === 'build') toys.draft = toys.draft; else if (s) paintStill();
  }
  const skin = () => special && special.kind === 'custom' ? 15 : room;
  // Behind the stage: sky, far hills, near hills. Each slides a little as you walk (not for calm, clear or simple views).
  const backs = [0, 1, 2].map(() => document.createElement('canvas')), SLIDE = [0.1, -0.16, -0.42], TOP = [0, 4.4, 6]; let flat = true, look = 0, slid = null; const set = document.createElement('canvas'); // set: sky, hills and stage put together, redone only when something slides
  function paintStill(lv = s && s.lv, i = skin(), one = mode === 'build') { if (!lv) return; flat = !!(one || save.clear || save.plain); slid = null; if (!flat) { const k = V.u * V.d; backs.forEach((c, n) => { c.width = Math.ceil(11.2 * k); c.height = Math.ceil((10 - TOP[n]) * k); const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0.6 * k, -TOP[n] * k); Art.paintBack(g, i, n); }); } const g = still.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, still.width, still.height); const k = V.u * V.d; g.setTransform(k, 0, 0, k, V.ox * V.d, V.oy * V.d); Art.paintRoom(g, i, lv, [-V.ox / V.u, -V.oy / V.u, V.w / V.u, V.h / V.u], !flat); }

  // ---------------------------------------------------------------- input
  const keys = {}, touch = new Map(); let pend = 0, byKey = false;
  addEventListener('keydown', () => { byKey = true; }, true); addEventListener('pointerdown', () => { byKey = false; }, true);
  const KEY = { ArrowLeft: L, KeyA: L, ArrowRight: R, KeyD: R, ArrowUp: U, KeyW: U, Space: U, ArrowDown: D, KeyS: D, KeyX: P, KeyJ: P, Enter: P };
  addEventListener('keydown', e => {
    if (mode !== 'play' || paused) { if (e.code === 'Escape' && paused) resume(); return; }
    if (special && special.steady && /KeyR|KeyZ|Shift/.test(e.code)) return;
    if (KEY[e.code]) { e.preventDefault(); if (!e.repeat) pend |= KEY[e.code]; keys[e.code] = KEY[e.code]; }
    else if (e.code === 'KeyR' || e.code === 'KeyZ' || e.code === 'ShiftLeft') { e.preventDefault(); if (!e.repeat) globe(true); }
    else if (e.code === 'Tab' || e.code === 'KeyC') { e.preventDefault(); if (!e.repeat) swap(); }
    else if (e.code === 'Escape') pause();
  });
  addEventListener('keyup', e => { delete keys[e.code]; if (e.code === 'KeyR' || e.code === 'KeyZ' || e.code === 'ShiftLeft') globe(false); });
  function bits() { let b = 0; for (const k in keys) b |= keys[k]; for (const v of touch.values()) b |= v; if ((b & 3) === 3) b &= ~3; return b; }
  const dpad = $('dpad');
  const padBits = e => { const r = dpad.getBoundingClientRect(), a = (e.clientX - r.left) / r.width, b = (e.clientY - r.top) / r.height; let v = 0; if (b > 0.64) { v = D; if (a < 0.3) v |= L; else if (a > 0.7) v |= R; } else v = a < 0.5 ? L : R; return v; };
  const paint = v => { const b = v ?? bits(); for (const [id, k] of [['dl', L], ['dr', R], ['dd', D], ['up', U], ['paw', P]]) $(id).classList.toggle('on', !!(b & k)); };
  function bind(el, f) {
    el.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); try { el.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } const v = f(e); touch.set(e.pointerId, v); pend |= v; paint(); });
    el.addEventListener('pointermove', e => { if (touch.has(e.pointerId)) { const v = f(e), o = touch.get(e.pointerId); if (v !== o) { touch.set(e.pointerId, v); pend |= v & ~o; paint(); } } });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, e => { touch.delete(e.pointerId); paint(); });
  }
  bind(dpad, padBits); bind($('up'), () => U); bind($('paw'), () => P);
  $('globe').addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); try { $('globe').setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } globe(true); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) $('globe').addEventListener(k, () => globe(false));
  $('swap').addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); swap(); });
  addEventListener('contextmenu', e => { if (!e.target.closest('.postcard,textarea')) e.preventDefault(); }); addEventListener('blur', () => { touch.clear(); for (const k in keys) delete keys[k]; if (rewinding) globe(false); });
  document.addEventListener('visibilitychange', () => { Sound.pause(document.hidden); if (document.hidden) { if (mode === 'play' && !paused) pause(); store(); } });
  addEventListener('resize', layout);
  const buzz = n => { try { save.buzz && navigator.vibrate && navigator.vibrate(n); } catch (e) { /* no motor */ } };

  // ---------------------------------------------------------------- time
  function globe(on) {
    if (mode !== 'play' || paused || demo || on === rewinding || (on && special && special.steady)) return;
    if (on) { if (s.w.won || s.w.t === 0) return; rewinding = true; held = 0; scrub = null; Sound.fx('rewind'); Sound.reverse(true); buzz(12); }
    else { rewinding = false; scrub = null; frozen = true; over = 0; pend = 0; trail = []; Sound.reverse(false); }
    $('globe').classList.toggle('on', on);
  }
  // the tape under the room can be dragged, backwards and forwards
  const bar = $('tape'), end = () => Math.max(s.tapeEnd(), s.last(), s.w.t, 480), pull = e => { const r = bar.getBoundingClientRect(); scrub = Math.round((e.clientX - r.left - V.u * 0.2) / (V.u * 9.6) * end()); };
  bar.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); if (rewinding) return; globe(true); if (!rewinding) return; try { bar.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } pull(e); });
  bar.addEventListener('pointermove', e => { if (rewinding && scrub !== null) pull(e); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) bar.addEventListener(k, () => { if (scrub !== null) { s.rewindTo(scrub); globe(false); } });
  function swap() { if (mode !== 'play' || paused || demo || rewinding || !s || s.w.lost || s.w.won) return; if (s.swap()) { pend = 0; Sound.meow(s.active); buzz(8); const c = s.w.cats[s.active]; ring(c.x, c.y - 0.4); face(); } }
  function face() { const o = 1 - s.active, can = !!s.w.cats[o] && !s.lv.mirror; $('swap').style.visibility = can ? '' : 'hidden'; document.body.classList.toggle('steady', !!(special && special.steady)); $('swapimg').src = Art.heads[o].url || (Art.heads[o].url = Art.heads[o].toDataURL()); $('swapname').textContent = NAME[o]; $('swap').setAttribute('aria-label', 'Swap to ' + NAME[o]); $('swap').dataset.cat = o; }

  // ---------------------------------------------------------------- feedback
  const puff = (a, b, n, col, sp = 1.4, g = 3, sz = 0.06) => { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const t = Math.random() * 6.28, v = Math.random() * sp; parts.push({ x: a, y: b, vx: Math.cos(t) * v, vy: Math.sin(t) * v - sp * 0.4, g, life: 0.4 + Math.random() * 0.5, t: 0, col, sz: sz * (0.5 + Math.random()) }); } };
  const ring = (a, b, col = '#fff') => parts.push({ ring: 1, x: a, y: b, t: 0, life: 0.45, col });
  function events(w) {
    for (const e of w.ev) {
      Sound.fx(e.k); if (e.k === 'boing') { squash[e.id] = -0.28; puff(e.x, e.y - 0.4, 14, '#f3e7cc', 2.4, 4); buzz(15); }
      if (e.k === 'land') { squash[e.id] = e.hard ? 0.24 : 0.13; puff(e.x, e.y, e.hard ? 12 : 5, Art.CREAM, e.hard ? 1.8 : 1); if (e.hard) shake = 0.05; } else if (e.k === 'jump') puff(e.x, e.y, 3, Art.CREAM, 0.8);
      else if (e.k === 'shatter') { puff(e.x, e.y - 0.1, 16, e.b === 'bauble' ? '#ff5a5f' : '#c98445', 2.6, 8); shake = 0.05; } else if (e.k === 'smash') { puff(e.x, e.y, 22, '#b06a35', 3, 9, 0.09); shake = 0.14; buzz(30); }
      else if (e.k === 'parry') { ring(e.x, e.y, '#ffe27a'); puff(e.x, e.y, 14, '#ffe27a', 3.4, 4); shake = 0.07; buzz(20); } else if (e.k === 'hit' || e.k === 'topple') { puff(e.x, e.y - 0.3, 10, '#ffc93c', 2.4, 6); shake = 0.06; }
      else if (e.k === 'yarn') { ring(e.x, e.y, Art.YARN[skin()]); puff(e.x, e.y, 18, Art.YARN[skin()], 2.2, 2); } else if (e.k === 'plate') ring(e.x, e.y - 0.1, '#ffd23f'); else if (e.k === 'exit') { puff(e.x, e.y - 0.5, 16, '#ffe9a8', 1.8, -1); Sound.meow(e.id); }
      else if (e.k === 'dead') { puff(e.x, e.y - 0.4, 40, '#fff', 3.4, 1.5, 0.08); shake = 0.16; falls++; buzz([30, 40, 30]); } else if (e.k === 'break') puff(e.x, e.y - 0.4, 14, '#cfe6ff', 1.4, 1);
      else if (e.k === 'slam') { puff(e.x, e.y, 34, '#fff', 4, 6, 0.09); shake = 0.3; buzz(50); } else if (e.k === 'roar') shake = 0.25; else if (e.k === 'sniff') { ring(e.x, e.y - 0.6, '#ffe27a'); buzz([10, 60, 10, 60, 10]); } else if (e.k === 'swap') face();
    }
  }
  function say(t) { if (t !== hint) { hint = t; const h = $('hint'); h.textContent = t; h.classList.toggle('show', !!t); } }
  // Dead ends (test/traps.js looks for them): say so, whichever cat is being played.
  const trapped = () => { for (const [c, r, t, gate, help] of (s.lv.traps || [])) for (const q of s.w.cats) if (q && !s.w.gates.some(g => g.id === gate && g.h > 0.5) && !q.echo && (q.st === 'ground' || q.st === 'sit') && Math.floor(q.x) === c && rowOf(q.y + 0.1) === r) { const o = s.w.cats[1 - q.id], both = !o || o.st === 'out' || (Math.floor(o.x) === c && rowOf(o.y + 0.1) === r); return `${NAME[q.id]} ${both || !help ? t : help.replace('the other cat', NAME[1 - q.id])}`; } return ''; };
  let calmT = 0, seenAt = new Set(); // seconds since anything new happened in here
  function progress(w) { calmT += 1 / 60; for (const e of w.ev) if (['yarn', 'topple', 'exit', 'smash', 'parry', 'sniff'].includes(e.k)) calmT = 0; const c = w.cats[s.active], k = c.id + ',' + Math.floor(c.x) + ',' + rowOf(c.y + 0.1); if (c.st === 'ground' && !seenAt.has(k)) { seenAt.add(k); calmT = 0; } }
  const nudge = () => calmT > 40 && calmT % 40 < 8 && !(special && special.kind === 'custom') ? 'Stuck? Pause and tap Show me how. You keep your place' : '';
  function advise() {
    const w = s.w, lv = s.lv, c = w.cats[s.active], other = NAME[1 - s.active], r = rowOf(c.y + 0.1);
    if (w.lost && over > 20 && special && special.steady) return say('No globe tonight. From the top');
    if (w.lost && over > 20) return say({ fall: 'Too far, even for a cat.', pit: 'Gone into the snow.', spikes: 'Icicles.', jaws: 'Crunch.', guard: 'He was quicker. Swat as the sword flashes.', paw: 'The paw came down.' }[w.lost] + (falls > 3 && falls % 2 === 0 && !(special && special.kind === 'custom') ? ' Rewind, or pause and tap Show me how' : ' Hold the globe to rewind'));
    if (w.lost) return say('');
    if (rewinding) return say(scrub !== null ? 'Drag through time. Let go to step back in' : 'Let go to step back in');
    if (!frozen && trapped()) return say(trapped()); if (!w.boss && !frozen && nudge()) return say(nudge());
    if (w.boss) { const b = w.boss; return say(b.st === 'sniff' ? ['He stops. He sniffs.', 'He sniffs again. His eyes are rounder.', 'He leans in, very slowly.'][b.sniffs - 1] : b.st === 'huff' ? 'He cannot quite see you down there. Climb closer' : b.sniffs ? 'Climb a little closer to him, then sit again (▼)' : b.anger ? 'Fighting makes him bigger. What do cats do instead?' : b.slams > 5 ? 'He was only ever sat with. Hold ▼ to sit, and stay' : b.slams > 2 ? 'Scratched in the glass: he was never fought off' : 'The Yule Cat. He is wearing the Golden Poop'); }
    if (lv.coach) {
      const la = s.tracks[0], ma = s.tracks[1], real = (tr, n = 60) => tr.length > w.t + n && tr[w.t + n] && !tr[w.t + n].idle, plate = lv.coach === 'plate';
      if (w.plates.some(p => p.down) || (!plate && la.length > 100 && w.cats[0].x > 5)) sawPlate = true;
      if (s.active === 0 && !sawPlate) return say(plate ? 'The plate only opens the gate for a moment. Send Luna to it' : 'These boards hold only once. Take Luna across and out');
      if (s.active === 0 && real(la)) return say('Now tap Moon. Luna will do it all again beside her');
      if (s.active === 1 && real(la, 20)) return say(plate ? 'Run so Moon meets the gate as it opens' : 'Go, right beside her');
      if (s.active === 1 && w.cats[1].st !== 'out' && w.cats[0].st !== 'out') return say('Moon alone will not make it. Rewind and run beside Luna');
      return say(w.t > 60 ? 'Hold the globe. Rewind to the very start, or drag the tape' : '');
    }
    if (frozen && w.t > 0) return say(s.canSwap() ? `Time is waiting. Move, or swap to ${other}` : 'Time is waiting for you to move');
    if (w.cats[s.active].st === 'out') return say('');
    let t = ''; for (const [mx, txt, row, who] of lv.hints) if ((row === undefined || row === r) && (who === undefined || who === c.id) && c.x >= mx) t = txt; if (special && special.say && !t) t = w.t < 420 ? special.say : ''; say(t);
  }

  // ---------------------------------------------------------------- the loop
  function tick() {
    pad();
    time += 1 / 60; shake *= 0.86; for (const q of parts) { q.t += 1 / 60; if (!q.ring) { q.vy += q.g / 60; q.x += q.vx / 60; q.y += q.vy / 60; } } parts = parts.filter(q => q.t < q.life);
    for (const f of flakes) { const v = (rewinding ? -7 : frozen && mode === 'play' ? 0 : 1) * f.z * 0.0011; f.y += v; f.x += Math.sin(time * 0.6 + f.p) * 0.0003 * (v ? 1 : 0); if (f.y > 1.02) f.y = -0.02; if (f.y < -0.03) f.y = 1; }
    if (mode !== 'play' || paused) return;
    living(); if (demo) return perform();
    if (!s.w.won) { spent += 1 / 60; if (!s.w.gentle && !special) save.clock -= 1 / 60; if (Math.floor(spent * 15) * 5 > rec.length - 5 && rec.length < 9005) rec.push(...sample(s.w.cats[s.active])); if (save.clock <= 0) return midnight(); }
    if (rewinding) { held++; if (scrub !== null) s.rewindTo(scrub); if (s.w.t > 0) { if (held % 2 === 0) { trail.push(s.w.cats.map(c => c && { ...c })); if (trail.length > 7) trail.shift(); } if (scrub === null) s.rewindTo(s.w.t - 3 * (held > 70 ? 3 : held > 30 ? 2 : 1)); } advise(); return; }
    const b = bits() | pend; if (frozen) { if (!b) return advise(); frozen = false; } pend = 0;
    if (s.w.lost) { over++; if (special && special.steady && over > 70) return again(); if (over < 40) { s.tick(0); events(s.w); } return advise(); }
    s.tick(b); events(s.w); progress(s.w); advise();
    if (s.w.won && !ending) { ending = 1; over = 0; }
    if (ending && ++ending === 46) !special && room === 11 ? finale() : cleared();
  }
  function living() { // small things cats do when nobody is asking anything of them
    const [a, b] = s.w.cats; let calmly = 0;
    for (const id of [0, 1]) { const c = s.w.cats[id]; squash[id] *= 0.82; if (!c) continue; still_[id] = (c.st === 'ground' || c.st === 'sit') && Math.abs(c.x - lastX[id]) < 0.001 && !rewinding && !frozen ? still_[id] + 1 : 0; lastX[id] = c.x; if (still_[id] > 60) calmly++; }
    close = calmly === 2 && a && b && !s.lv.mirror && !s.w.lost && Math.abs(a.x - b.x) < 1.15 && Math.abs(a.x - b.x) > 0.6 && Math.abs(a.y - b.y) < 0.1 ? close + 1 : 0;
    if (close && close % 34 === 1) parts.push({ x: (a.x + b.x) / 2, y: a.y - 1.05, vx: (Math.random() - 0.5) * 0.4, vy: -0.7, g: 0, t: 0, life: 1.3, col: '#ff5a78', sz: 0.13, heart: 1 }); if (close % 130 === 1) Sound.fx('purr');
  }
  function perform() { // the walkthrough: the same bot that tests the rooms, playing for an audience
    const q = demo.q, w = s.w; say('Watch how it is done');
    if (demo.back !== null) { if (w.t > demo.back) { s.rewindTo(Math.max(demo.back, w.t - 9)); return; } demo.back = null; rewinding = false; trail = []; Sound.reverse(false); }
    while (demo.i < q.length && !(typeof q[demo.i][0] === 'number')) { const e = q[demo.i++]; if (e === 's') { s.swap(); face(); Sound.meow(s.active); const c = s.w.cats[s.active]; ring(c.x, c.y - 0.4); } else if (e[0] === 'a') s.active = e[1]; else { demo.back = e[1]; rewinding = true; Sound.reverse(true); Sound.fx('rewind'); $('globe').classList.add('on'); return; } }
    $('globe').classList.remove('on');
    if (demo.i >= q.length) { if (++demo.done > 60) handBack(); return; }
    const e = q[demo.i]; const eb = s.lv.flipped ? Sim.mirrorBits(e[0]) : e[0]; paint(eb); s.tick(eb); events(s.w); if (++demo.n >= e[1]) { demo.n = 0; demo.i++; }
  }
  const again = plain => play(room, plain, special);
  // Watching costs nothing: the room is put back exactly as it was.
  function handBack() { const k = demo && demo.keep; if (!k) return again(); again(); s = k.s; spent = k.spent; rec = k.rec; falls = k.falls; sawPlate = k.sawPlate; seenAt = k.seenAt; frozen = s.w.t > 0; over = 0; still_ = [0, 0]; face(); hint = null; advise(); }
  function show_me() { const f = falls, keep = s.w.t && !s.w.won ? { s, spent, rec, falls, sawPlate, seenAt } : null; again(true); falls = f; demo = { keep, q: DEMOS[room], i: 0, n: 0, back: null, done: 0 }; document.body.classList.add('demo'); }
  let last = 0, acc = 0;
  function frame(now) { requestAnimationFrame(frame); acc = Math.min(0.1, acc + (now - last) / 1000 || 0); last = now; while (acc >= 1 / 60) { acc -= 1 / 60; rise++; tick(); } draw(); }

  // ---------------------------------------------------------------- drawing
  const inks = () => { const n = got(), c = Art.YARN.slice(0, 13).filter((_, i) => save.yarn[i] || (s && !special && mode === 'play' && i === room && s.w.yarn)); return [c.length ? c : ['#e2342d'], Math.max(n, c.length)]; };
  function snow(k = 1) { x.setTransform(V.d, 0, 0, V.d, 0, 0); x.fillStyle = '#fff'; for (const f of flakes) { x.globalAlpha = (0.25 + f.z * 0.5) * k; const r = f.z * V.u * 0.055; x.beginPath(); x.arc(f.x * V.w, f.y * V.h, r, 0, 7); x.fill(); } x.globalAlpha = 1; }
  function draw() {
    const d = V.d; x.setTransform(d, 0, 0, d, 0, 0);
    if (mode === 'build') { x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(still, 0, 0); const k = V.u * d; x.setTransform(k, 0, 0, k, V.ox * d, V.oy * d); toys.drawBuild(x, time); } else if (mode === 'play' || mode === 'card') { drawPlay(); snow(0.7); } else { drawPoster(); snow(); }
  }
  let rise = 99; // ticks since the curtain began to go up
  const shut = () => ending > 12 ? Art.ease(Math.min(1, (ending - 12) / 30)) : 1 - Art.ease(Math.min(1, rise / 46));
  function drawPlay() {
    const d = V.d, k = V.u * d, w = s.w; x.setTransform(1, 0, 0, 1, 0, 0);
    if (!flat) {
      if (!calm) look += (Art.clamp((w.cats[s.active].x - 5) / 5, -1, 1) - look) * 0.045; const at = SLIDE.map(v => Math.round(look * v * k)), key = at.join();
      if (key !== slid) { const g = set.getContext('2d', { alpha: false }), X = Math.floor(V.ox * d) - 1, Y = Math.floor(V.oy * d) - 1, Z = Math.ceil(10 * k) + 3; if (slid === null) { set.width = cv.width; set.height = cv.height; g.drawImage(still, 0, 0); } slid = key; g.save(); g.beginPath(); g.rect(X, Y, Z, Z); g.clip(); backs.forEach((b, n) => g.drawImage(b, Math.round((V.ox - 0.6 * V.u) * d) + at[n], Math.round(V.oy * d + TOP[n] * k))); g.drawImage(still, X, Y, Z, Z, X, Y, Z, Z); g.restore(); }
    }
    x.drawImage(flat ? still : set, 0, 0);
    const sx = calm ? 0 : (Math.random() - 0.5) * shake, sy = calm ? 0 : (Math.random() - 0.5) * shake;
    x.setTransform(k, 0, 0, k, (V.ox + sx * V.u) * d, (V.oy + sy * V.u) * d); x.save(); x.beginPath(); x.rect(0, 0, 10, 10); x.clip();
    const [cols, n] = inks();
    Art.drawRoom(x, w, skin(), time, { cats: g => {
      const gh = mode === 'play' && !w.won ? ghostAt() : null; if (gh) { Art.drawCat(g, gh, time, { alpha: 0.32 }); g.font = '700 0.3px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffe27a'; g.globalAlpha = 0.85; g.fillText('best', gh.x, gh.y - 1.25); g.globalAlpha = 1; }
      if (rewinding) trail.forEach((t, i) => t.forEach(c => { if (c && c.st !== 'out') Art.drawCat(g, c, time, { alpha: 0.07 + i * 0.03 }); }));
      if (!save.plain) for (const c of w.cats) if (c && !w.lost && ['ground', 'air', 'leap', 'sit', 'swat'].includes(c.st)) Art.shadow(g, w, c.x, c.y);
      for (const id of [1 - s.active, s.active]) {
        const c = w.cats[id]; if (!c) continue; if (c.st === 'out' && c.tm > 22) continue;
        const tr = s.tracks[id], act = id === s.active;
        if (!act && !rewinding) { g.fillStyle = id ? '#ffd28a' : '#eef4ff'; for (let q = 12; q < 110; q += 9) { const f = tr[w.t + q]; if (!f || f.idle || f.st === 'out') break; g.globalAlpha = 0.75 * (1 - q / 115); Art.circle(g, f.x, f.y - 0.12, 0.06); g.fill(); } g.globalAlpha = 1; }
        const near = close > 20 && c.st === 'ground', o = { sitting: (near || still_[id] > 200 || (!act && c.idle > 12)) && !s.lv.mirror, still: still_[id], near, light: Art.lightAt(w, skin(), c), squash: squash[id], scarf: n ? cols : null, alpha: c.st === 'dead' ? Math.max(0, 1 - c.tm / 40) : c.st === 'out' ? 1 - c.tm / 22 : 1, scale: c.st === 'out' ? 1 - c.tm / 60 : 1 };
        if (c.echo) { g.globalAlpha = 0.35; const q = g.createRadialGradient(c.x, c.y - 0.45, 0.1, c.x, c.y - 0.45, 1); q.addColorStop(0, '#dcecff'); q.addColorStop(1, 'rgba(220,236,255,0)'); g.fillStyle = q; g.fillRect(c.x - 1, c.y - 1.45, 2, 2); g.globalAlpha = 1; o.alpha *= 0.82; if (Math.random() < 0.3 && !frozen && !calm) parts.push({ x: c.x - c.face * 0.3, y: c.y - Math.random() * 0.8, vx: 0, vy: 0.2, g: 0.3, t: 0, life: 0.6, col: '#eaf4ff', sz: 0.05 }); }
        const neck = [c.x + c.face * 0.2, c.y - 0.55], sc = scarves[id]; if (n) { g.globalAlpha = o.alpha; sc.draw(g, cols); g.globalAlpha = 1; }
        const [ax, ay] = Art.drawCat(g, near ? { ...c, face: Math.sign(w.cats[1 - id].x - c.x) } : c, time, o); if (n) sc.step(ax, ay, 2 + Math.min(11, n) * 2, calm ? 0 : Math.sin(time * 3 + id) * 0.0012);
        if (act && w.cats[1 - id] && !s.lv.mirror && !w.lost && !w.won) { const y = c.y - 1.42 + Math.sin(time * 4) * 0.05; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(c.x - 0.13, y); g.lineTo(c.x + 0.13, y); g.lineTo(c.x, y + 0.16); g.closePath(); g.stroke(); g.fill(); }
        const door = act && (s.lv.objs.doors || []).find(q => Math.abs(q.c + 0.5 - c.x) < 0.65 && Math.abs(fy(q.r) - c.y) < 0.05); if (door && c.st === 'ground') { g.font = '700 0.42px "Grenze Gotisch",serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 0.09; g.strokeText('▲', door.c + 0.5, fy(door.r) - 1.68); g.fillText('▲', door.c + 0.5, fy(door.r) - 1.68); }
      } } });
    for (const q of parts) { const a = 1 - q.t / q.life; x.globalAlpha = a; if (q.ring) { x.strokeStyle = q.col; x.lineWidth = 0.07 * a; Art.circle(x, q.x, q.y, 0.3 + (1 - a) * 1.1); x.stroke(); } else { x.fillStyle = q.col; if (q.heart) Art.heart(x, q.x, q.y, q.sz); else { Art.circle(x, q.x, q.y, q.sz); x.fill(); } } } x.globalAlpha = 1;
    if (rewinding || (frozen && w.t > 0) || w.lost) { // the room becomes the inside of a snow globe
      const g = x.createRadialGradient(5, 5, 3.4, 5, 5, 7.2), a = rewinding ? 1 : 0.55; g.addColorStop(0, `rgba(160,205,255,${0.1 * a})`); g.addColorStop(0.55, `rgba(130,180,255,${0.26 * a})`); g.addColorStop(1, `rgba(10,20,70,${0.85 * a})`); x.fillStyle = g; x.fillRect(0, 0, 10, 10); x.globalAlpha = 0.6 * a; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 0.14; x.beginPath(); x.arc(5, 5, 4.65, 3.5, 4.2); x.stroke(); x.beginPath(); x.arc(5, 5, 4.65, 4.35, 4.45); x.stroke(); x.globalAlpha = 1;
    }
    if (special && special.dark && !w.won) { // tonight, each cat carries a small light
      const k2 = 32, c = lamp || (lamp = document.createElement('canvas')); c.width = c.height = 320; const g = c.getContext('2d'); g.scale(k2, k2); g.fillStyle = 'rgba(4,5,18,.94)'; g.fillRect(0, 0, 10, 10); g.globalCompositeOperation = 'destination-out';
      const glow = (a, b, r) => { const q = g.createRadialGradient(a, b, r * 0.3, a, b, r); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 10, 10); };
      for (const q of w.cats) if (q && q.st !== 'out') glow(q.x, q.y - 0.5, 2.7 + Math.sin(time * 5 + q.id) * 0.06); for (const q of s.lv.objs.doors) glow(q.c + 0.5, fy(q.r) - 0.7, 1); x.drawImage(c, 0, 0, 10, 10);
    }
    const q = shut(); if (calm) { if (q > 0.01) { x.globalAlpha = q; x.fillStyle = Art.act(skin()).ink; x.fillRect(0, 0, 10, 10); x.globalAlpha = 1; } } else Art.curtain(x, q); x.restore(); if (!(special && special.steady)) tape();
  }
  function tape() { // both cats' recorded lives, and where we are in them
    const w = s.w, y = 10.42, E = end(), W = 9.6; let lane = 0;
    for (const id of [0, 1]) { if (!w.cats[id]) continue; const tr = s.tracks[id], yy = y + lane++ * 0.13; x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(0.2, yy, W, 0.08); x.fillStyle = id ? '#f0a63c' : '#e8eef7'; const q = 8; for (let t = 0, a = -1; t <= tr.length + q; t += q) { const on = tr[t] && !tr[t].idle; if (on && a < 0) a = t; if (!on && a >= 0) { x.fillRect(0.2 + a / E * W, yy, (Math.min(t, tr.length) - a) / E * W, 0.08); a = -1; } } }
    const px = 0.2 + w.t / E * W; x.fillStyle = '#fff'; Art.circle(x, px, y + 0.1, 0.13); x.fill(); x.fillStyle = '#d92b2b'; Art.circle(x, px, y + 0.1, 0.08); x.fill();
  }
  let lamp; const fake = { x: 5, r: 3, st: 'none', anger: 0, sniffs: 0 };
  function drawPoster() { // title, story and ending share one stage set
    const { w, h, d } = V, u = Math.max(w / 10, h / 17), A = Art.act(mode === 'end' ? 11 : mode === 'map' ? 4 : scene === 4 ? 11 : mode === 'box' ? 13 : 0), X0 = -w / 2 / u, H = h / u; x.setTransform(u * d, 0, 0, u * d, w / 2 * d, 0);
    const T = V.tall, W = w / u; Art.sky(x, A, X0, 0, W, H, 9, T ? [0, H * 0.43, 3.1] : [W * 0.13, H * 0.36, H * 0.33]); x.fillStyle = A.sky[0]; x.globalAlpha = 0.45; Art.skyline(x, 21, X0, -X0, H - (T ? 3.2 : 1.6), T ? 2.4 : 2); x.globalAlpha = 1;
    if (mode === 'title' || (mode === 'story' && (scene === 1 || scene === 3))) {
      fake.x = 5 + Math.sin(time * 0.3) * 6; const im = Art.img.pair, cx = T ? 0 : W * 0.3;
      if (mode === 'title') { x.save(); const k = T ? 0.86 : H * 0.095; x.translate(T ? 0 : W * 0.13, H * (T ? 0.285 : 0.1)); x.scale(k, k); x.translate(-5, 0); Art.yuleCat(x, fake, time, A); x.restore(); }
      const tale = mode === 'story', low = tale ? (T ? 5.3 : 2.1) : 0; x.fillStyle = A.ink; hills(X0, W, H, tale ? low + 0.3 : T ? 2.6 : 1.7);
      if (im && im.width) { const ih = tale ? (T ? H * 0.4 : H * 0.5) : T ? Math.min(7.4, H * 0.44) : H * 0.7, iw = ih * im.width / im.height, y = H - (tale ? low : T ? 2.1 : 0.5) - ih + Math.sin(time * 1.1) * 0.02; cut(x, im, (tale ? 0 : cx) - iw / 2, y, iw, ih); }
      if (!tale) { x.fillStyle = Art.CREAM; bank(X0, W, H, T ? 2.0 : 0.9); } else { x.fillStyle = A.ink; x.fillRect(X0, H - low - 0.15, W, low + 1); }
    } else if (mode === 'story' || mode === 'end') {
      const k = T ? 1.06 : H * 0.13; x.save(); x.translate(0, H * (T ? 0.26 : 0.08)); x.scale(k, k); x.translate(-5, 0); fake.x = 5 + Math.sin(time * 0.5) * 5; fake.sniffs = mode === 'end' ? 3 : 0; fake.hat = mode === 'end' && scene > 1 ? 0 : 1; Art.yuleCat(x, fake, time, A);
      if (mode === 'end' && scene > 0) { const c = inks()[0], n = c.length; x.lineCap = 'butt'; for (const [lw, cream] of [[0.95, 1], [0.8, 0]]) for (let i = 0; i < 24; i++) { x.strokeStyle = cream ? Art.CREAM : c[i % n]; x.lineWidth = lw; x.beginPath(); const p = t => [5 - 3.1 + t * 6.2, 4.1 + Math.sin(t * Math.PI) * 0.75], a = p(i / 24), b = p((i + 1.08) / 24); x.moveTo(...a); x.lineTo(...b); x.stroke(); } for (const [lw, cream] of [[0.95, 1], [0.8, 0]]) for (let i = 0; i < 8; i++) { x.strokeStyle = cream ? Art.CREAM : c[i % n]; x.lineWidth = lw; x.beginPath(); const p = t => [6.6 + Math.sin(time + t * 3) * 0.12 * t, 4.6 + t * 2.4], a = p(i / 8), b = p((i + 1.08) / 8); x.moveTo(...a); x.lineTo(...b); x.stroke(); } }
      x.restore(); fake.sniffs = 0; fake.hat = 1; x.fillStyle = A.ink; hills(X0, W, H, T ? 4.6 : 2.2);
      if (mode === 'end') for (const id of scene === 2 || mode === 'end' && $('panel').className === 'last' ? [0, 1, 2] : [0, 1]) if (id === 2) Art.poop(x, 0, H - (T ? 5.9 : 2.5), T ? 0.62 : 0.4, time + 1); else Art.drawCat(x, { id, x: (id ? 1 : -1) * (T ? 1.6 : 3.4), y: H - (T ? 5.2 : 2.6), vx: 0, vy: 0, st: 'ground', face: id ? -1 : 1, tm: 0, ph: 0 }, time, { sitting: true, scale: T ? 1.5 : 1.1 });
    } else { x.fillStyle = A.ink; hills(X0, W, H, 2.4); }
  }
  const hills = (a, W, H, k, g = x) => { g.beginPath(); g.moveTo(a, H); g.lineTo(a, H - k); g.quadraticCurveTo(a + W * 0.25, H - k - 0.9, a + W * 0.5, H - k - 0.3); g.quadraticCurveTo(a + W * 0.8, H - k + 0.4, a + W, H - k - 0.6); g.lineTo(a + W, H); g.fill(); for (let i = 0; i < 7; i++) Art.fir(g, a + W * (i + 0.3) / 7, H - k + 0.2, 1.1 + (i * 7 % 5) * 0.25); };
  const bank = (a, W, H, k, g = x) => { g.beginPath(); g.moveTo(a, H); g.lineTo(a, H - k * 0.7); g.quadraticCurveTo(a + W * 0.3, H - k * 1.5, a + W * 0.6, H - k); g.quadraticCurveTo(a + W * 0.85, H - k * 0.6, a + W, H - k); g.lineTo(a + W, H); g.fill(); };
  let pairCut; function cut(ctx, im, a, b, w, h) { if (!pairCut) { const p = 60, c = pairCut = document.createElement('canvas'), m = document.createElement('canvas'); c.width = m.width = im.width + 2 * p; c.height = m.height = im.height + 2 * p; const g = m.getContext('2d'); g.drawImage(im, p, p); g.globalCompositeOperation = 'source-in'; g.fillStyle = Art.CREAM; g.fillRect(0, 0, m.width, m.height); const q = c.getContext('2d'); for (let i = 0; i < 24; i++) q.drawImage(m, Math.cos(i / 24 * 6.283) * 11, Math.sin(i / 24 * 6.283) * 11); q.drawImage(im, p, p); const W = im.width, H = im.height; Art.tiara(q, p + W * 0.712, p + H * 0.1, W * 0.14, 0.02, '#e2243c', Art.GOLD); Art.tiara(q, p + W * 0.615, p + H * 0.298, W * 0.13, -0.3, '#2f7fe0', Art.SILVER); } const k = w / im.width, p = 60 * k; ctx.drawImage(pairCut, a - p, b - p, w + 2 * p, h + 2 * p); }

  // ---------------------------------------------------------------- screens
  const mmss = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  function show(m, html) { mode = m; const o = $('panel'); o.className = m; o.innerHTML = html; document.body.dataset.mode = m; const f = o.querySelector('button.go'); if (f && byKey) f.focus({ preventScroll: true }); }
  const on = (id, f) => $(id).addEventListener('click', () => { Sound.init(); f(); });
  const CROWN = '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M2 16 1 4l6 5 5-8 5 8 6-5-1 12z"/></svg>', SETS = [['gentle', 'Gentle: slower dangers, no clock'], ['music', 'Music'], ['fx', 'Sound effects'], ['left', 'Left-handed'], ['buzz', 'Vibration'], ['big', 'Bigger buttons'], ['clear', 'Clearer view'], ['plain', 'Simpler graphics'], ['ghost', 'Race my best']];
  function title() {
    scene = 0; s = null; const started = save.seen;
    show('title', `<div class="head"><h1>The Princesses<br>of Stroud<small>The Quest for the Golden Poop</small></h1></div><div class="foot"><button class="go" id="b1">${!started ? 'Begin' : save.open >= 12 ? 'Open the clock' : 'Continue, hour ' + NUM[Math.min(11, save.open)]}</button>${started ? `<div class="trio">${save.open < 12 ? '<button id="b2">The clock</button>' : ''}<button id="b3">Tonight’s room</button><button id="b4">Toy box</button></div>` : ''}</div>`);
    Sound.play(0); on('b1', () => !started ? story(1) : save.open >= 12 ? map() : play(save.open)); if ($('b2')) on('b2', map); if ($('b3')) { on('b3', toys.tonight); on('b4', toys.box); }
  }
  const STORY = ['', 'The princesses Luna and Moon are known at home as the poops. The greatest honour in the house is the Golden Poop, given every Christmas Eve to the best poop of the year.', 'But in Iceland they tell of the Yule Cat, as big as a house, who comes for anyone given no new clothes. This year he came to Stroud, where every yard of scarlet cloth had gone to the toy soldiers.', 'So nobody had made anything for Luna and Moon. They are cats. They had not noticed.', 'At eleven o’clock he took the Golden Poop, put it on as a hat, and swallowed the last hour of Christmas Eve, clock and all. So they climbed in after it.'];
  function story(i) { scene = i; Sound.play(i === 4 ? 3 : 0); Sound.fx(i === 4 ? 'bell' : 'plate'); show('story', `<p>${STORY[i]}</p><button class="go" id="b1">${i < 4 ? 'Go on' : 'Climb in'}</button>`); on('b1', () => i < 4 ? story(i + 1) : (save.seen = 1, store(), play(0))); }
  function map() {
    demo = null; document.body.classList.remove('demo'); scene = 0; special = null; const n = Math.min(save.open, 11), all = total(), vals = LEVELS.map((l, i) => i).slice(13), far = save.open > 3;
    show('map', `<h2>The clock</h2><p>${mmss(save.clock)} to midnight. ${got()} of 11 balls of yarn, ${all} of ${LEVELS.length * 3} crowns.${save.yarn.slice(13).some(Boolean) ? ` ${save.yarn.slice(13).filter(Boolean).length} of 5 little golden poops.` : ''}</p><div class="vals"><h3>${far ? 'Boxing Day: the five valleys' : 'The five valleys open after hour IV'}</h3>${vals.map(i => `<button class="val" data-i="${i}" ${far ? '' : 'disabled'} style="background-image:url(img/m${i + 1}.jpg)" aria-label="${LEVELS[i].valley}, ${LEVELS[i].name}, ${crowns(i).filter(Boolean).length} of 3 crowns"><i>${CROWN.repeat(crowns(i).filter(Boolean).length)}</i></button>`).join('')}</div><div class="clock">${NUM.slice(0, 12).map((r, i) => { const a = (i + 1) / 12 * Math.PI * 2, k = 40, done = i < save.open; return `<button class="win${done ? ' done' : i === save.open ? ' now' : ''}" data-i="${i}" ${i > save.open ? 'disabled' : ''} style="left:${50 + Math.sin(a) * k}%;top:${50 - Math.cos(a) * k}%${done ? `;background-image:url(img/m${i + 1}.jpg)` : ''}" aria-label="Hour ${r}, ${LEVELS[i].name}, ${crowns(i).filter(Boolean).length} of 3 crowns"><b>${r}</b><i>${CROWN.repeat(crowns(i).filter(Boolean).length)}</i></button>`; }).join('')}<span class="hand h" style="transform:rotate(${(n + 1) * 30}deg)"></span><span class="hand m" style="transform:rotate(${-(save.clock / HOUR) * 360}deg)"></span></div><div class="row"><button id="b1">Back</button>${save.open >= 12 ? `<button class="go" id="b3">The thirteenth hour</button>` : ''}<button id="b4">Toy box</button>${save.open ? '<button id="b2">Start over</button>' : ''}</div>`);
    Sound.play(1); on('b1', title); on('b4', toys.box); if ($('b3')) on('b3', () => play(12)); document.querySelectorAll('.win,.val').forEach(b => b.addEventListener('click', () => { Sound.init(); play(+b.dataset.i); }));
    if ($('b2')) { let sure = 0; on('b2', () => { if (!sure++) { $('b2').textContent = 'Tap again to erase everything'; return; } Object.assign(save, { clock: HOUR, open: 0, yarn: [], best: [], extra: 0, seen: 0, hats: [0, 0] }); ghosts = {}; try { localStorage.removeItem(GK); } catch (e) { /* fine */ } dress(); store(); title(); }); }
  }
  function play(i, plain, sp = null) {
    if (i !== room || sp !== special) falls = 0; if (mode !== 'play' || i !== room || sp !== special) { rise = 0; look = 0; } special = sp; rec = []; const lv = sp ? sp.lv : LEVELS[i]; demo = null; scrub = null; stale = false; close = 0; still_ = [0, 0]; document.body.classList.remove('demo'); $('globe').classList.remove('on'); room = i; s = new Session(lv, !plain && save.gentle); spent = 0; over = 0; ending = 0; frozen = false; rewinding = false; sawPlate = false; calmT = 0; seenAt = new Set(); paused = false; pend = 0; parts = []; trail = []; touch.clear(); scarves = [new Art.Scarf(), new Art.Scarf()]; show('play', ''); $('num').textContent = sp ? '' : NUM[i] || ''; $('rname').textContent = sp ? sp.name : lv.valley && lv.valley.toLowerCase() !== lv.name.toLowerCase() ? lv.valley + ': ' + lv.name : lv.name;
    document.documentElement.style.setProperty('--ink', Art.act(skin()).ink); document.documentElement.style.setProperty('--wall', Art.act(skin()).wall); face(); paint(); layout(); hint = null; advise(); Sound.play(skin() > 12 ? 4 : i === 11 ? 3 : Math.floor(i / 4) % 3); Sound.reverse(false); Sound.meow(s.active);
  }
  function cleared() {
    if (special) return toys.done(special, s, spent, s.w.yarn); keepBest(); const before = total(), y = s.w.yarn, bonus = room === 12 || room === LEVELS.length - 1; if (y) save.yarn[room] = 1; save.best[room] = Math.min(save.best[room] || 1e9, spent); if (room < 13) save.open = Math.max(save.open, room + 1); store(); say(''); const hat = Art.HATS.find(h => h.need > before && h.need <= total());
    show('card', `<div class="polaroid"><img src="img/m${room + 1}.jpg" alt="${LEVELS[room].memory}"><p>${LEVELS[room].memory}</p></div><div class="crowns">${[['Home', true], [(room > 12 ? 'Golden poop' : 'Yarn') + (y ? '' : ' missed'), y], [`${mmss(spent)}, goal ${mmss(LEVELS[room].par)}`, spent <= LEVELS[room].par]].map(([t, on]) => `<span class="${on ? 'won' : ''}">${CROWN}${t}</span>`).join('')}</div>${hat ? `<p class="got">New in the toy box: ${hat.name}</p>` : ''}<div class="row"><button id="b2">Play again</button><button class="go" id="b1">${bonus ? 'Back to the clock' : room > 12 ? 'Next valley' : 'Hour ' + NUM[room + 1]}</button></div>`);
    Sound.fx('bell'); on('b1', () => bonus ? map() : play(room + 1)); on('b2', () => again());
  }
  function finale() {
    keepBest(); save.best[11] = Math.min(save.best[11] || 1e9, spent); save.open = 12; store(); say(''); const n = got(), left = save.clock;
    const T = ['Nobody had ever given him anything. That was the whole trouble with the Yule Cat.', n ? `So Luna and Moon gave him the scarf. It was good Stroud wool, with ${n} stripe${n > 1 ? 's' : ''}${n < 11 ? ', and he did not mind about the missing ones' : ', one for every hour they had climbed'}.` : 'They had no yarn to give him. So they sat with him instead, which turned out to be the present. (Though he would look well in a scarf.)', 'He purred, and all the bells rang, and out came the last hour of Christmas Eve. Then he took off his hat and gave it back. On the bottom it says: best poop. Both of them.'];
    const go = i => { if (i === 3) { Sound.play(2); show('last', `<div class="polaroid big"><img src="img/m12.jpg" alt="Luna and Moon asleep in two round green beds, side by side"><p>And everyone slept.</p></div><p class="got">${mmss(left)} left on the clock${save.extra ? `, with ${save.extra * 10} borrowed minutes` : ''}. ${n} of 11 balls of yarn.</p><h2>Merry Christmas from Stroud</h2><div class="row"><button class="go" id="b1">Make a postcard</button><button id="b2">Open the clock</button></div>`); mode = 'end'; scene = 1; on('b2', map); return on('b1', postcard); }
      scene = i; show('end', `<p>${T[i]}</p><button class="go" id="b1">Go on</button>`); Sound.fx(i === 2 ? 'bell' : 'purr'); on('b1', () => go(i + 1)); };
    Sound.play(2); go(0);
  }
  async function postcard() {
    try { await Promise.all(['700 90px "Grenze Gotisch"', '700 40px "Alegreya Sans"'].map(f => document.fonts.load(f))); } catch (e) { /* the fallback will do */ }
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), A = Art.act(0), all = total(); g.scale(108, 108);
    Art.sky(g, A, 0, 0, 10, 12.5, 9, [5, 5.6, 2.9]); g.fillStyle = A.sky[0]; g.globalAlpha = 0.55; Art.skyline(g, 21, 0, 10, 10.2, 2.4); g.globalAlpha = 1; g.fillStyle = A.ink; hills(0, 10, 12.5, 2.4, g); const im = Art.img.pair, h = 7.2, w = h * im.width / im.height; cut(g, im, 5 - w / 2, 3.55, w, h); Art.poop(g, 1.9, 4.6, 0.62, 1); g.fillStyle = Art.CREAM; bank(0, 10, 12.5, 1.9, g);
    const r = Art.rng(5); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.3 + r() * 0.6; Art.circle(g, r() * 10, r() * 11, 0.02 + r() * 0.045); g.fill(); } g.globalAlpha = 1;
    g.textAlign = 'center'; g.fillStyle = Art.CREAM; g.font = '700 1.12px "Grenze Gotisch",Georgia,serif'; g.fillText('The Princesses', 5, 1.5); g.fillText('of Stroud', 5, 2.55); g.fillStyle = A.ink; g.font = '700 .6px "Grenze Gotisch",Georgia,serif'; g.fillText('Merry Christmas from Luna and Moon', 5, 11.55); g.font = '700 .34px "Alegreya Sans",sans-serif'; g.fillText(`${mmss(save.clock)} to midnight, ${got()} balls of yarn, ${all} crowns`, 5, 12.08);
    g.strokeStyle = Art.CREAM; g.lineWidth = 0.3; g.strokeRect(0.15, 0.15, 9.7, 12.2);
    show('last', `<img class="postcard" src="${c.toDataURL('image/jpeg', 0.88)}" alt="A postcard of Luna and Moon in tiaras, above the mills of Stroud"><p class="got">Press and hold the picture to save it.</p><div class="row"><button class="go" id="b1">Back to the clock</button></div>`); on('b1', map);
  }
  function midnight() { paused = true; save.clock = 600; save.extra++; store(); Sound.fx('bell'); overlay('<h2>Twelve strokes</h2><p>The hour is gone. The snow globe has ten minutes left in it, and lets you have them.</p><div class="row"><button class="go" id="b1">Take them</button></div>'); on('b1', resume); }
  function overlay(h) { const o = $('panel'); o.className = 'pause'; o.innerHTML = '<div class="sheet">' + h + '</div>'; const b = o.querySelector('.go'); if (b && byKey) b.focus({ preventScroll: true }); }
  function resume() { if (stale) return again(); paused = false; $('panel').className = 'play'; $('panel').innerHTML = ''; }
  function pause() {
    if (rewinding) globe(false); paused = true; store(); touch.clear(); paint();
    overlay(`<h2>${special ? special.name : LEVELS[room].name}</h2><dl><dt>◀ ▶</dt><dd>Hold to run. Tap for one careful step.</dd><dt>▲</dt><dd>Leap, climb the ledge above, enter a door.</dd><dt>▼</dt><dd>Sit. At an edge, climb down. With an arrow, creep.</dd><dt>Paw</dt><dd>Swat, parry, knock things off ledges.</dd><dt>Globe</dt><dd>Hold to rewind. Or drag the tape under the room. The other cat’s past plays back beside you.</dd></dl><p class="keys">Keyboard: arrows, X paw, Z rewind, C swap.</p><div class="row"><button class="go" id="b1">Keep playing</button>${special && special.kind === 'custom' ? '' : '<button id="b5">Show me how</button>'}<button id="b2">Restart room</button><button id="b6">Take a photo</button><button id="b7">Settings</button><button id="b3">${special ? 'Leave' : 'The clock'}</button></div>`);
    on('b1', resume); on('b2', () => again()); on('b3', () => { paused = false; if (special) { const sp = special; special = null; sp.leave(); } else map(); }); if ($('b5')) on('b5', show_me); on('b6', photo);
    on('b7', () => { overlay('<h2>Settings</h2>' + setsHTML() + '<div class="row"><button class="go" id="b1">Done</button></div>'); bindSets(); on('b1', pause); });
  }
  const setsHTML = () => `<div class="sets">${SETS.map(([k, t]) => `<button role="switch" aria-checked="${!!save[k]}" data-k="${k}">${t}</button>`).join('')}</div>`;
  function bindSets() {
    document.querySelectorAll('.sets button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k; save[k] = save[k] ? 0 : 1; b.setAttribute('aria-checked', !!save[k]); store(); if (k === 'gentle') stale = !stale; layout(); Sound.levels(save.music, save.fx); }));
  }
  function photo() { // the paused moment, framed
    draw(); const k = V.d, a = V.u * 0.22, S0 = (V.u * 10 + 2 * a) * k, c = document.createElement('canvas'); c.width = 1080; c.height = 1250; const g = c.getContext('2d'); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 1080, 1250); g.imageSmoothingQuality = 'high'; g.drawImage(cv, (V.ox - a) * k, (V.oy - a) * k, S0, S0, 50, 50, 980, 980);
    const who = [0, 1].filter(q => s.w.cats[q] && s.w.cats[q].st !== 'out').map(q => NAME[q]).join(' and ') || 'Nobody'; g.fillStyle = '#2b1016'; g.textAlign = 'center'; g.font = '700 62px "Grenze Gotisch",Georgia,serif'; g.fillText(who, 540, 1118, 980); g.font = '500 36px "Alegreya Sans",sans-serif'; g.fillText((special ? special.name : LEVELS[room].name) + ', Christmas ' + new Date().getFullYear(), 540, 1180, 980);
    overlay(`<img class="postcard" src="${c.toDataURL('image/jpeg', 0.9)}" alt="Photo of the room"><p>Press and hold the picture to save it.</p><div class="row"><button class="go" id="b1">Back</button></div>`); on('b1', pause);
  }
  // A game controller, if there is one: stick or d-pad, A leap, X or B paw, Y swap, shoulders rewind, Start pause.
  let was = 0, padOn = false;
  function pad() {
    let p = null; try { p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean); } catch (e) { /* not allowed here */ }
    if (!p) { if (padOn) { padOn = false; was = 0; touch.delete('pad'); paint(); } return; } padOn = true;
    const b = i => p.buttons[i] && p.buttons[i].pressed, ax = p.axes[0] || 0, ay = p.axes[1] || 0, now = (b(14) || ax < -0.45 ? 1 : 0) | (b(15) || ax > 0.45 ? 2 : 0) | (b(13) || ay > 0.6 ? 8 : 0) | (b(12) || b(0) ? 4 : 0) | (b(2) || b(1) ? 16 : 0) | (b(3) ? 32 : 0) | (b(4) || b(5) || b(6) || b(7) ? 64 : 0) | (b(9) ? 128 : 0), hit = now & ~was, off = was & ~now; if (hit) byKey = true; was = now;
    if (mode === 'play' && !paused) { if (demo) { if (hit & 4) handBack(); return; } if ((now & 31) !== (touch.get('pad') || 0)) { pend |= hit & 31; touch.set('pad', now & 31); paint(); } if (hit & 32) swap(); if (hit & 64) globe(true); if (off & 64) globe(false); if (hit & 128) pause(); return; }
    touch.delete('pad'); if (!hit) return; if (paused && hit & 128) return resume();
    const all = [...$('panel').querySelectorAll('button:not(:disabled)')], i = all.indexOf(document.activeElement); if (hit & 4) (i < 0 ? $('panel').querySelector('.go') || all[0] : all[i])?.click(); else if (hit & 11 && all.length) all[(i + (hit & 1 ? -1 : 1) + all.length) % all.length].focus();
  }
  const dress = () => { tidy(); [0, 1].forEach(k => Art.dress(k, save.hats[k])); };
  const toys = Toybox({ $, on, show, save, store, crowns, total, got, title, map, play, postcard, mmss, dress, has, setsHTML, bindSets, paintStill, layout, CROWN, get V() { return V; }, get mode() { return mode; } });
  $('menu').addEventListener('click', () => paused ? resume() : mode === 'play' && pause());
  setInterval(() => { if (mode === 'play') { $('time').textContent = special ? Math.floor(spent / 60) + ':' + String(Math.floor(spent % 60)).padStart(2, '0') : mmss(save.clock); $('mini').style.transform = `rotate(${-(save.clock / HOUR) * 360}deg)`; } }, 250); setInterval(store, 5000);

  $('stop').addEventListener('click', handBack);
  if (save.mute) { save.music = save.fx = 0; save.mute = false; } Sound.levels(save.music, save.fx); layout(); Art.load().then(() => { dress(); title(); requestAnimationFrame(frame); $('boot').remove(); });
  self.__game = { play, map, get s() { return s; }, get mode() { return mode; }, get special() { return special; }, get ghosts() { return ghosts; }, toys, dress, photo, again, save, cleared, finale, globe, swap, pause, title, story, show_me, postcard, cut: (g, ...a) => cut(g, Art.img.pair, ...a) }; // for tests
  if (self === top && 'serviceWorker' in navigator && !/claude/.test(location.hostname)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); navigator.serviceWorker.register('sw.js').catch(() => {}); }
})();
