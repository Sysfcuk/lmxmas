// art.js: a backlit paper theatre. Black cut paper in front of tinted light, after Lotte Reiniger's
// "Prince Achmed" (1926), with two cats cut out of real photographs. Everything is drawn in room units.
(function (root) {
  const S = root.Sim, { fy, at } = S, TAU = Math.PI * 2;
  const ACTS = [
    { sky: ['#5c0f2e', '#c2352b', '#ff9f3f', '#ffd98a'], ink: '#26060f', wall: '#3a0a1a', rim: '#ffd9a0' },
    { sky: ['#053437', '#12705f', '#5fb884', '#f2e3a0'], ink: '#02181a', wall: '#06282a', rim: '#d8f5cf' },
    { sky: ['#2a1056', '#8d2a72', '#f0665f', '#ffc79a'], ink: '#13051f', wall: '#210a35', rim: '#ffd0c8' },
    { sky: ['#070d2b', '#1b2f74', '#4d74c4', '#dbe9ff'], ink: '#04050f', wall: '#0a0f2a', rim: '#dbe9ff' },
    { sky: ['#2c5a80', '#7fb0c4', '#f6c9a4', '#fff1cf'], ink: '#0e2233', wall: '#16344a', rim: '#e6f3ff' }];    // Boxing Day, early
  const heart = (x, a, b, r) => { x.beginPath(); x.moveTo(a, b + r); x.bezierCurveTo(a - r * 1.7, b - r * 0.2, a - r * 0.8, b - r * 1.3, a, b - r * 0.4); x.bezierCurveTo(a + r * 0.8, b - r * 1.3, a + r * 1.7, b - r * 0.2, a, b + r); x.fill(); };
  const act = i => ACTS[i > 12 ? 4 : i >= 11 ? 3 : Math.floor(i / 4)];
  const YARN = ['#f04d3e', '#ffb52e', '#3fb68b', '#f7efe0', '#ff7fa0', '#4fa3e0', '#f58433', '#9ad05a', '#b57be0', '#ffd95e', '#e8384f', '#ffffff', '#ffc93c', '#7cc6e8', '#d3202f', '#f2dcae', '#6fae5c', '#c79be8'];
  const opt = { clear: 0, plain: 0 }, hats = [0, 0];
  const LINK = { a: '#ffd23f', b: '#ff6f8f', c: '#7fe3c4', d: '#9db7ff', k: '#ffd23f' };
  const CREAM = '#fff3dc';
  const FUR = [{ base: '#aaa49d', dark: '#211e1d', paw: '#cfc6b8', img: 'fur-luna', head: 'luna-front', hs: 0.74 }, { base: '#c58a49', dark: '#24120a', paw: '#d9a566', img: 'fur-moon', head: 'moon-side', hs: 0.76 }];
  const img = {}, heads = [];
  const load = () => Promise.all(['luna-front', 'moon-side', 'fur-luna', 'fur-moon', 'pair'].map(n => new Promise(res => {
    const i = new Image(); i.onload = i.onerror = () => { img[n] = i; res(); }; i.src = 'img/' + n + '.webp'; }))).then(() => FUR.forEach((f, k) => dress(k, hats[k])));
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // Where the eyes are in each photograph (centre, radii, tilt, and where to borrow fur for the lid), and the ear that twitches.
  const LOOK = [{ eyes: [[0.21, 0.585, 0.092, 0.072, 0, 0.02, -0.15], [0.662, 0.555, 0.115, 0.078, -0.1, 0, -0.16]], ear: [[0.61, 0.33], [1, 0.4], 0.8, 0.37, 0.13] },
    { eyes: [[0.4, 0.562, 0.088, 0.066, -0.35, 0.03, -0.13], [0.105, 0.635, 0.042, 0.052, 0.2, 0.09, -0.06]], ear: [[0.575, 0.3], [1, 0.41], 0.78, 0.36, 0.12] }];
  function expression(im, id, shut, ear) { // the same photograph, blinking or listening
    const w = im.width, h = im.height, c = sheet(w, h), x = c.getContext('2d'), L = LOOK[id]; x.drawImage(im, 0, 0);
    if (ear) { const [[a, b], [e, f], px, py, turn] = L.ear, cut = (g, up) => { g.beginPath(); g.moveTo(a * w, (b - up) * h); g.lineTo(e * w, (f - up) * h); g.lineTo(w, 0); g.lineTo(a * w + (id ? 0 : 0.12 * w), 0); g.closePath(); };
      const q = sheet(w, h), g = q.getContext('2d'); cut(g, 0); g.clip(); g.drawImage(im, 0, 0); x.save(); cut(x, 0.05); x.clip(); x.clearRect(0, 0, w, h); x.restore(); x.save(); x.translate(px * w, py * h); x.rotate(turn); x.scale(1, 0.95); x.drawImage(q, -px * w, -py * h); x.restore(); }
    if (shut === 1) for (const [a, b, rx, ry, t, dx, dy] of L.eyes) { const q = sheet(w, h), g = q.getContext('2d'); g.drawImage(im, -dx * w, -dy * h); g.globalCompositeOperation = 'destination-in'; g.translate(a * w, b * h); g.rotate(t); g.scale(rx * w * 1.32, ry * h * 1.32); const m = g.createRadialGradient(0, 0, 0.66, 0, 0, 1); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(-20, -20, 40, 40); x.globalCompositeOperation = 'source-atop'; x.drawImage(q, 0, 0); x.globalCompositeOperation = 'source-over'; }
    if (shut) for (const [a, b, rx, ry, t, dx, dy] of L.eyes) { x.save(); x.translate(a * w, b * h); x.rotate(t); if (shut < 1) { x.save(); x.beginPath(); x.ellipse(0, 0, rx * w, ry * h, 0, 0, TAU); x.clip(); x.beginPath(); x.rect(-w, -h, 2 * w, h - ry * h * 0.05); x.clip(); x.rotate(-t); x.drawImage(im, -(a + dx) * w, -(b + dy) * h); x.rotate(t); const g = x.createLinearGradient(0, -ry * h, 0, ry * h); g.addColorStop(0, 'rgba(20,10,5,.28)'); g.addColorStop(0.5, 'rgba(20,10,5,0)'); x.fillStyle = g; x.fillRect(-w, -h, 2 * w, 2 * h); x.restore(); }
      x.strokeStyle = '#1c120e'; x.lineCap = 'round'; x.lineWidth = w * 0.02; x.beginPath(); if (shut < 1) { x.moveTo(-rx * w, 0); x.lineTo(rx * w, 0); } else { x.moveTo(-rx * w * 0.92, ry * h * 0.12); x.quadraticCurveTo(0, ry * h * 1.25, rx * w * 0.92, ry * h * 0.12); } x.stroke(); x.restore(); }
    return c;
  }
  const lit = {};
  const dress = (k, hat) => { hats[k] = hat; const im = img[FUR[k].head]; if (!im || !im.width) return; heads[k] = bakeHead(im, k, hat); heads[k].half = bakeHead(expression(im, k, 0.5), k, hat); heads[k].shut = bakeHead(expression(im, k, 1), k, hat); heads[k].ear = bakeHead(expression(im, k, 0, 1), k, hat); }, portrait = (k, hat) => bakeHead(img[FUR[k].head], k, hat);
  function bakeHead(im, id, hat = 0) { // the cream edge left by the scissors
    const h = 220, w = Math.round(im.width / im.height * h) || h, p = 24, c = document.createElement('canvas'), m = document.createElement('canvas');
    c.width = m.width = w + p * 2; c.height = m.height = h + p * 2;
    const g = m.getContext('2d'); g.drawImage(im, p, p, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = CREAM; g.fillRect(0, 0, m.width, m.height);
    const x = c.getContext('2d'); for (let a = 0; a < 20; a++) x.drawImage(m, Math.cos(a / 20 * TAU) * 9, Math.sin(a / 20 * TAU) * 9);
    x.drawImage(im, p, p, w, h); if (hat) { x.save(); x.translate(p + w * (id ? 0.45 : 0.47), p + h * 0.34); x.rotate(id ? -0.12 : -0.04); const k = w * (id ? 0.6 : 0.56); x.scale(k, k); x.lineJoin = x.lineCap = 'round'; HATS[hat].draw(x); x.restore(); } else id ? tiara(x, p + w * 0.45, p + h * 0.33, w * 0.5, -0.12, '#e2243c', GOLD) : tiara(x, p + w * 0.47, p + h * 0.33, w * 0.42, -0.04, '#2f7fe0', SILVER); return c;
  }
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
  const circle = (x, a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, TAU); };

  // a soft round light, painted once for each colour
  const glows = {}; function glow(x, a, b, r, col, k = 1, ry = r) {
    let c = glows[col]; if (!c) { c = glows[col] = sheet(64, 64); const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, col); q.addColorStop(0.35, col + '8c'); q.addColorStop(0.7, col + '26'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
    const A = x.globalAlpha; x.globalAlpha = A * k; x.drawImage(c, a - r, b - ry, 2 * r, 2 * ry); x.globalAlpha = A;
  }
  const shine = (x, ...a) => { if (opt.plain) return; const m = x.globalCompositeOperation; x.globalCompositeOperation = 'screen'; glow(x, ...a); x.globalCompositeOperation = m; };
  // fibres and flecks, so everything that is meant to be paper looks like it
  let fibre; function grain(g, k) {
    if (opt.plain) return; if (!fibre) { fibre = sheet(256, 256); const f = fibre.getContext('2d'), r = rng(77); for (let i = 0; i < 5200; i++) { f.fillStyle = r() < 0.5 ? `rgba(255,240,215,${0.05 + r() * 0.13})` : `rgba(0,0,0,${0.05 + r() * 0.16})`; f.fillRect(Math.floor(r() * 256), Math.floor(r() * 256), 1 + r() * 1.6, 1 + r() * 1.6); }
      f.lineWidth = 0.8; for (let i = 0; i < 240; i++) { const a = r() * 256, b = r() * 256, t = r() * TAU, l = 5 + r() * 13; f.strokeStyle = r() < 0.6 ? 'rgba(255,240,215,.13)' : 'rgba(0,0,0,.16)'; f.beginPath(); f.moveTo(a, b); f.quadraticCurveTo(a + Math.cos(t + 0.5) * l / 2, b + Math.sin(t + 0.5) * l / 2, a + Math.cos(t) * l, b + Math.sin(t) * l); f.stroke(); } }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = k; g.fillStyle = g.createPattern(fibre, 'repeat'); g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
  }
  // The edge of the face that catches the light, for each colour of light and each side it can come from
  function litHead(k, col, side) {
    const key = k + col + side; if (lit[key]) return lit[key]; const im = img[FUR[k].head], h = 220, p = 24, w = Math.round(im.width / im.height * h), c = sheet(w + p * 2, h + p * 2), g = c.getContext('2d');
    g.drawImage(im, p, p, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(5px)'; g.drawImage(im, p - side * 15, p + 8, w, h); return lit[key] = c;
  }

  // ------------------------------------------------------------------ cats
  const floorBelow = (w, a, b) => { if (a < 0 || a >= 10) return null; for (let q = 0; q < 5; q++) if (fy(q) >= b - 0.08) { const ch = at(w, Math.floor(a), q); if (ch === '#') return null; if (ch !== ' ') return fy(q); } return null; };
  function shadow(x, w, a, b, size = 1) { // on whatever floor is underneath, and never past the edge of it
    const f = floorBelow(w, a, b); if (f === null) return; const d = f - b, k = clamp(1 - d / 3.2, 0, 1); if (!k) return; const W = 0.68 * size * (0.55 + 0.45 * k), solid = c => floorBelow(w, c, f) === f;
    const l = solid(a - W) ? a - W : Math.max(a - W, Math.floor(a)), e = solid(a + W) ? a + W : Math.min(a + W, Math.floor(a) + 1); x.save(); x.beginPath(); x.rect(l, f - 0.14, e - l, 0.34); x.clip(); glow(x, a, f + 0.015, W, '#0a0410', 0.85 * k, 0.15); x.restore();
  }
  const moonOf = i => { const r = rng(i * 977 + 13); return [2 + r() * 6, 2 + r() * 1.6, i === 11 ? 0.01 : 0.9 + r() * 0.5]; };
  // what light falls on a cat standing here: moonlight from one side, lamplight from the nearest door
  function lightAt(w, i, c) {
    if (opt.plain || opt.clear) return null; const m = moonOf(i), side = clamp((m[0] - c.x) / 1.6, -1, 1); let warm = 0, ws = 1;
    for (const d of w.lv.objs.doors || []) { const k = clamp(1.25 - Math.hypot(d.c + 0.5 - c.x, fy(d.r) - c.y) / 2.4, 0, 1); if (k > warm) { warm = k; ws = d.c + 0.5 > c.x ? 1 : -1; } }
    return { col: act(i).rim, side, warm, ws, k: i === 11 ? 0.5 : 0.8 };
  }
  // blinking, slow blinks between friends, and an ear that turns to listen
  function mood(c, time, o) {
    if (c.st === 'dead') return 'shut'; const t = time + c.id * 2.3, n = Math.floor(t / 3.7), q = t - n * 3.7, z = (n * 7 + c.id * 3) % 5;
    if (o.sitting && z < 3) { const k = q - 0.8; if (k > 0 && k < 1.5) return k < 0.16 || k > 1.3 ? 'half' : 'shut'; }
    const b = q < 0.17 ? q : z === 1 && q > 0.32 && q < 0.49 ? q - 0.32 : -1; if (b >= 0) return b < 0.04 || b > 0.13 ? 'half' : 'shut';
    return z % 2 === 0 && ((q > 2.1 && q < 2.2) || (q > 2.32 && q < 2.4)) ? 'ear' : '';
  }
  function pose(c, time, sitting, still = 0, near = 0) {
    const o = { hip: [-0.3, -0.4], sh: [0.22, -0.44], hr: 0.2, sr: 0.17, head: [0.46, -0.72], ha: 0, paws: [[-0.36, 0], [-0.24, 0], [0.2, 0], [0.32, 0]], tail: [[-0.62, -0.5], [-0.74, -0.86], [-0.62, -1.02]], belly: 0.02 };
    const br = Math.sin(time * 2.4 + c.id) * 0.008, v = Math.abs(c.vx);
    if (c.st === 'ground' && v > 0.4) {
      const run = clamp((v - 1.9) / 2.2, 0, 1), th = c.ph * TAU / lerp(0.75, 1.7, run), st = lerp(0.13, 0.36, run), up = lerp(0.07, 0.17, run);
      const ex = Math.cos(th) * 0.09 * run, bob = Math.sin(th) * 0.045 * run;
      o.hip = [-0.3 - ex, -0.38 - bob]; o.sh = [0.22 + ex, -0.4 + bob]; o.head = [0.48 + ex, -0.66 + bob * 0.6];
      const paw = (bx, ph) => [bx + Math.cos(th + ph) * st, Math.min(0, -Math.sin(th + ph) * up)];
      o.paws = run > 0.3 ? [paw(-0.3, 3.0), paw(-0.26, 3.5), paw(0.24, 0), paw(0.28, 0.5)] : [paw(-0.34, 3.14), paw(-0.28, 0), paw(0.2, 1.57), paw(0.27, 4.7)];
      o.tail = [[-0.62 - ex, -0.46], [-0.92, -0.52 + Math.sin(th) * 0.06], [-1.12, -0.66 + Math.sin(th + 1) * 0.12]];
      if (c.stalk) { o.hip[1] = -0.3; o.sh[1] = -0.27; o.head = [0.5, -0.4]; o.tail = [[-0.6, -0.24], [-0.85, -0.2], [-1.05, -0.26 + Math.sin(time * 9) * 0.06]]; }
    } else if (c.st === 'sit') {
      const k = ease(clamp(c.tm / 10, 0, 1)); o.loaf = k;
      o.hip = [-0.2, lerp(-0.4, -0.23, k) + br]; o.sh = [0.2, lerp(-0.44, -0.22, k) + br]; o.hr = 0.23; o.sr = 0.21; o.head = [0.34, lerp(-0.72, -0.53, k) + br]; o.paws = [];
      o.tail = [[-0.55, -0.05], [-0.3, 0.0], [0.1, -0.05]];
    } else if (sitting && c.st === 'ground') {
      o.hip = [-0.12, -0.24]; o.sh = [0.06, -0.48 + br]; o.hr = 0.25; o.sr = 0.17; o.head = [0.14, -0.83 + br]; o.paws = [[0.02, 0], [0.06, 0], [0.12, 0], [0.2, 0]];
      o.tail = [[-0.46, -0.04], [-0.66, -0.12], [-0.72, -0.3 + Math.sin(time * 1.7 + c.id * 2) * 0.08]];
      const q = (still + c.id * 170) % 460, k = ease(clamp(Math.min(q - 280, 440 - q) / 14, 0, 1)); // now and then, a wash
      if (near) { o.head[0] += 0.07; o.ha = 0.16 + Math.sin(time * 3) * 0.03; } else if (k) { const l = Math.sin(time * 9) * 0.05 * k; o.paws[3] = [lerp(0.2, 0.32, k), lerp(0, -0.62, k) + l]; o.head[1] += 0.05 * k; o.ha = (0.22 + l) * k; }
    } else if (c.st === 'air' || c.st === 'leap') {
      const u = clamp(c.vy / 6, -1, 1), a = c.st === 'leap' ? -1.05 : u * 0.42, ca = Math.cos(a), sa = Math.sin(a), rot = (x, y) => [x * ca - y * sa, -0.42 + x * sa + y * ca];
      o.hip = rot(-0.34, 0); o.sh = rot(0.28, 0); o.head = rot(0.52, -0.22);
      o.paws = u < 0.15 || c.st === 'leap' ? [rot(-0.68, 0.24), rot(-0.6, 0.32), rot(0.62, 0.16), rot(0.56, 0.26)] : [rot(-0.34, 0.42), rot(-0.24, 0.42), rot(0.5, 0.34), rot(0.4, 0.4)];
      o.tail = [rot(-0.62, -0.02), rot(-0.9, 0.02 - u * 0.2), rot(-1.12, -0.12 - u * 0.4)];
    } else if (c.st === 'hang' || c.st === 'climb') {
      const k = c.st === 'climb' ? ease(clamp(c.tm / 17, 0, 1)) : 0, sw = Math.sin(time * 3) * 0.04 * (1 - k), top = -0.92;
      o.hip = [lerp(-0.06 + sw, -0.3, k), lerp(-0.12, -0.34, k)]; o.sh = [lerp(0.0, 0.22, k), lerp(-0.56, -0.4, k)]; o.head = [lerp(0.02, 0.46, k), lerp(-0.88, -0.68, k)];
      o.paws = [[lerp(-0.1 + sw * 2, -0.34, k), lerp(0.26, 0, k)], [lerp(0.04 + sw, -0.2, k), lerp(0.24, 0, k)], [0.3, lerp(top, 0, k)], [0.38, lerp(top, 0, k)]];
      o.tail = [[-0.2 + sw, 0.1], [-0.22 + sw * 3, 0.36], [-0.1 + sw * 5, 0.52]];
    } else if (c.st === 'swat') {
      const k = clamp(c.tm / 6, 0, 1), b = clamp((c.tm - 9) / 8, 0, 1), r = Math.sin(k * Math.PI / 2) * (1 - b);
      o.hip = [-0.24, -0.34]; o.sh = [0.16, -0.5]; o.head = [0.34, -0.8]; o.paws[2] = [0.16, 0]; o.paws[3] = [0.3 + 0.62 * r, -0.05 - 0.62 * Math.sin(k * Math.PI * 0.8) * (1 - b)]; o.claw = r;
    } else if (c.st === 'dead') { o.hip = [-0.26, -0.2]; o.sh = [0.2, -0.18]; o.head = [0.5, -0.24]; o.ha = 0.5; o.paws = [[-0.1, -0.02], [0, -0.02], [0.4, -0.02], [0.5, -0.02]]; o.tail = [[-0.5, -0.05], [-0.7, -0.02], [-0.9, -0.05]]; }
    else { o.sh[1] += br; o.head[1] += br * 1.5; o.tail[2][0] += Math.sin(time * 2 + c.id) * 0.08; }
    return o;
  }
  function bodyPath(x, o) {
    const [hx, hy] = o.hip, [sx, sy] = o.sh, a = Math.atan2(sy - hy, sx - hx), n = [Math.sin(a), -Math.cos(a)], mx = (hx + sx) / 2, my = (hy + sy) / 2;
    x.beginPath(); x.arc(sx, sy, o.sr, a - Math.PI / 2, a + Math.PI / 2);
    x.quadraticCurveTo(mx - n[0] * (o.hr - 0.03), my - n[1] * (o.hr - 0.03), hx - n[0] * o.hr, hy - n[1] * o.hr);
    x.arc(hx, hy, o.hr, a + Math.PI / 2, a + Math.PI * 1.5);
    x.quadraticCurveTo(mx + n[0] * (o.hr + 0.02), my + n[1] * (o.hr + 0.02), sx + n[0] * o.sr, sy + n[1] * o.sr); x.closePath(); return a;
  }
  function drawCat(x, c, time, opt = {}) {
    const f = FUR[c.id], o = pose(c, time, opt.sitting, opt.still, opt.near), legs = [];
    o.paws.forEach((p, i) => { const j = i < 2 ? o.hip : o.sh, jx = j[0] + (i < 2 ? 0.0 : 0.04), jy = j[1] + 0.06, mx = (jx + p[0]) / 2 + (i < 2 ? -0.08 : 0.03), my = (jy + p[1]) / 2; legs.push([jx, jy, mx, my, p[0], p[1] - 0.045]); });
    const leg = l => { x.beginPath(); x.moveTo(l[0], l[1]); x.quadraticCurveTo(l[2], l[3], l[4], l[5]); x.lineTo(l[4] + 0.045, l[5]); };
    const tail = () => { x.beginPath(); x.moveTo(o.hip[0] - o.hr * 0.7, o.hip[1] - 0.02); x.bezierCurveTo(...o.tail[0], ...o.tail[1], ...o.tail[2]); };
    x.save(); x.translate(c.x, c.y); const sq = opt.squash || 0; x.scale(c.face * (opt.scale || 1) * (1 + sq), (opt.scale || 1) * (1 - sq)); x.globalAlpha *= opt.alpha ?? 1; x.lineCap = 'round'; x.lineJoin = 'round';
    // the cut edge, all pieces at once, so the cat reads as one piece of paper
    x.strokeStyle = CREAM; x.lineWidth = 0.18; legs.forEach(l => { leg(l); x.stroke(); }); x.lineWidth = 0.17; tail(); x.stroke();
    bodyPath(x, o); x.lineWidth = 0.09; x.stroke();
    const limb = l => { leg(l); x.strokeStyle = f.base; x.lineWidth = 0.105; x.stroke(); x.save(); x.setLineDash([0.035, 0.05]); x.lineDashOffset = -0.12; x.lineCap = 'butt'; x.strokeStyle = f.dark; x.globalAlpha *= 0.7; x.lineWidth = 0.1; x.stroke(); x.restore(); circle(x, l[4] + 0.03, l[5], 0.055); x.fillStyle = f.paw; x.fill(); };
    if (legs.length) { limb(legs[0]); limb(legs[2]); }
    tail(); x.strokeStyle = f.base; x.lineWidth = 0.1; x.stroke(); x.save(); x.setLineDash([0.075, 0.075]); x.lineCap = 'butt'; x.strokeStyle = f.dark; x.stroke(); x.restore();
    circle(x, o.tail[2][0], o.tail[2][1], 0.05); x.fillStyle = f.dark; x.fill();
    x.save(); const a = bodyPath(x, o); x.fillStyle = f.base; x.fill(); x.clip(); x.translate((o.hip[0] + o.sh[0]) / 2, (o.hip[1] + o.sh[1]) / 2); x.rotate(a);
    if (img[f.img].width) x.drawImage(img[f.img], -0.62, -0.31, 1.24, 0.62);
    const g = x.createLinearGradient(0, -0.25, 0, 0.25); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,5,0,.45)'); x.fillStyle = g; x.fillRect(-0.7, -0.35, 1.4, 0.7);
    const Lt = opt.light; if (Lt) { x.rotate(-a); const edge = (col, s, k) => { if (k < 0.04) return; const q = x.createLinearGradient(0.5 * s * c.face, -0.42, -0.2 * s * c.face, 0.16); q.addColorStop(0, col); q.addColorStop(0.55, col + '59'); q.addColorStop(1, col + '00'); x.save(); x.globalAlpha *= k * 0.75; x.fillStyle = q; x.fillRect(-0.75, -0.6, 1.5, 0.75); x.restore(); }; edge(Lt.col, Lt.side || 1, Lt.k * 0.6); edge('#ffb84a', Lt.ws, Lt.warm * 0.8); } x.restore();
    if (legs.length) { limb(legs[1]); limb(legs[3]); if (o.claw > 0.4) { x.strokeStyle = '#fff'; x.lineWidth = 0.025; for (let i = -1; i < 2; i++) { x.beginPath(); x.moveTo(legs[3][4] + 0.08, legs[3][5] + i * 0.035); x.lineTo(legs[3][4] + 0.16, legs[3][5] + 0.03 + i * 0.045); x.stroke(); } } }
    if (opt.scarf) { x.strokeStyle = CREAM; x.lineWidth = 0.17; x.beginPath(); const nx = (o.sh[0] + o.head[0]) / 2, ny = (o.sh[1] + o.head[1]) / 2 + 0.05; x.moveTo(nx - 0.12, ny - 0.02); x.quadraticCurveTo(nx, ny + 0.1, nx + 0.13, ny + 0.03); x.stroke(); x.strokeStyle = opt.scarf[0]; x.lineWidth = 0.12; x.stroke(); }
    const face = heads[c.id], h = face && (face[mood(c, time, opt)] || face); if (h) { const hh = f.hs * 1.2, hw = hh * h.width / h.height; x.translate(o.head[0], o.head[1]); x.rotate(o.ha + clamp((c.vy || 0) * 0.03, -0.2, 0.2) * (c.st === 'air' ? 1 : 0)); x.scale(-1, 1); x.drawImage(h, -hw / 2, -hh * 0.56, hw, hh);
      if (Lt) { const A = x.globalAlpha, edge = (col, s, k) => { if (k < 0.04) return; x.globalAlpha = A * k; x.drawImage(litHead(c.id, col, s * c.face > 0 ? -1 : 1), -hw / 2, -hh * 0.56, hw, hh); }; edge(Lt.col, 1, Lt.k * (0.5 + Lt.side / 2)); edge(Lt.col, -1, Lt.k * (0.5 - Lt.side / 2)); edge('#ffb84a', Lt.ws, Lt.warm); x.globalAlpha = A; } }
    x.restore();
    return [c.x + c.face * ((o.sh[0] + o.head[0]) / 2 - 0.1), c.y + (o.sh[1] + o.head[1]) / 2 + 0.03];
  }
  // a knitted scarf that grows one stripe with every ball of yarn
  class Scarf {
    constructor() { this.p = []; }
    step(ax, ay, n, wind) {
      const p = this.p; while (p.length < n) { const l = p[p.length - 1] || { x: ax, y: ay }; p.push({ x: l.x, y: l.y, ox: l.x, oy: l.y }); } p.length = n; if (!n) return;
      if (Math.abs(p[0].x - ax) + Math.abs(p[0].y - ay) > 2) p.forEach(q => { q.x = q.ox = ax; q.y = q.oy = ay; });
      for (const q of p) { const vx = (q.x - q.ox) * 0.9, vy = (q.y - q.oy) * 0.9; q.ox = q.x; q.oy = q.y; q.x += vx + wind; q.y += vy + 0.0045; }
      for (let k = 0; k < 4; k++) { p[0].x = ax; p[0].y = ay; for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4, e = (d - 0.115) / d; b.x -= dx * e; b.y -= dy * e; } }
    }
    draw(x, cols) {
      const p = this.p; if (p.length < 2) return; x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
      x.strokeStyle = CREAM; x.lineWidth = 0.17; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)); x.stroke(); x.lineWidth = 0.12; x.lineCap = 'butt';
      for (let i = 1; i < p.length; i++) { x.strokeStyle = cols[Math.floor((i - 1) / 2) % cols.length]; x.beginPath(); x.moveTo(p[i - 1].x, p[i - 1].y); x.lineTo(p[i].x + (p[i].x - p[i - 1].x) * 0.15, p[i].y + (p[i].y - p[i - 1].y) * 0.15); x.stroke(); } x.restore();
    }
  }

  // ------------------------------------------------------------------ scenery
  const fir = (x, a, b, h) => { x.beginPath(); x.moveTo(a, b - h); for (let i = 1; i <= 4; i++) { const w = h * 0.1 * i + 0.05, y = b - h + h * 0.23 * i; x.lineTo(a + w, y); x.lineTo(a + w * 0.5, y - 0.02); } x.lineTo(a + h * 0.05, b - h * 0.08); x.lineTo(a + h * 0.05, b); x.lineTo(a - h * 0.05, b); x.lineTo(a - h * 0.05, b - h * 0.08); for (let i = 4; i >= 1; i--) { const w = h * 0.1 * i + 0.05, y = b - h + h * 0.23 * i; x.lineTo(a - w * 0.5, y - 0.02); x.lineTo(a - w, y); } x.closePath(); x.fill(); };
  const dome = (x, a, b, w, h) => { x.beginPath(); x.moveTo(a - w * 0.4, b); x.bezierCurveTo(a - w * 0.75, b - h * 0.45, a - w * 0.12, b - h * 0.6, a, b - h); x.bezierCurveTo(a + w * 0.12, b - h * 0.6, a + w * 0.75, b - h * 0.45, a + w * 0.4, b); x.closePath(); x.fill(); };
  const star8 = (x, a, b, r, k = 0.62) => { x.beginPath(); for (let i = 0; i < 16; i++) { const q = i % 2 ? r * k : r, t = i / 16 * TAU - Math.PI / 2; x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.closePath(); };
  const star5 = (x, a, b, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.42 : r, t = i / 10 * TAU - Math.PI / 2; x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.closePath(); };
  const ogee = (x, a, b, w, h) => { x.beginPath(); x.moveTo(a - w / 2, b); x.lineTo(a - w / 2, b - h * 0.55); x.bezierCurveTo(a - w / 2, b - h * 0.85, a - w * 0.08, b - h * 0.85, a, b - h); x.bezierCurveTo(a + w * 0.08, b - h * 0.85, a + w / 2, b - h * 0.85, a + w / 2, b - h * 0.55); x.lineTo(a + w / 2, b); x.closePath(); };
  function skyline(x, seed, x0, x1, base, k, lamps) { // Stroud: wool mills with tall chimneys, gabled Cotswold roofs, a spire, and the hills of the five valleys
    const r = rng(seed), ink = x.fillStyle, a0 = x.globalAlpha; x.globalAlpha = a0 * 0.55; x.beginPath(); x.moveTo(x0, base); for (let a = x0, i = 0; a <= x1 + 2.6; a += 2.6, i++) x.quadraticCurveTo(a + 1.3, base - k * (1.5 + r() * 0.9), a + 2.6, base - k * (0.75 + r() * 0.3)); x.lineTo(x1 + 5, base); x.closePath(); x.fill(); x.globalAlpha = a0;
    const win = (a, b, w, h) => { x.save(); x.fillStyle = '#ffd98a'; x.globalAlpha = a0 * 0.75; x.fillRect(a, b, w, h); if (lamps) shine(x, a + w / 2, b + h / 2, 0.3, '#ffc860', 0.8); x.restore(); };
    for (let a = x0; a < x1;) {
      const t = r(), w = 0.7 + r() * 0.5;
      if (t < 0.34) { fir(x, a + w / 2, base, k * (0.9 + r() * 0.9)); a += w * 0.75; }
      else if (t < 0.52) { // a mill
        const W = 1.9 + r() * 0.7, H = k * (0.75 + r() * 0.3), cx = a + W + 0.18, ch = H * 1.75; x.fillRect(a, base - H, W, H); x.beginPath(); x.moveTo(a - 0.05, base - H); x.lineTo(a + 0.25, base - H - 0.22 * k); x.lineTo(a + W - 0.25, base - H - 0.22 * k); x.lineTo(a + W + 0.05, base - H); x.fill();
        x.beginPath(); x.moveTo(cx - 0.13, base); x.lineTo(cx - 0.075, base - ch); x.lineTo(cx + 0.075, base - ch); x.lineTo(cx + 0.13, base); x.fill(); x.fillRect(cx - 0.11, base - ch, 0.22, 0.07); x.save(); x.globalAlpha = a0 * 0.3; for (let i = 0; i < 4; i++) { circle(x, cx + 0.14 + i * 0.2, base - ch - 0.12 - i * 0.13, 0.08 + i * 0.045); x.fill(); } x.restore();
        const n = Math.floor(W / 0.27), m = Math.max(2, Math.floor(H / 0.36)); for (let i = 0; i < n; i++) for (let q = 0; q < m; q++) if (r() < 0.55) win(a + 0.1 + i * (W - 0.1) / n, base - H + 0.12 + q * (H - 0.1) / m, 0.1, 0.15); a += W + 0.45;
      } else if (t < 0.6) { const H = k * 0.7; x.fillRect(a, base - H, 0.5, H); x.beginPath(); x.moveTo(a - 0.04, base - H); x.lineTo(a + 0.25, base - H * 2.7); x.lineTo(a + 0.54, base - H); x.fill(); x.fillRect(a + 0.5, base - H * 0.6, 0.8, H * 0.6); star5(x, a + 0.25, base - H * 2.75, 0.09); x.fill(); a += 1.4; }
      else { const H = k * (0.4 + r() * 0.35); x.fillRect(a, base - H, w, H); x.beginPath(); x.moveTo(a - 0.07, base - H); x.lineTo(a + w / 2, base - H - w * 0.62); x.lineTo(a + w + 0.07, base - H); x.fill(); x.fillRect(a + w * 0.7, base - H - w * 0.58, 0.14, w * 0.4); win(a + w / 2 - 0.05, base - H - w * 0.2, 0.1, 0.14); if (r() < 0.8) { win(a + w * 0.2, base - H * 0.75, 0.13, 0.17); win(a + w * 0.65, base - H * 0.75, 0.13, 0.17); } a += w * 0.96; }
    } x.fillStyle = ink; x.globalAlpha = a0;
  }
  // tiaras. They are princesses, after all.
  function tiara(x, a, b, w, tilt, gem, metal) {
    x.save(); x.translate(a, b); x.rotate(tilt); x.scale(w, w); x.beginPath(); x.moveTo(-0.5, 0.1); x.lineTo(-0.52, -0.14); x.quadraticCurveTo(-0.36, -0.05, -0.3, -0.3); x.quadraticCurveTo(-0.16, -0.1, 0, -0.56); x.quadraticCurveTo(0.16, -0.1, 0.3, -0.3); x.quadraticCurveTo(0.36, -0.05, 0.52, -0.14); x.lineTo(0.5, 0.1); x.quadraticCurveTo(0, -0.03, -0.5, 0.1); x.closePath();
    x.lineJoin = 'round'; x.strokeStyle = CREAM; x.lineWidth = 0.14; x.stroke(); const g = x.createLinearGradient(0, -0.5, 0, 0.1); g.addColorStop(0, metal[0]); g.addColorStop(1, metal[1]); x.fillStyle = g; x.fill(); x.strokeStyle = metal[2]; x.lineWidth = 0.03; x.stroke();
    for (const [p, q, r] of [[0, -0.2, 0.1], [-0.3, -0.1, 0.06], [0.3, -0.1, 0.06], [0, -0.56, 0.06], [-0.3, -0.31, 0.045], [0.3, -0.31, 0.045]]) { circle(x, p, q, r); x.fillStyle = gem; x.fill(); circle(x, p - r * 0.3, q - r * 0.3, r * 0.35); x.fillStyle = '#fff'; x.fill(); } x.restore();
  }
  // The Golden Poop. Three soft coils, a curl on top, and a face, because it is loved.
  function poop(x, a, b, r, time = 0) {
    x.save(); x.translate(a, b); x.scale(r, r); x.lineJoin = x.lineCap = 'round'; const path = () => { x.beginPath(); x.moveTo(-0.8, 0.9); x.bezierCurveTo(-1.25, 0.85, -1.2, 0.2, -0.75, 0.22); x.bezierCurveTo(-1, -0.1, -0.75, -0.42, -0.42, -0.38); x.bezierCurveTo(-0.6, -0.85, -0.05, -0.8, 0.02, -1.2); x.bezierCurveTo(0.42, -0.95, 0.55, -0.65, 0.4, -0.38); x.bezierCurveTo(0.78, -0.42, 1, -0.1, 0.75, 0.22); x.bezierCurveTo(1.2, 0.2, 1.25, 0.85, 0.8, 0.9); x.closePath(); };
    path(); x.strokeStyle = CREAM; x.lineWidth = 0.34; x.stroke(); const g = x.createLinearGradient(-0.6, -1.1, 0.6, 0.9); g.addColorStop(0, '#fff2b0'); g.addColorStop(0.4, '#ffc93c'); g.addColorStop(1, '#c47a10'); x.fillStyle = g; x.fill(); x.strokeStyle = '#8a5208'; x.lineWidth = 0.07; x.stroke();
    x.strokeStyle = 'rgba(138,82,8,.6)'; x.beginPath(); x.moveTo(-0.72, 0.24); x.quadraticCurveTo(0, 0.5, 0.5, 0.24); x.moveTo(-0.4, -0.37); x.quadraticCurveTo(0, -0.18, 0.26, -0.36); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 0.1; x.beginPath(); x.moveTo(-0.62, -0.08); x.lineTo(-0.5, -0.2); x.moveTo(-0.88, 0.5); x.lineTo(-0.8, 0.42); x.stroke();
    for (const f of [-0.27, 0.27]) { circle(x, f, 0.06, 0.1); x.fillStyle = '#4a2a05'; x.fill(); circle(x, f - 0.03, 0.02, 0.035); x.fillStyle = '#fff'; x.fill(); } x.strokeStyle = '#4a2a05'; x.lineWidth = 0.07; x.beginPath(); x.arc(0, 0.54, 0.2, 0.3, Math.PI - 0.3); x.stroke();
    if (time) for (let i = 0; i < 3; i++) { const k = Math.max(0, Math.sin(time * 2.2 + i * 2.1)); x.fillStyle = '#fffbe0'; star8(x, [-0.95, 0.9, 0.35][i], [-0.5, -0.15, -1.15][i], 0.3 * k + 0.01, 0.25); x.fill(); } x.restore();
  }
  // The wardrobe. Each hat is drawn about one unit wide, sitting on y = 0. Crowns won in the rooms open it up.
  const cutout = (x, col, path) => { x.beginPath(); path(x); x.closePath(); x.strokeStyle = CREAM; x.lineWidth = 0.13; x.stroke(); x.fillStyle = col; x.fill(); }, ball = (x, a, b, r, col) => { circle(x, a, b, r); x.fillStyle = col; x.fill(); };
  const band = (x, col) => { x.strokeStyle = CREAM; x.lineWidth = 0.27; x.beginPath(); x.moveTo(-0.48, 0.02); x.quadraticCurveTo(0, -0.12, 0.48, 0.02); x.stroke(); x.strokeStyle = col; x.lineWidth = 0.18; x.stroke(); };
  const HATS = [
    { name: 'Tiara', need: 0 },
    { name: 'Father Christmas', need: 3, draw: x => { cutout(x, '#d3202f', p => { p.moveTo(-0.45, 0); p.quadraticCurveTo(-0.3, -0.85, 0.25, -0.75); p.quadraticCurveTo(0.6, -0.65, 0.66, -0.3); p.quadraticCurveTo(0.45, -0.48, 0.3, -0.42); p.quadraticCurveTo(0.42, -0.2, 0.45, 0); }); band(x, '#fff'); ball(x, 0.65, -0.27, 0.13, '#fff'); } },
    { name: 'Cracker crown', need: 6, draw: x => { cutout(x, '#7a4fd0', p => { p.moveTo(-0.5, 0.06); p.lineTo(-0.56, -0.48); p.lineTo(-0.33, -0.22); p.lineTo(-0.17, -0.56); p.lineTo(0, -0.25); p.lineTo(0.17, -0.56); p.lineTo(0.33, -0.22); p.lineTo(0.56, -0.48); p.lineTo(0.5, 0.06); p.quadraticCurveTo(0, -0.06, -0.5, 0.06); }); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 0.03; x.beginPath(); for (const a of [-0.25, 0, 0.25]) { x.moveTo(a, -0.02); x.lineTo(a, -0.2); } x.stroke(); } },
    { name: 'Elf', need: 10, draw: x => { cutout(x, '#2c8f57', p => { p.moveTo(-0.46, 0); p.quadraticCurveTo(-0.24, -0.5, 0.06, -0.95); p.quadraticCurveTo(0.3, -0.45, 0.46, 0); }); x.fillStyle = '#d3202f'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-0.5 + i * 0.2, -0.1); x.lineTo(-0.3 + i * 0.2, -0.1); x.lineTo(-0.4 + i * 0.2, 0.12); x.fill(); } ball(x, 0.06, -0.93, 0.09, '#ffc93c'); } },
    { name: 'Flat cap', need: 15, draw: x => { cutout(x, '#7d6a55', p => { p.moveTo(-0.66, 0.05); p.quadraticCurveTo(-0.5, -0.12, -0.42, -0.22); p.quadraticCurveTo(-0.1, -0.52, 0.32, -0.38); p.quadraticCurveTo(0.56, -0.28, 0.48, 0); p.quadraticCurveTo(0, -0.12, -0.66, 0.05); }); x.save(); x.clip(); x.strokeStyle = 'rgba(40,25,15,.45)'; x.lineWidth = 0.025; x.beginPath(); for (let i = -6; i < 8; i++) { x.moveTo(i * 0.12, 0.1); x.lineTo(i * 0.12 + 0.2, -0.6); x.moveTo(-0.7, i * 0.1); x.lineTo(0.7, i * 0.1 - 0.1); } x.stroke(); x.restore(); ball(x, 0.02, -0.43, 0.05, '#5a4a3a'); } },
    { name: 'Antlers', need: 21, draw: x => { for (const [c, w] of [[CREAM, 0.23], ['#8a5a32', 0.11]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (const f of [-1, 1]) { x.moveTo(f * 0.2, 0); x.quadraticCurveTo(f * 0.22, -0.4, f * 0.5, -0.78); x.moveTo(f * 0.25, -0.34); x.lineTo(f * 0.55, -0.4); x.moveTo(f * 0.35, -0.56); x.lineTo(f * 0.22, -0.8); } x.stroke(); } band(x, '#d3202f'); } },
    { name: 'Holly wreath', need: 28, draw: x => { for (const c of [CREAM, 0]) for (let i = 0; i < 9; i++) { const a = -0.48 + i * 0.12, b = -0.06 - Math.sin(i / 8 * Math.PI) * 0.12; x.save(); x.translate(a, b); x.rotate(i % 2 ? 0.7 : -0.7); x.beginPath(); x.ellipse(0, 0, 0.09, 0.19, 0, 0, TAU); if (c) { x.strokeStyle = c; x.lineWidth = 0.12; x.stroke(); } else { x.fillStyle = i % 2 ? '#1f7a4d' : '#2fa266'; x.fill(); } x.restore(); } for (const [a, b] of [[-0.3, -0.16], [-0.04, -0.2], [0.06, -0.14], [0.32, -0.15]]) ball(x, a, b, 0.06, '#e2243c'); } },
    { name: 'Stroud scarlet', need: 36, draw: x => { cutout(x, '#d3202f', p => { p.moveTo(-0.5, 0.02); p.lineTo(-0.36, -0.12); p.lineTo(-0.36, -0.72); p.quadraticCurveTo(0, -0.84, 0.36, -0.72); p.lineTo(0.36, -0.12); p.lineTo(0.5, 0.02); p.quadraticCurveTo(0, -0.1, -0.5, 0.02); }); x.fillStyle = '#ffc93c'; x.fillRect(-0.36, -0.26, 0.72, 0.09); star5(x, 0, -0.48, 0.14); x.fill(); } },
    { name: 'Moon and stars', need: 46, draw: x => { x.shadowColor = '#ffe9a0'; x.shadowBlur = 14; x.strokeStyle = '#ffd95e'; x.lineWidth = 0.08; x.beginPath(); x.ellipse(0, -0.42, 0.44, 0.13, 0, 0, TAU); x.stroke(); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + 0.3; x.fillStyle = i % 2 ? '#fff' : '#ffe27a'; star5(x, Math.cos(t) * 0.44, -0.42 + Math.sin(t) * 0.13, 0.12); x.fill(); } } },
    { name: 'Golden Poop', need: 0, quest: 1, draw: x => poop(x, 0, -0.36, 0.4) }];
  const GOLD = ['#ffe9a0', '#e79a1c', '#8a5208'], SILVER = ['#ffffff', '#b9c7dc', '#5c6b86'];
  function sky(x, A, x0, y0, w, h, seed, moonAt) {
    const g = x.createLinearGradient(0, y0, 0, y0 + h); A.sky.forEach((c, i) => g.addColorStop([0, 0.4, 0.78, 1][i], c)); x.fillStyle = g; x.fillRect(x0, y0, w, h);
    const [mx, my, mr] = moonAt, q = x.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3.4); q.addColorStop(0, 'rgba(255,240,205,.75)'); q.addColorStop(0.3, 'rgba(255,225,170,.28)'); q.addColorStop(1, 'rgba(255,220,160,0)'); x.fillStyle = q; x.fillRect(x0, y0, w, h);
    circle(x, mx, my, mr); x.fillStyle = '#fff4d8'; x.fill();
    x.globalAlpha = 0.09; x.fillStyle = A.ink; [[-.3, -.2, .22], [.25, .1, .3], [-.1, .45, .16]].forEach(([a, b, c]) => { circle(x, mx + a * mr, my + b * mr, c * mr); x.fill(); }); x.globalAlpha = 1;
    const r = rng(seed); x.fillStyle = '#fff4d8'; for (let i = 0; i < 40; i++) { x.globalAlpha = 0.25 + r() * 0.6; circle(x, x0 + r() * w, y0 + r() * h * 0.5, 0.012 + r() * 0.025); x.fill(); } x.globalAlpha = 1;
  }
  // The room is a toy theatre: sky at the back, two rows of hills, then the stage. Each is its own sheet, so they can slide.
  function paintBack(x, i, n) {
    const A = act(i); if (n === 0) { sky(x, A, -1, 0, 12, 10, i + 5, moonOf(i)); grain(x, 0.35); return; }
    x.globalAlpha = n === 1 ? 0.5 : 0.62; x.fillStyle = A.sky[2 - n]; if (n === 1) skyline(x, i * 31 + 7, -1.2, 11, 10, 2.1, 1); else skyline(x, i * 57 + 3, -1.2, 11, 10, 1.2, 1); x.globalAlpha = 1; grain(x, 0.7);
  }
  function paintRoom(x, i, lv, view, front) { // the still parts of a room, painted once. front: leave the window open
    const A = act(i), r = rng(i * 977 + 13), [vx, vy, vw, vh] = view;
    x.fillStyle = A.wall; x.fillRect(vx, vy, vw, vh);
    x.save(); x.strokeStyle = A.rim; x.lineWidth = 0.025; x.globalAlpha = 0.1; for (let a = Math.floor(vx / 1.4) - 1; a * 1.4 < vx + vw + 1; a++) for (let b = Math.floor(vy / 1.4) - 1; b * 1.4 < vy + vh + 1; b++) { star8(x, a * 1.4, b * 1.4, 0.6); x.stroke(); star8(x, a * 1.4 + 0.7, b * 1.4 + 0.7, 0.2); x.stroke(); } x.restore();
    x.save(); x.beginPath(); x.rect(0, 0, 10, 10); x.clip();
    r(); r(); if (i !== 11) r(); if (front) x.clearRect(0, 0, 10, 10); else {
    sky(x, A, 0, 0, 10, 10, i + 5, moonOf(i));
    x.fillStyle = A.sky[1]; x.globalAlpha = 0.5; skyline(x, i * 31 + 7, -0.5, 10.5, 10, 2.1); x.globalAlpha = 0.62; x.fillStyle = A.sky[0]; skyline(x, i * 57 + 3, -0.5, 10.5, 10, 1.2); x.globalAlpha = 1; }
    if (opt.clear) { x.fillStyle = A.sky[2]; x.globalAlpha = 0.72; x.fillRect(0, 0, 10, 10); x.globalAlpha = 1; }
    // window lattice, garlands and lamps
    x.strokeStyle = A.ink; x.globalAlpha = 0.2; x.lineWidth = 0.06; for (const c of [2.5, 5, 7.5]) { x.beginPath(); x.moveTo(c, 0); x.lineTo(c, 10); x.stroke(); } x.globalAlpha = 1;
    for (let q = 0; q < 5; q++) for (let c = 0; c < 10; c++) {
      const ch = lv.rows[q][c], under = q ? lv.rows[q - 1][c] : '=', y = fy(q), busy = JSON.stringify(lv.objs).includes(`"c":${c},"r":${q}`) || (lv.objs.yarn || []).join() === c + ',' + q;
      x.fillStyle = x.strokeStyle = A.ink;
      if (ch === '#') { x.fillRect(c, 2 * q - 0.02, 1, 2.04); x.save(); ogee(x, c + 0.5, 2 * q + 1.6, 0.5, 1.2); x.fillStyle = A.sky[2]; x.globalAlpha = 0.85; x.fill(); x.clip(); x.globalAlpha = 1; x.strokeStyle = A.ink; x.lineWidth = 0.05; star8(x, c + 0.5, 2 * q + 1, 0.26); x.stroke(); x.beginPath(); x.moveTo(c + 0.5, 2 * q); x.lineTo(c + 0.5, 2 * q + 2); x.moveTo(c, 2 * q + 1); x.lineTo(c + 1, 2 * q + 1); x.stroke(); x.restore(); }
      if (under === '=' && ch !== '#' && !busy && !opt.clear && r() < 0.3) { const l = 0.25 + r() * 0.35, top = 2 * q, t = r(); x.lineWidth = 0.03; x.globalAlpha = 0.85; x.beginPath(); x.moveTo(c + 0.5, top); x.lineTo(c + 0.5, top + l); x.stroke(); if (t < 0.5) { circle(x, c + 0.5, top + l + 0.13, 0.13); x.fill(); } else if (t < 0.8) { x.save(); x.translate(c + 0.5, top + l); x.beginPath(); x.moveTo(-0.08, 0); x.lineTo(0.08, 0); x.lineTo(0.08, 0.22); x.quadraticCurveTo(0.26, 0.24, 0.24, 0.36); x.lineTo(-0.02, 0.38); x.closePath(); x.fill(); x.restore(); } else { star5(x, c + 0.5, top + l + 0.13, 0.17); x.fill(); } x.globalAlpha = 1; }
      if (ch === '=' && !busy && !opt.clear && r() < 0.17) { x.globalAlpha = 0.5; fir(x, c + 0.5, y, 0.7 + r() * 0.5); x.globalAlpha = 1; }
      if (ch === '=') slab(x, c, q, A, lv, r);
    }
    if (lv.split) { x.fillStyle = A.ink; x.fillRect(4.93, 0, 0.14, 10); if (lv.mirror) { const g = x.createLinearGradient(4.7, 0, 5.3, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(4.7, 0, 0.6, 10); } else for (let a = 0.5; a < 10; a++) { star8(x, 5, a, 0.2); x.fill(); } }
    x.restore();
    // frame: scalloped paper all the way round
    x.fillStyle = A.ink; const T = 0.22; x.fillRect(-T, -T, 10 + 2 * T, T); x.fillRect(-T, 10, 10 + 2 * T, T); x.fillRect(-T, 0, T, 10); x.fillRect(10, 0, T, 10);
    for (let a = 0.25; a < 10; a += 0.5) { circle(x, a, 0, 0.12); x.fill(); circle(x, a, -T, 0.2); x.fill(); circle(x, a, 10 + T, 0.2); x.fill(); circle(x, -T, a, 0.2); x.fill(); circle(x, 10 + T, a, 0.2); x.fill(); }
    if (front) grain(x, 0.6);
  }
  // just the solid floors and walls, for the builder's icons
  function paintTiles(x, i, lv) { const A = act(i), r = rng(5); for (let q = 0; q < 5; q++) for (let c = 0; c < 10; c++) { if (lv.rows[q][c] === '=') slab(x, c, q, A, lv, r); if (lv.rows[q][c] === '#') { x.fillStyle = A.ink; x.fillRect(c, 2 * q, 1, 2); ogee(x, c + 0.5, 2 * q + 1.6, 0.5, 1.2); x.fillStyle = A.sky[2]; x.fill(); } } }
  const same = (lv, c, q) => { const k = c < 0 || c > 9 ? '=' : lv.rows[q][c]; return k !== ' '; };
  function slab(x, c, q, A, lv, r) {
    const y = fy(q); x.fillStyle = A.ink; x.fillRect(c - 0.01, y, 1.02, 0.3); for (const a of [0.25, 0.75]) { circle(x, c + a, y + 0.27, 0.13); x.fill(); }
    x.fillStyle = CREAM; x.beginPath(); const l = same(lv, c - 1, q) ? 0 : 0.05, e = same(lv, c + 1, q) ? 0 : 0.05; x.moveTo(c - l, y - 0.05); x.lineTo(c + 1 + e, y - 0.05); x.lineTo(c + 1 + e, y + 0.05); for (let k = 4; k >= 0; k--) x.quadraticCurveTo(c + k / 5 + 0.1, y + 0.05 + r() * 0.13, c + k / 5 - (k ? 0 : l), y + 0.04); x.closePath(); x.fill();
  }
  function string(x, p, g, col, lit, time) { // fairy lights tie each plate to its gate
    const ax = p.c + 0.5, ay = fy(p.r) + 0.12, bx = g.c + 0.5, by = 2 * g.r + 0.1, n = Math.max(6, Math.round(Math.hypot(bx - ax, by - ay) * 2.2)), sag = 0.5;
    const P = t => [lerp(ax, bx, t), lerp(ay, by, t) + Math.sin(t * Math.PI) * sag]; x.lineWidth = 0.025; x.strokeStyle = 'rgba(0,0,0,.55)'; x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(...P(i / 24)); x.stroke();
    for (let i = 1; i < n; i++) { const [a, b] = P(i / n); if (lit) opt.plain ? glow(x, a, b + 0.05, 0.22, col, 0.6) : shine(x, a, b + 0.05, 0.36, col, 0.6 + Math.sin(time * 5 + i * 2) * 0.15); circle(x, a, b + 0.05, 0.06); x.fillStyle = lit && (Math.floor(time * 6) + i) % 4 ? '#fff' : col; x.globalAlpha = lit ? 1 : 0.55; x.fill(); x.globalAlpha = 1; }
  }
  function soldier(x, g, time, wu) {
    const k = g.king ? 1.16 : 1, w = g.st === 'wind' ? clamp(g.tm / (wu - 8), 0, 1) : 0, s = g.st === 'strike' ? clamp(g.tm / 4, 0, 1) : 0, d = g.st === 'dead' ? ease(clamp(g.tm / 18, 0, 1)) : 0, A = x.globalAlpha;
    if (g.st === 'dead') x.globalAlpha = clamp(1.6 - g.tm / 70, 0.25, 1); x.save(); x.translate(g.x, fy(g.r)); x.scale(g.face * k, k); x.rotate(d * 1.5 * -1 + (g.st === 'stag' ? Math.sin(time * 14) * 0.07 - 0.12 : 0)); if (d) x.translate(0, -0.12 * d);
    const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, coat = g.king ? '#7a1fa0' : '#d3202f' /* Stroudwater Scarlet */, step = Math.sin(time * 8) * (g.st === 'idle' ? 0.02 : 0);
    x.strokeStyle = CREAM; x.lineWidth = 0.09; x.lineJoin = 'round'; x.strokeRect(-0.24, -1.28, 0.48, 1.26);
    R('#17131c', -0.22, -0.16, 0.19, 0.16); R('#17131c', 0.03, -0.16, 0.21, 0.16); R('#f7efe0', -0.2, -0.42 + step, 0.16, 0.28); R('#f7efe0', 0.04, -0.42 - step, 0.16, 0.28);
    R(coat, -0.25, -0.82, 0.5, 0.44); R('#ffc93c', -0.25, -0.5, 0.5, 0.06); for (let i = 0; i < 3; i++) R('#ffc93c', -0.03, -0.78 + i * 0.09, 0.06, 0.05); R('#ffc93c', -0.29, -0.84, 0.13, 0.06); R('#ffc93c', 0.16, -0.84, 0.13, 0.06);
    R('#f0c39b', -0.19, -1.14, 0.38, 0.32); const jaw = w * 0.07 + (g.st === 'stag' ? 0.05 : 0); R('#fff', -0.12, -0.95, 0.28, 0.07); R('#2a0d0d', -0.12, -0.9, 0.28, jaw); R('#f7efe0', -0.17, -0.88 + jaw, 0.36, 0.08);
    x.fillStyle = '#17131c'; for (const e of [-0.04, 0.11]) { circle(x, e, -1.05, 0.028); x.fill(); } R('#17131c', -0.08, -1.12, 0.1, 0.025); R('#17131c', 0.07, -1.12, 0.1, 0.025); circle(x, 0.2, -0.99, 0.045); x.fillStyle = '#e8735a'; x.fill();
    if (g.king) { x.fillStyle = '#ffc93c'; x.beginPath(); x.moveTo(-0.24, -1.12); [[-0.28, -1.42], [-0.12, -1.26], [0, -1.48], [0.12, -1.26], [0.28, -1.42], [0.24, -1.12]].forEach(p => x.lineTo(...p)); x.fill(); } else { R('#17131c', -0.2, -1.4, 0.4, 0.28); R('#ffc93c', -0.2, -1.16, 0.44, 0.045); star5(x, 0.04, -1.28, 0.075); x.fillStyle = '#ffc93c'; x.fill(); }
    x.save(); x.translate(0.18, -0.74); x.rotate(-0.4 - w * 1.7 + s * 2.35 + (g.st === 'strike' ? -1.3 : 0)); R(coat, -0.05, -0.05, 0.3, 0.11); circle(x, 0.28, 0, 0.055); x.fillStyle = '#f7efe0'; x.fill(); R('#ffc93c', 0.29, -0.1, 0.04, 0.2); x.fillStyle = '#e8f3ff'; x.beginPath(); x.moveTo(0.33, -0.035); x.quadraticCurveTo(0.7, -0.1, 0.98, 0.0); x.quadraticCurveTo(0.7, 0.03, 0.33, 0.035); x.fill();
    if (g.st === 'wind' && g.tm > wu - 16) { x.fillStyle = '#fff'; star8(x, 0.8, -0.04, 0.12 + 0.3 * Math.sin(clamp((g.tm - wu + 16) / 16, 0, 1) * Math.PI), 0.25); x.fill(); } x.restore();
    if (g.st === 'stag') for (let i = 0; i < 3; i++) { const a = time * 5 + i * TAU / 3; x.fillStyle = '#ffe27a'; star5(x, Math.cos(a) * 0.3, -1.5 + Math.sin(a) * 0.08, 0.075); x.fill(); }
    x.restore(); x.globalAlpha = A;
  }
  function yuleCat(x, b, time, A) { // as big as a house, and nobody has ever given him anything
    const s = b.sniffs, soft = clamp(s / 3, 0, 1), bob = Math.sin(time * 0.9) * 0.06, cx = 5 + (b.x - 5) * 0.12;
    x.save(); x.translate(cx, (b.sniffs !== undefined && b.slams !== undefined ? 1.3 : 0.35) + bob); x.fillStyle = A.ink; x.beginPath(); x.moveTo(-3.5, 4.4); x.bezierCurveTo(-3.6, 2.2, -3.2, 1.2, -2.8, 0.6); x.lineTo(-2.75, -0.7); x.lineTo(-1.35, 0.15); x.quadraticCurveTo(0, -0.15, 1.35, 0.15); x.lineTo(2.75, -0.7); x.lineTo(2.8, 0.6); x.bezierCurveTo(3.2, 1.2, 3.6, 2.2, 3.5, 4.4); x.quadraticCurveTo(0, 5.6, -3.5, 4.4); x.fill();
    x.strokeStyle = 'rgba(219,233,255,.35)'; x.lineWidth = 0.04; x.stroke(); x.globalAlpha = 0.5; for (const f of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(f * 0.7, 2.75 + i * 0.12); x.quadraticCurveTo(f * 2, 2.5 + i * 0.25, f * 3.4, 2.5 + i * 0.45); x.stroke(); } x.globalAlpha = 1;
    const blink = b.st === 'sniff' ? 0.75 : (time % 5.3) < 0.14 ? 0.08 : 1;
    for (const f of [-1, 1]) { x.save(); x.translate(f * 1.25, 1.75); x.rotate(f * lerp(0.22, -0.02, soft)); x.scale(1, blink); x.beginPath(); x.moveTo(-0.8, 0); x.quadraticCurveTo(0, lerp(-0.72, -0.95, soft), 0.8, 0); x.quadraticCurveTo(0, lerp(0.6, 0.85, soft), -0.8, 0); x.fillStyle = b.st === 'aim' && b.anger ? '#ffb02e' : '#ffe27a'; x.fill(); x.clip(); x.fillStyle = '#0a0713'; x.beginPath(); x.ellipse(clamp((b.x - 5) * 0.08, -0.3, 0.3), 0.02 + b.r * 0.02, lerp(0.1, 0.42, b.st === 'sniff' ? Math.max(0.7, soft) : soft), 0.5, 0, 0, TAU); x.fill(); circle(x, -0.16, -0.2, 0.08); x.fillStyle = '#fff'; x.fill(); x.restore(); }
    if (b.hat !== 0) { const q = x.createRadialGradient(0, -0.5, 0.1, 0, -0.5, 1.5); q.addColorStop(0, 'rgba(255,226,122,.75)'); q.addColorStop(1, 'rgba(255,226,122,0)'); x.fillStyle = q; x.fillRect(-1.5, -2, 3, 3); poop(x, 0, -0.45, 0.62, time + 1); }   // he thinks it is a hat
    x.fillStyle = '#6b4a63'; x.beginPath(); x.moveTo(-0.22, 2.45); x.lineTo(0.22, 2.45); x.lineTo(0, 2.68); x.fill(); x.strokeStyle = '#6b4a63'; x.lineWidth = 0.05; x.beginPath(); const m = lerp(-0.1, 0.16, soft); x.moveTo(-0.5, 2.85); x.quadraticCurveTo(-0.25, 2.85 + m, 0, 2.7); x.quadraticCurveTo(0.25, 2.85 + m, 0.5, 2.85); x.stroke(); x.restore();
  }
  function yulePaw(x, b, time, A, lead) {
    const floor = fy(b.r); let y;
    if (b.st === 'aim') y = lerp(-1.2, floor - 4.6, ease(clamp(b.tm / (lead - 8), 0, 1))) + (b.tm > lead - 8 ? (b.tm - lead + 8) / 8 * 3.4 : 0); else if (b.st === 'rest') y = b.tm < 26 ? floor : lerp(floor, -1.2, ease((b.tm - 26) / 28)); else { const k = clamp(b.tm / (b.st === 'huff' ? 54 : 100), 0, 1); y = k < 0.75 ? floor - 1.35 + Math.sin(time * 5) * 0.04 : lerp(floor - 1.35, -1.2, ease((k - 0.75) * 4)); }
    if (b.st === 'aim') { x.globalAlpha = clamp(b.tm / lead, 0, 1) * 0.42; x.fillStyle = A.ink; x.fillRect(b.x - 0.8, 0, 1.6, floor); x.globalAlpha = 1; }
    x.save(); x.translate(b.x, y); x.strokeStyle = 'rgba(219,233,255,.6)'; x.lineWidth = 0.05; x.fillStyle = A.ink; x.beginPath(); x.moveTo(-0.55, -14); x.lineTo(-0.5, -1); x.bezierCurveTo(-1.05, -0.8, -1, 0, -0.62, 0); x.lineTo(0.62, 0); x.bezierCurveTo(1, 0, 1.05, -0.8, 0.5, -1); x.lineTo(0.55, -14); x.fill(); x.stroke(); for (const a of [-0.3, 0, 0.3]) { x.beginPath(); x.moveTo(a, -0.05); x.lineTo(a, -0.32); x.stroke(); }
    if (b.st === 'aim' || b.st === 'rest') { x.fillStyle = '#eef4ff'; for (const a of [-0.5, -0.17, 0.17, 0.5]) { x.beginPath(); x.moveTo(a - 0.07, -0.03); x.lineTo(a + 0.07, -0.03); x.lineTo(a, 0.22); x.fill(); } } x.restore();
  }

  function drawRoom(x, w, i, time, o) {
    const lv = w.lv, A = act(i), O = lv.objs, shake = k => Math.sin(time * 60 + k) * 0.02;
    if (w.boss) yuleCat(x, w.boss, time, A);
    else if (i > 1 && i < 13 && !opt.clear) { const p = (time * 0.13 + i * 0.37) % 1, a = Math.max(0, Math.sin(p * Math.PI * 2)) * 0.8, bl = (time % 4.1) < 0.12 ? 0.1 : 1; x.save(); x.globalAlpha = a; x.translate(i * 3.7 % 7 + 1.5, 9 - i * 0.35); const k = 0.5 + i * 0.09; x.scale(k, k * bl); x.fillStyle = '#ffe27a'; for (const f of [-1, 1]) { x.beginPath(); x.ellipse(f * 0.42, 0, 0.24, 0.14, f * 0.2, 0, TAU); x.fill(); } x.fillStyle = A.ink; for (const f of [-1, 1]) { x.beginPath(); x.ellipse(f * 0.42, 0, 0.04, 0.13, 0, 0, TAU); x.fill(); } x.restore(); }
    for (const p of w.plates) for (const g of w.gates) if (g.id === p.opens) string(x, p, g, LINK[g.id], p.down || g.perma, time);
    for (const d of O.doors || []) {
      const X = d.c + 0.5, y = fy(d.r); x.fillStyle = A.ink; ogee(x, X, y, 1.08, 1.62); x.fill(); const g = x.createLinearGradient(0, y - 1.4, 0, y); g.addColorStop(0, '#fff8df'); g.addColorStop(1, '#ffb84a'); ogee(x, X, y, 0.78, 1.36); x.fillStyle = g; x.fill();
      if (opt.plain) glow(x, X, y - 0.6, 1.4, '#ffe9a8', 0.4); else { shine(x, X, y - 0.65, 2, '#ff9a3c', 0.55 + Math.sin(time * 2) * 0.05); shine(x, X, y + 0.02, 1.3, '#ffd98a', 0.6, 0.16); } x.strokeStyle = '#1f7a4d'; x.lineWidth = 0.09; circle(x, X, y - 1.0, 0.17); x.stroke(); circle(x, X, y - 0.83, 0.055); x.fillStyle = '#e2342d'; x.fill();
    }
    for (let q = 0; q < 5; q++) for (let c = 0; c < 10; c++) {
      const ch = at(w, c, q), y = fy(q);
      if (ch === '~') { const l = w.loose[q * 10 + c], s = l !== undefined ? shake(c) : 0; plank(x, c, y + s, A, s); }
      else if (ch === '%') { x.fillStyle = '#9a5526'; x.fillRect(c, y, 1, 0.3); x.strokeStyle = CREAM; x.lineWidth = 0.045; x.strokeRect(c + 0.05, y + 0.04, 0.9, 0.22); x.strokeStyle = A.ink; x.lineWidth = 0.05; x.beginPath(); x.moveTo(c + 0.3, y - 0.01); x.lineTo(c + 0.45, y + 0.12); x.lineTo(c + 0.38, y + 0.2); x.lineTo(c + 0.6, y + 0.3); x.moveTo(c + 0.45, y + 0.12); x.lineTo(c + 0.72, y + 0.02); x.stroke(); }
      else if (ch === 'i') { x.fillStyle = '#d9f1fb'; x.fillRect(c, y - 0.04, 1, 0.3); x.fillStyle = '#8cc8e4'; x.fillRect(c, y + 0.1, 1, 0.16); for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(c + k * 0.25, y + 0.25); x.lineTo(c + k * 0.25 + 0.2, y + 0.25); x.lineTo(c + k * 0.25 + 0.1, y + 0.36 + (k * 7 + c * 3) % 4 * 0.05); x.fill(); } x.strokeStyle = '#fff'; x.lineWidth = 0.035; x.beginPath(); x.moveTo(c + 0.15, y + 0.06); x.lineTo(c + 0.4, y + 0.01); x.moveTo(c + 0.6, y + 0.07); x.lineTo(c + 0.75, y + 0.03); x.stroke(); }
      else if (ch === '<' || ch === '>') { const f = ch === '>' ? 1 : -1, m = ((time * 1.6 * f) % 0.5 + 0.5) % 0.5; x.fillStyle = A.ink; x.fillRect(c, y + 0.05, 1, 0.24); x.fillStyle = '#d3202f'; x.fillRect(c, y - 0.03, 1, 0.11); for (const a of [0.25, 0.75]) { circle(x, c + a, y + 0.18, 0.09); x.fillStyle = '#c98445'; x.fill(); x.strokeStyle = A.ink; x.lineWidth = 0.03; x.beginPath(); const t = time * 9 * f + a; x.moveTo(c + a - Math.cos(t) * 0.08, y + 0.18 - Math.sin(t) * 0.08); x.lineTo(c + a + Math.cos(t) * 0.08, y + 0.18 + Math.sin(t) * 0.08); x.stroke(); } x.save(); x.beginPath(); x.rect(c, y - 0.04, 1, 0.13); x.clip(); x.strokeStyle = '#fff3dc'; x.lineWidth = 0.04; x.beginPath(); for (let k = -1; k < 3; k++) { const a = c + m + k * 0.5; x.moveTo(a - f * 0.06, y - 0.03); x.lineTo(a + f * 0.06, y + 0.025); x.lineTo(a - f * 0.06, y + 0.08); } x.stroke(); x.restore(); }
      else if (ch === 'm') { const a = 0.55 + Math.sin(time * 2 + c) * 0.12; const g = x.createLinearGradient(c, y - 2.2, c, y); g.addColorStop(0, 'rgba(235,244,255,0)'); g.addColorStop(1, `rgba(235,244,255,${a * 0.55})`); x.fillStyle = g; x.beginPath(); x.moveTo(c + 0.9, y - 2.2); x.lineTo(c + 1.5, y - 2.2); x.lineTo(c + 1, y); x.lineTo(c, y); x.fill(); x.globalAlpha = a + 0.25; x.fillStyle = '#f3f8ff'; x.fillRect(c, y - 0.02, 1, 0.09); x.globalAlpha = a * 0.6; x.fillRect(c, y + 0.07, 1, 0.14); x.globalAlpha = 1; }
    }
    for (const s of O.spikes || []) { const X = s[0], y = fy(s[1]), near = w.cats.some(c => c && c.st !== 'out' && Math.abs(c.x - X - 0.5) < 1.5 && Math.abs(c.y - y) < 1.2), h = near ? 0.55 : 0.16; for (let k = 0; k < 5; k++) { const a = X + 0.12 + k * 0.19, z = h * (k % 2 ? 0.75 : 1); x.fillStyle = '#e9f7ff'; x.beginPath(); x.moveTo(a - 0.07, y); x.lineTo(a, y - z); x.lineTo(a + 0.07, y); x.fill(); x.fillStyle = '#8fd0ec'; x.beginPath(); x.moveTo(a, y); x.lineTo(a, y - z); x.lineTo(a + 0.07, y); x.fill(); } }
    for (const p of w.plates) { if (at(w, p.c, p.r) === ' ') continue; const y = fy(p.r) - 0.05, h = p.down ? 0.04 : 0.12, W = p.heavy ? 0.86 : 0.64, col = LINK[p.opens]; x.fillStyle = A.ink; x.fillRect(p.c + 0.5 - W / 2 - 0.04, y - 0.03, W + 0.08, 0.06); x.fillStyle = col; x.beginPath(); x.moveTo(p.c + 0.5 - W / 2, y); x.lineTo(p.c + 0.5 - W / 2 + 0.06, y - h); x.lineTo(p.c + 0.5 + W / 2 - 0.06, y - h); x.lineTo(p.c + 0.5 + W / 2, y); x.fill(); if (p.heavy) { const b = Math.sin(time * 3) * 0.04; if (!p.down) { x.fillStyle = CREAM; for (const [a, d, r] of [[0, 0, .1], [-.11, -.1, .042], [-.04, -.15, .042], [.04, -.15, .042], [.11, -.1, .042]]) { circle(x, p.c + 0.5 + a, y - 0.42 + d + b, r); x.fill(); } } } }
    for (const j of O.jaws || []) {
      const o2 = S.jawOpen(w, j), X = j.c + 0.5, y = fy(j.r), top = 2 * j.r, mid = y - 0.42, drop = lerp(mid, top + 0.42, o2);
      x.fillStyle = A.ink; x.fillRect(X - 0.44, top, 0.12, 1.7); x.fillRect(X + 0.32, top, 0.12, 1.7); x.fillStyle = '#c22a2a'; x.fillRect(X - 0.36, top, 0.72, drop - top - 0.14); x.fillStyle = '#ffc93c'; x.fillRect(X - 0.36, drop - 0.2, 0.72, 0.06); const e = drop - 0.62; if (e > top - 0.3) { x.save(); x.beginPath(); x.rect(X - 0.36, top, 0.72, 2); x.clip(); for (const f of [-0.17, 0.17]) { circle(x, X + f, e + 0.18, 0.1); x.fillStyle = '#fff'; x.fill(); circle(x, X + f, e + 0.2, 0.045); x.fillStyle = '#111'; x.fill(); } x.restore(); }
      x.fillStyle = '#fffaf0'; for (let k = 0; k < 4; k++) { const a = X - 0.35 + k * 0.178; x.beginPath(); x.moveTo(a, drop - 0.14); x.lineTo(a + 0.165, drop - 0.14); x.lineTo(a + 0.14, drop + 0.1); x.lineTo(a + 0.025, drop + 0.1); x.fill(); x.beginPath(); x.moveTo(a, y); x.lineTo(a + 0.165, y); x.lineTo(a + 0.14, y - 0.16 - 0.14 * (1 - o2)); x.lineTo(a + 0.025, y - 0.16 - 0.14 * (1 - o2)); x.fill(); }
    }
    for (const g of w.gates) { // candy cane portcullis
      const X = g.c + 0.5, top = 2 * g.r, bot = lerp(fy(g.r), top + 0.28, ease(g.h)); x.save(); x.beginPath(); x.rect(X - 0.4, top, 0.8, bot - top); x.clip(); for (const a of [-0.24, 0, 0.24]) { x.fillStyle = CREAM; x.fillRect(X + a - 0.065, top, 0.13, 1.8); x.fillStyle = '#d92b2b'; for (let k = -1; k < 9; k++) { const b = bot - 1.8 + k * 0.24; x.beginPath(); x.moveTo(X + a - 0.065, b + 0.1); x.lineTo(X + a + 0.065, b); x.lineTo(X + a + 0.065, b + 0.11); x.lineTo(X + a - 0.065, b + 0.21); x.fill(); } } x.restore(); x.fillStyle = LINK[g.id]; x.fillRect(X - 0.36, bot - 0.5 < top ? top : bot - 0.5, 0.72, 0.07); x.fillStyle = A.ink; x.fillRect(X - 0.44, top, 0.88, 0.14); }
    for (const b of O.bales || []) { const X = b.c + 0.5, y = fy(b.r), c = w.cats.find(q => q && q.st !== 'out' && Math.abs(q.x - X) < 0.6 && Math.abs(q.y - y) < 0.3), h = c ? 0.3 : 0.42; x.fillStyle = A.ink; x.fillRect(X - 0.5, y - h - 0.04, 1, h + 0.04); x.fillStyle = '#f3e7cc'; for (let k = 0; k < 5; k++) { circle(x, X - 0.36 + k * 0.18, y - h + 0.06, 0.12); x.fill(); } x.fillRect(X - 0.46, y - h + 0.06, 0.92, h - 0.06); x.strokeStyle = '#c9b48c'; x.lineWidth = 0.03; x.beginPath(); for (let k = 0; k < 4; k++) { x.moveTo(X - 0.38 + k * 0.22, y - h + 0.1); x.quadraticCurveTo(X - 0.26 + k * 0.22, y - h / 2, X - 0.38 + k * 0.22, y - 0.05); } x.stroke(); x.fillStyle = '#d3202f'; for (const a of [-0.26, 0.2]) x.fillRect(X + a, y - h - 0.02, 0.07, h + 0.02); }
    if (opt.clear) { x.lineWidth = 0.07; x.setLineDash([0.2, 0.14]); for (const [c, r, h] of [...(O.spikes || []).map(s => [s[0], s[1], 0.6]), ...(O.jaws || []).map(j => [j.c, j.r, 1.65])]) { x.strokeStyle = '#000'; x.strokeRect(c + 0.05, fy(r) - h, 0.9, h); x.lineDashOffset = 0.17; x.strokeStyle = '#ffe600'; x.strokeRect(c + 0.05, fy(r) - h, 0.9, h); x.lineDashOffset = 0; } x.setLineDash([]); }
    for (const b of w.baubles) if (b.on) bauble(x, b.x, fy(b.r) - 0.24);
    if (O.yarn && !w.yarn) { const [c, r] = O.yarn, y = fy(r) - 0.36 + Math.sin(time * 2.5) * 0.05; opt.plain ? glow(x, c + 0.5, y, 0.5, '#ffffff', 0.5) : shine(x, c + 0.5, y, 0.72, i > 12 ? '#ffc93c' : YARN[i], 0.65 + Math.sin(time * 2.5) * 0.12); if (i > 12) poop(x, c + 0.5, y, 0.23, time + 1); else yarn(x, c + 0.5, y, 0.21, YARN[i]); }
    if (!opt.plain) { for (const g of w.guards) if (g.st !== 'dead') shadow(x, w, g.x, fy(g.r), 0.7); for (const b of w.baubles) if (b.on) shadow(x, w, b.x, fy(b.r), 0.45); }
    for (const g of w.guards) soldier(x, g, time, S.windUp(w));
    for (const f of w.fallers) if (!f.dead) f.k === 'bauble' ? bauble(x, f.x, f.y - 0.2) : plank(x, f.x - 0.5, f.y, A, Math.sin(f.y * 3) * 0.04);
    o.cats(x);
    if (w.boss) yulePaw(x, w.boss, time, A, S.bossLead(w));
  }
  // The curtain, in Stroudwater Scarlet with a gold fringe. shut runs from 0 (open) to 1 (closed).
  let cloth; function curtain(x, shut) {
    if (shut <= 0.001) return; if (!cloth) { cloth = sheet(420, 800); const g = cloth.getContext('2d'); g.scale(80, 80); g.fillStyle = '#b3182b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(5.15, 0); g.lineTo(5.15, 9.7); for (let k = 9; k >= 0; k--) g.quadraticCurveTo(k * 0.515 + 0.26, 10.05, k * 0.515, 9.7); g.fill(); g.globalCompositeOperation = 'source-atop';
      for (let k = 0; k < 10; k++) { const a = k * 0.515, q = g.createLinearGradient(a, 0, a + 0.515, 0); q.addColorStop(0, 'rgba(30,0,10,.72)'); q.addColorStop(0.35, 'rgba(255,120,100,.3)'); q.addColorStop(0.6, 'rgba(160,20,35,0)'); q.addColorStop(1, 'rgba(30,0,10,.72)'); g.fillStyle = q; g.fillRect(a, 0, 0.52, 10); }
      const v = g.createLinearGradient(0, 0, 0, 10); v.addColorStop(0, 'rgba(20,0,10,.6)'); v.addColorStop(0.25, 'rgba(20,0,10,0)'); v.addColorStop(1, 'rgba(20,0,10,.35)'); g.fillStyle = v; g.fillRect(0, 0, 6, 10); g.fillStyle = '#e79a1c'; g.fillRect(0, 9.28, 6, 0.1); g.fillRect(5.03, 0, 0.12, 10); g.fillStyle = '#ffd95e'; for (let a = 0.04; a < 5.2; a += 0.1) g.fillRect(a, 9.38, 0.05, 0.6); grain(g, 0.9); }
    const W = lerp(0.35, 5.15, shut) * Math.min(1, shut * 12); for (const f of [0, 1]) { x.save(); if (f) { x.translate(10, 0); x.scale(-1, 1); } glow(x, W, 5, 0.5, '#0a0410', 0.7 * (1 - shut), 7); x.drawImage(cloth, 0, 0, W, 10); x.restore(); }
  }
  const plank = (x, c, y, A, tilt) => { x.save(); x.translate(c + 0.5, y + 0.1); x.rotate(tilt * 2); x.fillStyle = A.ink; x.fillRect(-0.49, -0.11, 0.98, 0.24); x.fillStyle = '#c98445'; x.fillRect(-0.46, -0.1, 0.92, 0.17); x.fillStyle = '#8a5122'; x.fillRect(-0.46, -0.02, 0.92, 0.03); for (const a of [-0.38, 0.34]) { circle(x, a, -0.05, 0.025); x.fill(); } x.fillStyle = A.ink; x.beginPath(); x.moveTo(0.02, -0.11); x.lineTo(0.09, 0); x.lineTo(0.04, 0.08); x.lineTo(0, 0); x.fill(); x.restore(); };
  const bauble = (x, a, b) => { circle(x, a, b, 0.25); x.fillStyle = CREAM; x.fill(); const g = x.createRadialGradient(a - 0.07, b - 0.08, 0.02, a, b, 0.22); g.addColorStop(0, '#ffd0d0'); g.addColorStop(0.3, '#f0383f'); g.addColorStop(1, '#8f0f22'); circle(x, a, b, 0.21); x.fillStyle = g; x.fill(); x.fillStyle = '#ffc93c'; x.fillRect(a - 0.05, b - 0.28, 0.1, 0.08); };
  const yarn = (x, a, b, r, col) => { circle(x, a, b, r * 1.17); x.fillStyle = CREAM; x.fill(); circle(x, a, b, r); x.fillStyle = col; x.fill(); x.strokeStyle = 'rgba(40,0,20,.35)'; x.lineWidth = r * 0.12; for (const k of [-0.5, 0, 0.5]) { x.beginPath(); x.ellipse(a, b, r * 0.95, r * 0.4, 0.7 + k, 0, Math.PI); x.stroke(); } };
  root.Art = { load, poop, paintTiles, opt, hats, HATS, dress, portrait, act, YARN, CREAM, LINK, img, heads, drawCat, shadow, lightAt, glow, shine, curtain, moonOf, paintBack, Scarf, paintRoom, drawRoom, sky, skyline, fir, dome, ogee, star5, star8, circle, yarn, yuleCat, tiara, heart, GOLD, SILVER, lerp, clamp, ease, rng };
})(self);
