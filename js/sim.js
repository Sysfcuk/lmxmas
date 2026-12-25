// sim.js: the whole game world as a pure, deterministic step function. No DOM, no Math.random.
// That is what makes rewinding exact, lets one cat replay beside the other, and lets test/bots.js play it headless.
//
// Units: one room is 10 x 10. Five floors, each 2 high, ten cells wide. y points down. A cat's (x, y) is its feet.
(function (root) {
  const COLS = 10, ROWS = 5, SLAB = 0.3, DT = 1 / 60;
  const L = 1, R = 2, U = 4, D = 8, P = 16; // input bits
  const LUNA = 0, MOON = 1;
  const RUN = [5.1, 4.6], LEAP = [5.7, 4.7], CREEP = 1.9, REACH = 0.9;
  const fy = r => 2 * (r + 1) - SLAB;          // y of the walking surface of floor r
  const rowOf = y => Math.floor((y - 0.02) / 2);
  const mirrorBits = b => (b & ~3) | (b & L ? R : 0) | (b & R ? L : 0);

  const newCat = (id, c, r) => ({ id, x: c + 0.5, y: fy(r), vx: 0, vy: 0, g: 26, st: 'ground', tm: 0, face: c < 5 ? 1 : -1,
    bits: 0, dirT: 99, stepT: 0, buf: 0, coy: 0, cool: 0, top: fy(r), bx: 0, hr: 0, sx: 0, sy: 0, ph: 0, stalk: 0, idle: 0, sm: -1, echo: 0, swatT: 0 });

  // Gentle mode: the same rooms and the same solutions, with more time to find them.
  const windUp = w => w.gentle ? 62 : 40, bossLead = w => Math.max(46, 92 - w.boss.anger * 14) + (w.gentle ? 44 : 0), looseFor = w => Math.round((w.lv.loose || 33) * (w.gentle ? 1.4 : 1));
  function createWorld(lv, gentle) {
    const o = lv.objs || {};
    const w = { t: 0, lv, gentle: gentle ? 1 : 0, grid: lv.rows.join('').split(''), loose: {}, fallers: [], cats: [null, null], ev: [], lost: 0, won: 0, yarn: 0,
      gates: (o.gates || []).map(g => ({ ...g, h: 0, perma: 0 })),
      plates: (o.plates || []).map(p => ({ ...p, down: 0, jam: 0 })),
      guards: (o.guards || []).map(g => ({ x: g.c + 0.5, home: g.c + 0.5, r: g.r, king: !!g.king, opens: g.opens, face: g.face || -1, st: 'idle', tm: 0, hp: g.king ? 1 : 2, turn: 0, cool: 0 })),
      baubles: (o.baubles || []).map(b => ({ c: b.c, r: b.r, x: b.c + 0.5, on: 1 })),
      boss: lv.boss ? { st: 'aim', tm: 0, x: 5, r: 4, sniffs: 0, anger: 0, slams: 0 } : null };
    if (lv.luna) w.cats[0] = newCat(0, ...lv.luna);
    if (lv.moon) w.cats[1] = newCat(1, ...lv.moon);
    return w;
  }
  const clone = w => ({ ...w, grid: w.grid.slice(), loose: { ...w.loose }, ev: [], fallers: w.fallers.map(f => ({ ...f })),
    cats: w.cats.map(c => c && { ...c }), gates: w.gates.map(g => ({ ...g })), plates: w.plates.map(p => ({ ...p })),
    guards: w.guards.map(g => ({ ...g })), baubles: w.baubles.map(b => ({ ...b })), boss: w.boss && { ...w.boss } });

  const at = (w, c, r) => c < 0 || c >= COLS || r < 0 || r >= ROWS ? '' : w.grid[r * COLS + c];
  const isFloor = (ch, id) => ch === '=' || ch === '~' || ch === '%' || ch === 'i' || ch === '<' || ch === '>' || (ch === 'm' && id !== MOON);
  const BELT = 1.6, BOUNCE = [3.35, 2.45];     // loom belts carry; a wool bale throws Luna two floors up, and Moon barely one
  const floorAt = (w, x, r, id) => isFloor(at(w, Math.floor(x), r), id);
  const support = (w, x, r, id) => floorAt(w, x - 0.2, r, id) || floorAt(w, x + 0.2, r, id);
  const emit = (w, k, x, y, extra) => w.ev.push({ k, x, y, ...extra });

  function die(w, c, why) {
    if (c.st === 'dead' || c.st === 'out') return;
    c.st = 'dead'; c.tm = 0; c.why = why; c.vx = 0; w.lost = why; emit(w, 'dead', c.x, c.y, { why, id: c.id });
  }

  // Horizontal movement against walls, bars and guards
  function moveX(w, c, dx) {
    let nx = c.x + dx; const s = Math.sign(dx), r = rowOf(c.y), r2 = rowOf(c.y - 0.6);
    if (s) for (const q of [r, r2]) {
      const cc = Math.floor(nx + s * 0.34);
      if (at(w, cc, q) === '#') nx = s > 0 ? Math.min(nx, cc - 0.34) : Math.max(nx, cc + 1.34);
    }
    if (w.lv.split && s) { if (c.x < 5) nx = Math.min(nx, 4.62); else nx = Math.max(nx, 5.38); }
    for (const g of w.gates) if (g.h < 0.5 && (g.r === r || g.r === r2)) {
      const gx = g.c + 0.5;
      if (c.x <= gx && nx > gx - 0.38 && s > 0) nx = Math.max(c.x, gx - 0.38);
      if (c.x > gx && nx < gx + 0.38 && s < 0) nx = Math.min(c.x, gx + 0.38);
    }
    if (!c.echo) for (const g of w.guards) if (g.st !== 'dead' && g.r === r) {
      if (c.x <= g.x && nx > g.x - 0.5 && s > 0) nx = Math.max(c.x, g.x - 0.5);
      if (c.x > g.x && nx < g.x + 0.5 && s < 0) nx = Math.min(c.x, g.x + 0.5);
    }
    nx = Math.max(0.36, Math.min(COLS - 0.36, nx));
    if (Math.abs(nx - c.x - dx) > 1e-6) c.vx = 0;
    c.ph += Math.abs(nx - c.x); c.x = nx;
  }

  // A ledge = an empty cell with a floor beside it. Returns the f-side edge of column cc on floor r.
  const ledge = (w, cc, r, f, id) => cc >= 0 && cc < COLS && cc + f >= 0 && cc + f < COLS && r >= 0 &&
    !isFloor(at(w, cc, r), id) && at(w, cc, r) !== '#' && isFloor(at(w, cc + f, r), id) &&
    !(w.lv.split && ((cc < 5) !== (cc + f < 5)));

  function tryLeap(w, c, dir) {
    const r0 = rowOf(c.y), r = r0 - 1; let best = null;
    for (const f of dir ? [dir] : [c.face, -c.face]) {
      for (let cc = 0; cc < COLS; cc++) {
        if (!ledge(w, cc, r, f, c.id) || at(w, cc, r0) === '#') continue;
        if (w.lv.split && (cc < 5) !== (c.x < 5)) continue;
        const bx = f > 0 ? cc + 1 : cc, d = (bx - c.x) * f;
        if (d > -0.6 && d < 1.15 && (!best || Math.abs(d) < best.d)) best = { d: Math.abs(d), bx, f };
      }
      if (best) break;
    }
    if (!best) return false;
    c.st = 'leap'; c.tm = 0; c.sx = c.x; c.sy = c.y; c.bx = best.bx; c.hr = r; c.face = best.f; c.vx = c.vy = 0;
    emit(w, 'jump', c.x, c.y, { id: c.id }); return true;
  }
  function tryHangDown(w, c) {
    const r = rowOf(c.y), cc = Math.floor(c.x);
    for (const f of [c.face, -c.face]) {
      // f points out over the drop; the cat then faces back at the ledge
      for (const k of [cc, cc - f]) {
        if (!ledge(w, k + f, r, -f, c.id)) continue;
        const bx = f > 0 ? k + 1 : k;
        if (Math.abs(bx - c.x) > 0.62) continue;
        c.st = 'hang'; c.tm = 0; c.bx = bx; c.hr = r; c.face = -f; c.x = bx + f * 0.24; c.y = fy(r) + REACH; c.vx = c.vy = 0;
        emit(w, 'grab', c.x, c.y); return true;
      }
    }
    return false;
  }
  function jump(w, c, dir) {
    const run = Math.abs(c.vx) > 2.6;
    if (dir) { c.g = 18; c.vy = -5.4; c.vx = dir * (run ? LEAP[c.id] : 3.3); c.face = dir; }
    else { c.g = 26; c.vy = -6; c.vx = 0; }
    c.st = 'air'; c.tm = 0; c.top = c.y; c.coy = 0; c.buf = 0; emit(w, 'jump', c.x, c.y, { id: c.id });
  }

  function control(w, c, bits) {
    const press = bits & ~c.bits, dir = (bits & R ? 1 : 0) - (bits & L ? 1 : 0);
    if (press & (L | R)) c.dirT = 0; else if (c.dirT < 99) c.dirT++;
    if (press & U) c.buf = 8; else if (c.buf) c.buf--;      // jump buffering
    if (c.cool) c.cool--;
    c.bits = bits; c.tm++; c.sm = -1;

    if (c.st === 'ground' || c.st === 'sit') {
      const r = rowOf(c.y + 0.1);
      if (!support(w, c.x, r, c.id)) { c.st = 'air'; c.tm = 0; c.vy = 0; c.g = 26; c.top = c.y; c.coy = 6; } // coyote time
      else {
        if (c.buf) {
          c.buf = 0;
          const d = (w.lv.objs.doors || []).find(d => d.r === r && Math.abs(d.c + 0.5 - c.x) < 0.65);
          if (d && Math.abs(c.vx) < 6) { c.st = 'out'; c.tm = 0; c.vx = 0; c.x = d.c + 0.5; emit(w, 'exit', c.x, c.y, { id: c.id }); return; }
          if ((!dir || Math.abs(c.vx) < 3.6) && tryLeap(w, c, dir)) return;
          jump(w, c, dir); return;
        }
        if (press & P) {
          const foe = w.guards.find(g => g.st !== 'dead' && g.r === r && Math.abs(g.x - c.x) < 1.7);   // a swat turns towards trouble
          if (foe && !dir) c.face = foe.x > c.x ? 1 : -1;
          c.st = 'swat'; c.tm = 0; c.vx = 0; c.swatT = 0; emit(w, 'swat', c.x, c.y, { id: c.id }); return; }
        if (press & D && !dir && !w.boss && tryHangDown(w, c)) return;   // at midnight, ▼ only ever means sit
        c.stalk = bits & D && dir ? 1 : 0;
        if (c.swatT) c.swatT--;
        if (bits & D && !dir) { if (c.st !== 'sit') { c.st = 'sit'; c.tm = 0; } } else if (c.st === 'sit') { c.st = 'ground'; c.tm = 0; }
        if (press & (L | R) && Math.abs(c.vx) < 1) c.stepT = 16;                 // a tap is one careful step
        let want = 0, careful = true;
        if (dir) {
          c.face = dir;
          if (c.stalk || (c.stepT > 0 && c.dirT < 8)) want = dir * CREEP; else { want = dir * RUN[c.id]; careful = false; c.stepT = 0; }
        } else if (c.stepT > 0) want = c.face * CREEP;
        if (c.stepT) c.stepT--;
        const ice = at(w, Math.floor(c.x), r) === 'i', claws = bits & D;       // ▼ digs the claws in
        const a = ice && !claws ? (want ? 11 : 2.2) * DT : (want ? (careful ? 60 : Math.sign(want) === Math.sign(c.vx) || !c.vx ? 24 : 46) : 34) * DT;
        c.vx += Math.max(-a, Math.min(a, want - c.vx));
        if (careful && c.vx && (!ice || claws)) { const s = Math.sign(c.vx); if (!floorAt(w, c.x + s * 0.12 + c.vx * DT, r, c.id)) c.vx = 0; }
        moveX(w, c, c.vx * DT);
      }
    }
    if (c.st === 'ground' || c.st === 'sit' || c.st === 'swat') { const ch = at(w, Math.floor(c.x), rowOf(c.y + 0.1)); if (ch === '<' || ch === '>') { const { ph, vx } = c; moveX(w, c, (ch === '>' ? BELT : -BELT) * DT); c.ph = ph; c.vx = vx; } }
    if (c.st === 'air') {
      if (c.coy) { c.coy--; if (c.buf) { jump(w, c, dir); } }
      if (dir) c.vx += Math.max(-9 * DT, Math.min(9 * DT, dir * Math.max(2.4, Math.abs(c.vx)) - c.vx));
      if (dir && Math.sign(dir) === Math.sign(c.vx)) c.face = dir;
      c.vy = Math.min(13, c.vy + c.g * DT);
      moveX(w, c, c.vx * DT);
      const y0 = c.y; c.y += c.vy * DT; c.top = Math.min(c.top, c.y);
      if (c.vy < 0) for (let r = 0; r < ROWS; r++) { // bump the head
        const b = 2 * (r + 1);
        if (y0 - 0.8 >= b - 0.01 && c.y - 0.8 < b && (isFloor(at(w, Math.floor(c.x), r), c.id))) {
          c.y = b + 0.8; c.vy = 0; emit(w, 'bonk', c.x, b); touchLoose(w, Math.floor(c.x), r);
        }
      }
      if (c.vy > 0) for (let r = 0; r < ROWS; r++) if (y0 <= fy(r) + 0.001 && c.y >= fy(r) && support(w, c.x, r, c.id)) {
        const cc = Math.floor(c.x), fall = fy(r) - c.top;
        if (c.id === MOON && at(w, cc, r) === '%' && c.vy > 3) { c.sm = r * COLS + cc; smash(w, cc, r); c.vy = 2; c.top = c.y; c.vx *= 0.2; c.cool = 26; break; }
        c.y = fy(r);
        const bale = (w.lv.objs.bales || []).find(b => b.r === r && Math.abs(b.c + 0.5 - c.x) < 0.62);
        if (bale && c.vy > 2 && !(bits & D)) { c.g = 26; c.vy = -Math.sqrt(52 * BOUNCE[c.id]); c.top = c.y; c.tm = 0; c.cool = 0; emit(w, 'boing', bale.c + 0.5, c.y, { id: c.id }); return; }
        if (fall > 5.4 && !bale) { die(w, c, 'fall'); return; }
        c.st = 'ground'; c.tm = 0; c.vy = 0; if (!dir && at(w, cc, r) !== 'i') c.vx *= 0.35; c.stepT = 0;
        emit(w, 'land', c.x, c.y, { id: c.id, hard: fall > 2.5 });
        spikesAt(w, c, true); return;
      }
      if (c.vy > -1.5 && !c.cool && !(bits & D)) {
        const f = dir || Math.sign(c.vx) || c.face, cc = Math.floor(c.x);
        for (let r = 0; r < ROWS; r++) {
          const d = c.y - fy(r); if (d < 0.12 || d > 1.0) continue;
          if (ledge(w, cc, r, f, c.id)) {
            const bx = f > 0 ? cc + 1 : cc;
            if (Math.abs(bx - c.x) < 0.45) { c.st = 'hang'; c.tm = 0; c.bx = bx; c.hr = r; c.face = f; c.x = bx - f * 0.24; c.y = fy(r) + REACH; c.vx = c.vy = 0; emit(w, 'grab', c.x, c.y); return; }
          }
        }
      }
      if (c.y > 11.5) die(w, c, 'pit');
    } else if (c.st === 'hang') {
      if (!isFloor(at(w, Math.floor(c.bx + c.face * 0.5), c.hr), c.id)) { c.st = 'air'; c.tm = 0; c.top = c.y; c.g = 26; c.vy = 0; }
      else if ((c.buf || (bits & U && c.tm > 7) || (dir === c.face && c.tm > 7))) { c.buf = 0; c.st = 'climb'; c.tm = 0; }
      else if (press & D || (dir === -c.face && c.dirT === 0)) { c.st = 'air'; c.tm = 0; c.vy = 0; c.g = 26; c.top = c.y; c.cool = 26; c.vx = 0; }
    } else if (c.st === 'leap') {
      const k = c.tm / 13, e = 1 - (1 - k) * (1 - k), tx = c.bx - c.face * 0.24;
      c.x = c.sx + (tx - c.sx) * Math.min(1, k * 1.4); c.y = c.sy + (fy(c.hr) + REACH - c.sy) * e;
      if (c.tm >= 13) { c.st = 'climb'; c.tm = 0; c.x = tx; c.y = fy(c.hr) + REACH; emit(w, 'grab', c.x, c.y); }
    } else if (c.st === 'climb') {
      const k = c.tm / 17, x0 = c.bx - c.face * 0.24;
      if (!isFloor(at(w, Math.floor(c.bx + c.face * 0.5), c.hr), c.id)) { c.st = 'air'; c.tm = 0; c.top = c.y; c.g = 26; c.vy = 0; return; }
      c.y = fy(c.hr) + REACH * (1 - Math.min(1, k * 1.35)); c.x = x0 + c.face * 0.6 * Math.max(0, k * 1.6 - 0.6);
      if (c.tm >= 17) { c.st = 'ground'; c.tm = 0; c.y = fy(c.hr); c.x = c.bx + c.face * 0.36; c.top = c.y; c.vx = dir === c.face ? dir * 2 : 0; c.dirT = 20; }
    } else if (c.st === 'swat') {
      if (c.tm === 5) swatHit(w, c);
      if (c.tm >= 17) { c.st = 'ground'; c.tm = 0; c.swatT = w.gentle ? 14 : 0; }
    }
  }

  function swatHit(w, c) {
    const r = rowOf(c.y + 0.1), hx = c.x + c.face * 0.62;
    for (const b of w.baubles) if (b.on && b.r === r && Math.abs(b.x - hx) < 0.75) {
      b.on = 0; w.fallers.push({ k: 'bauble', x: b.x, y: fy(r) - 0.01, vx: c.face * 2.1, vy: 0, roll: 1, r }); emit(w, 'ting', b.x, fy(r));
    }
    for (const g of w.guards) if (g.st !== 'dead' && g.r === r && (g.x - c.x) * c.face > 0 && Math.abs(g.x - c.x) < 1.4) {
      const behind = (c.x - g.x) * g.face < 0;
      if (behind || (g.st === 'stag' && !g.king)) hurt(w, g, c.face, behind ? 2 : 1);
      else emit(w, 'clang', g.x - c.face * 0.4, fy(r) - 0.7);
    }
    const b = w.boss; if (b && b.st === 'rest' && Math.abs(b.x - c.x) < 1.6) { b.anger++; b.st = 'aim'; b.tm = 10; emit(w, 'roar', b.x, 2); }
  }
  function hurt(w, g, dir, n) {
    g.hp -= n; g.x += dir * 0.15; emit(w, 'hit', g.x, fy(g.r) - 0.8);
    if (g.hp <= 0) { g.st = 'dead'; g.tm = 0; g.face = -dir; if (g.opens) for (const q of w.gates) if (q.id === g.opens) q.perma = 1; emit(w, 'topple', g.x, fy(g.r)); }
    else { g.st = 'idle'; g.tm = 0; g.cool = 34; }
  }
  function touchLoose(w, c, r) { const k = r * COLS + c; if (w.grid[k] === '~' && w.loose[k] === undefined) { w.loose[k] = 0; emit(w, 'creak', c + 0.5, fy(r)); } }
  function smash(w, c, r) { w.grid[r * COLS + c] = ' '; w.fallers.push({ k: 'slab', x: c + 0.5, y: fy(r), vx: 0, vy: 3, r }); emit(w, 'smash', c + 0.5, fy(r)); }
  function spikesAt(w, c, landed) {
    const r = rowOf(c.y + 0.1);
    for (const s of w.lv.objs.spikes || []) if (s[1] === r && Math.abs(s[0] + 0.5 - c.x) < 0.46 && (landed || Math.abs(c.vx) > 2.4)) die(w, c, 'spikes');
  }
  const jawOpen = (w, j) => { const u = ((w.t * DT + (j.ph || 0)) % 1.8) / 1.8; return u < 0.1 ? 0 : u < 0.3 ? (u - 0.1) / 0.2 : u < 0.93 ? 1 : (1 - u) / 0.07; };

  function guardsStep(w) {
    for (const g of w.guards) {
      g.tm++; if (g.cool) g.cool--;
      if (g.st === 'dead') continue;
      const seen = w.cats.filter(c => c && c.st !== 'out' && c.st !== 'dead' && Math.abs(c.y - fy(g.r)) < 0.95 && c.y < fy(g.r) + 0.1 && Math.abs(c.x - g.x) < 3.4 &&
        !w.gates.some(q => q.r === g.r && q.h < 0.5 && (q.c + 0.5 - c.x) * (q.c + 0.5 - g.x) < 0))
        .sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x));
      const c = seen[0];
      if (g.st === 'idle') {
        if (!c) { g.turn = 0; continue; }
        const f = c.x > g.x ? 1 : -1, d = Math.abs(c.x - g.x);
        if (f !== g.face) { if (++g.turn > 22) { g.face = f; g.turn = 0; } continue; }
        g.turn = 0;
        if (d > 1.2) { const nx = g.x + f * 1.15 * DT; if (Math.abs(nx - g.home) < (g.king ? 0.9 : 1.3) && floorAt(w, nx + f * 0.3, g.r, MOON)) g.x = nx; }
        else if (!g.cool) { g.st = 'wind'; g.tm = 0; emit(w, 'wind', g.x, fy(g.r) - 1.2); }
      } else if (g.st === 'wind' && g.tm >= windUp(w)) {
        g.st = 'strike'; g.tm = 0;
        for (const k of w.cats) {
          if (!k || k.echo || k.st === 'out' || k.st === 'dead' || Math.abs(k.y - fy(g.r)) > 0.95 || (k.x - g.x) * g.face < 0 || Math.abs(k.x - g.x) > 1.5) continue;
          if ((k.st === 'swat' || k.swatT) && (g.x - k.x) * k.face > 0) { g.st = 'stag'; emit(w, 'parry', (g.x + k.x) / 2, fy(g.r) - 0.7); }
          else die(w, k, 'guard');
        }
        if (g.st === 'strike') emit(w, 'whoosh', g.x, fy(g.r) - 0.7);
      } else if (g.st === 'strike' && g.tm > 14) { g.st = 'idle'; g.cool = 26; g.tm = 0; }
      else if (g.st === 'stag' && g.tm > (g.king ? 16 : 62)) { g.st = 'idle'; g.cool = 10; g.tm = 0; }
    }
  }
  function fallersStep(w) {
    for (const f of w.fallers) {
      if (f.dead) { f.dead++; continue; }
      f.x += f.vx * DT;
      if (f.roll) { if (floorAt(w, f.x, f.r, LUNA) && f.x > 0.2 && f.x < 9.8) continue; f.roll = 0; f.vx *= 0.35; }
      const y0 = f.y; f.vy = Math.min(14, f.vy + 24 * DT); f.y += f.vy * DT;
      const cc = Math.floor(f.x);
      for (const g of w.guards) if (g.st !== 'dead' && Math.abs(g.x - f.x) < 0.7 && f.y > fy(g.r) - 1.3 && y0 <= fy(g.r)) { hurt(w, g, g.face * -1, 9); f.dead = 1; emit(w, 'shatter', f.x, f.y, { b: f.k }); }
      if (!f.dead) for (let r = 0; r < ROWS; r++) if (y0 < fy(r) && f.y >= fy(r) && r > f.r && isFloor(at(w, cc, r), LUNA)) {
        f.y = fy(r); f.dead = 1; emit(w, 'shatter', f.x, f.y, { b: f.k });
        for (const p of w.plates) if (p.r === r && Math.abs(p.c + 0.5 - f.x) < 0.7 && !p.jam) { p.jam = 1; emit(w, 'plate', p.c + 0.5, fy(r)); }
        if (at(w, cc, r) === '%') smash(w, cc, r); else touchLoose(w, cc, r);
        break;
      }
      if (f.y > 12) f.dead = 99;
    }
    w.fallers = w.fallers.filter(f => !(f.dead > 50));
  }
  function bossStep(w, active) {
    const b = w.boss, c = w.cats[active]; b.tm++;
    const lead = bossLead(w);
    if (b.st === 'aim') {
      if (b.tm < lead - 26) { b.x += (c.x - b.x) * 0.14; b.r = Math.min(4, Math.max(0, rowOf(c.y + 0.1))); }
      if (b.tm === lead - 26) emit(w, 'wind', b.x, 1);
      if (b.tm >= lead) {
        b.tm = 0; b.slams++;
        if (c.st === 'sit' && c.tm > 6 && Math.abs(c.x - b.x) < 1.3) {
          b.x = c.x;                                   // he has to be met a little higher each time
          if (b.r <= 4 - b.sniffs) { b.st = 'sniff'; b.sniffs++; emit(w, 'sniff', b.x, c.y); } else { b.st = 'huff'; emit(w, 'huff', b.x, c.y); }
        }
        else { b.st = 'rest'; emit(w, 'slam', b.x, fy(b.r)); if (Math.abs(c.x - b.x) < 0.85 && Math.abs(c.y - fy(b.r)) < 1.6) die(w, c, 'paw'); }
      }
    } else if ((b.st === 'rest' || b.st === 'huff') && b.tm > 54) { b.st = 'aim'; b.tm = 0; }
    else if (b.st === 'sniff' && b.tm > 100) { if (b.sniffs >= 3) w.won = 1; else { b.st = 'aim'; b.tm = 0; } }
  }

  // Is the other cat's recorded moment still possible in this version of events?
  function echoHolds(w, c, f) {
    if (Math.abs(f.x - c.x) > 0.7 || Math.abs(f.y - c.y) > 0.9) return false;
    if (f.st === 'ground' || f.st === 'sit' || f.st === 'swat') { const q = rowOf(f.y + 0.1); if (!support(w, f.x, q, f.id) && !support(w, c.x, q, f.id)) return false; }
    if ((f.st === 'hang' || f.st === 'climb') && !isFloor(at(w, Math.floor(f.bx + f.face * 0.5), f.hr), f.id)) return false;
    const r = rowOf(f.y);
    for (const g of w.gates) if (g.h < 0.5 && g.r === r && (g.c + 0.5 - c.x) * (g.c + 0.5 - f.x) < 0) return false;
    return true;
  }

  // One tick. tracks = [lunaFrames, moonFrames]: the tape of both cats, indexed by tick.
  function step(w, bits, active, tracks) {
    w.ev = [];
    const t = w.t, mir = w.lv.mirror;
    for (const id of [active, 1 - active]) {
      const c = w.cats[id]; if (!c) continue;
      const tr = tracks[id], mine = id === active;
      if (mine || mir) { if (tr.length > t) tr.length = t; c.idle = 0; c.echo = 0; if (c.st !== 'out' && c.st !== 'dead') control(w, c, mine ? bits : mirrorBits(bits)); else c.tm++; }
      else {
        const f = tr[t];
        if (f && !f.idle && c.st !== 'dead') {
          if (echoHolds(w, c, f)) {
            const was = c.st; Object.assign(c, f); c.echo = 1;
            if (c.sm >= 0 && w.grid[c.sm] === '%') smash(w, c.sm % COLS, Math.floor(c.sm / COLS));
            if (c.st === 'swat' && c.tm === 5) swatHit(w, c);
            if (c.st === 'out' && was !== 'out') emit(w, 'exit', c.x, c.y, { id });
          } else { tr.length = t; c.echo = 0; c.idle = 1; if (c.st !== 'hang' && c.st !== 'out') { c.st = 'air'; c.vx = 0; c.vy = 0; c.top = c.y; } emit(w, 'break', c.x, c.y, { id }); }
        } else {
          c.echo = 0; c.idle++;
          if (c.st !== 'out' && c.st !== 'dead') control(w, c, 0); else c.tm++;
        }
      }
      if (c.st === 'ground' || c.st === 'sit' || c.st === 'swat') touchLoose(w, Math.floor(c.x), rowOf(c.y + 0.1));
      if (!c.echo && c.st === 'ground') spikesAt(w, c, false);
      if (!c.echo && c.st !== 'out' && c.st !== 'dead') for (const j of w.lv.objs.jaws || [])
        if (jawOpen(w, j) < (w.gentle ? 0.12 : 0.3) && rowOf(c.y) === j.r && Math.abs(j.c + 0.5 - c.x) < 0.4) die(w, c, 'jaws');
      if (c.st !== 'out' && w.lv.objs.yarn && !w.yarn) { const y = w.lv.objs.yarn; if (Math.abs(y[0] + 0.5 - c.x) < 0.6 && Math.abs(fy(y[1]) - c.y) < 0.95) { w.yarn = 1; emit(w, 'yarn', y[0] + 0.5, fy(y[1]) - 0.4); } }
    }
    for (const k in w.loose) if (++w.loose[k] >= looseFor(w)) {
      const c = k % COLS, r = Math.floor(k / COLS); delete w.loose[k]; w.grid[k] = ' ';
      w.fallers.push({ k: 'slab', x: c + 0.5, y: fy(r), vx: 0, vy: 1, r }); emit(w, 'crack', c + 0.5, fy(r));
    }
    for (const p of w.plates) {
      const on = p.jam || w.cats.some(c => c && (!p.heavy || c.id === MOON) && (c.st === 'ground' || c.st === 'sit' || c.st === 'swat') && rowOf(c.y + 0.1) === p.r && Math.abs(c.x - p.c - 0.5) < 0.52 && at(w, p.c, p.r) !== ' ');
      if (on && !p.down) emit(w, 'plate', p.c + 0.5, fy(p.r)); p.down = on ? 1 : 0; if (on && p.latch) p.jam = 1;
    }
    for (const g of w.gates) {
      const open = g.perma || w.plates.some(p => p.down && p.opens === g.id), h0 = g.h;
      g.h = open ? Math.min(1, g.h + 0.07) : Math.max(0, g.h - 1 / (60 * (g.close || 3) * (w.gentle ? 1.5 : 1)));
      if (h0 === 0 && g.h > 0) emit(w, 'gate', g.c + 0.5, fy(g.r)); if (h0 > 0 && g.h === 0) emit(w, 'gateshut', g.c + 0.5, fy(g.r));
    }
    fallersStep(w); if (!w.lost) guardsStep(w); if (w.boss && !w.lost && !w.won) bossStep(w, active);
    if (!w.boss && w.cats.every(c => !c || c.st === 'out')) w.won = 1;
    for (const id of [0, 1]) { const c = w.cats[id]; if (c && !c.echo) tracks[id][t] = { ...c, idle: id === active || mir ? 0 : 1 }; }
    w.t++;
  }

  // A play-through of one room: world + both tapes + snapshots to rewind through.
  class Session {
    constructor(lv, gentle) { this.lv = lv; this.w = createWorld(lv, gentle); this.tracks = [[], []]; this.snaps = [clone(this.w)]; this.active = lv.start ?? (lv.luna ? LUNA : MOON); }
    tick(bits) { this.snaps.length = Math.min(this.snaps.length, Math.floor(this.w.t / 3) + 1); step(this.w, bits, this.active, this.tracks); if (this.w.t % 3 === 0) this.snaps[this.w.t / 3] = clone(this.w);
      const c = this.w.cats[this.active], o = this.w.cats[1 - this.active];     // one cat home: hand over to the other, unless its tape is still playing
      if (c.st === 'out' && c.tm > 24 && o && o.st !== 'out' && o.idle) { this.swap(); this.w.ev.push({ k: 'swap', x: o.x, y: o.y }); }
      return this.w; }
    canSwap() { const o = this.w.cats[1 - this.active]; return !!(o && !this.lv.mirror && o.st !== 'out'); }
    swap() { if (!this.canSwap()) return false; this.active = 1 - this.active; const c = this.w.cats[this.active]; c.bits = 31; c.echo = 0; return true; }
    // Nothing is thrown away until time moves again, so an over-long rewind can be scrubbed forward.
    rewindTo(t) { const i = Math.max(0, Math.min(Math.floor(t / 3), this.snaps.length - 1)); this.w = clone(this.snaps[i]); return this.w.t; }
    last() { return (this.snaps.length - 1) * 3; }
    tapeEnd() { return Math.max(this.tracks[0].length, this.tracks[1].length); }
  }
  // The same room seen from behind: left and right change places. Used for tonight's room.
  function flip(lv) {
    const m = o => ({ ...o, c: 9 - o.c }), O = lv.objs, objs = {};
    for (const k in O) objs[k] = k === 'yarn' ? [9 - O.yarn[0], O.yarn[1]] : k === 'spikes' ? O.spikes.map(s => [9 - s[0], s[1]]) : k === 'guards' ? O.guards.map(g => ({ ...m(g), face: -(g.face || -1) })) : O[k].map(m);
    return { ...lv, rows: lv.rows.map(r => r.split('').reverse().join('').replace(/[<>]/g, q => q === '<' ? '>' : '<')), luna: lv.luna && [9 - lv.luna[0], lv.luna[1]], moon: lv.moon && [9 - lv.moon[0], lv.moon[1]], objs, hints: [], coach: undefined, flipped: 1 };
  }
  const api = { flip, mirrorBits, clone, COLS, ROWS, SLAB, L, R, U, D, P, LUNA, MOON, fy, rowOf, isFloor, at, jawOpen, windUp, bossLead, createWorld, step, Session };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(typeof self !== 'undefined' ? self : globalThis);
