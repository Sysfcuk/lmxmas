// Invariants the game relies on. Run: node test/sim.test.js
const S = require('../js/sim.js'), LV = require('../js/levels.js'), assert = require('assert');
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (const [i, lv] of LV.entries()) {
  assert(lv.rows.length === 5 && lv.rows.every(r => r.length === 10), 'room shape ' + (i + 1));
  let wins = 0, lost = 0;
  for (let k = 0; k < 60; k++) {
    const s = new S.Session(lv), log = []; let b = 0;
    for (let n = 0; n < 2400 && !s.w.won && !s.w.lost; n++) {
      if (n % 9 === 0) { b = [1, 2, 2, 1, 6, 5, 4, 8, 16, 10, 0][Math.floor(rnd() * 11)]; if (rnd() < 0.02 && s.canSwap()) s.swap(); }
      log.push(b); s.tick(b);
      for (const c of s.w.cats) if (c) assert(isFinite(c.x) && c.x > 0.3 && c.x < 9.7 && c.y > 0 && c.y < 13, `room ${i + 1}: cat out of bounds ${c.x},${c.y}`);
      // replay determinism: rewinding and repeating the same input lands in the same place
      if (n === 300 && !s.w.won) {
        const a = s.active, back = s.rewindTo(150), before = s.w.t; assert.strictEqual(back, 150); assert.strictEqual(before, 150); s.active = a;
      }
    }
    wins += s.w.won; lost += !!s.w.lost;
  }
  console.log(`room ${String(i + 1).padStart(2)}  60 random cats: ${wins} got out, ${lost} were lost`);
}
{ const s = new S.Session(LV[0]); for (let i = 0; i < 45; i++) s.tick(2); const x = s.w.cats[0].x; s.rewindTo(0); for (let i = 0; i < 45; i++) s.tick(2); assert.strictEqual(s.w.cats[0].x, x); }
{ const s = new S.Session(LV[0]); for (let i = 0; i < 120; i++) s.tick(2); const x = s.w.cats[0].x; s.rewindTo(30); s.rewindTo(120); assert.strictEqual(s.w.cats[0].x, x); s.rewindTo(30); s.tick(0); assert.strictEqual(s.last(), 30); }
console.log('rewind is exact, and can be scrubbed forward until time moves');
new Function('self', require('fs').readFileSync(__dirname + '/../js/demos.js', 'utf8'))(globalThis);
LV.forEach((lv, i) => { const s = new S.Session(lv); for (const e of DEMOS[i]) if (e === 's') s.swap(); else if (e[0] === 'r') s.rewindTo(e[1]); else if (e[0] === 'a') s.active = e[1]; else for (let n = 0; n < e[1]; n++) s.tick(e[0]); assert(s.w.won, 'walkthrough ' + (i + 1)); });
console.log('all', LV.length, 'walkthroughs reach the end');
LV.forEach((lv, i) => { const s = new S.Session(S.flip(lv)); if (lv.mirror) s.active = 0; for (const e of DEMOS[i]) if (e === 's') s.swap(); else if (e[0] === 'r') s.rewindTo(e[1]); else if (e[0] === 'a') s.active = e[1]; else for (let n = 0; n < e[1]; n++) s.tick(S.mirrorBits(e[0])); assert(s.w.won, 'back to front ' + (i + 1)); });
console.log('and every room can also be won back to front');
const C = require('../js/code.js'); { const kinds = 'LMdykjJbsupqrPQRxyz', tiles = ' =~#%mi<>'; let refused = 0;
  for (let k = 0; k < 3000; k++) { const d = { g: '', o: {} }; for (let i = 0; i < 50; i++) d.g += tiles[Math.floor(rnd() * 9)]; const one = {}; for (let i = 0; i < 50; i++) if (rnd() < 0.3) { const t = kinds[Math.floor(rnd() * kinds.length)]; if ('LMy'.includes(t) && one[t]) continue; one[t] = 1; d.o[i] = t; } if (!Object.keys(d.o).length) d.o[3] = 'd';
    const c = C.encode(d); assert.deepStrictEqual(C.decode('try this: ' + c + ' !'), d); const bad = c.slice(0, 9) + String.fromCharCode(33 + Math.floor(rnd() * 90)) + c.slice(10), q = C.decode(bad); if (!q) refused++; else assert(q.g.length === 50);
    if (k < 60 && !C.problem(d)) { const s = new S.Session(C.level(d)); for (let n = 0; n < 900 && !s.w.won && !s.w.lost; n++) s.tick(Math.floor(rnd() * 32) & (n % 7 ? 27 : 31)); } }
  for (const junk of ['', 'STROUD-', 'STROUD-zz-', '<script>', 'STROUD-0-dAdA', 'STROUD-1-LALB', 'STROUD-' + 'z'.repeat(31) + '-dA']) assert.strictEqual(C.decode(junk), null, junk); console.log('room codes survive the round trip, and junk is refused (' + refused + ' of 3000 damaged codes)'); }
// room VIII: either cat can fall into the shaft, and the other one can always get her out and finish
{ const { Bot } = require('./bots.js'); for (const low of [0, 1]) for (const gentle of [0, 1]) {
  const b = new Bot(7, gentle); b.lead(low); b.to(3.4).until(8, c => S.rowOf(c.y) === 3 && c.st === 'ground').tick(0, 60); assert(b.w.plates[0].jam && !b.w.gates[1].perma); b.to(3.6); assert(b.c.x < 4.3, 'gate holds'); b.swap();
  b.leapOver(2.7).run(8).drop(2).tick(0); b.until(0, () => b.w.guards[0].face === 1); b.duel(); assert(b.w.gates[1].perma); b.drop(1); if (low) b.to(6.5).swap(); else b.to(7); b.to(8.5); b.tick(4).until(0, c => S.rowOf(c.y) === 4 && c.st === 'ground');
  const home = () => b.to(9.3).to(7.7).aim(1, c => c.x < 5.7).aim(1, c => c.x < 3.4).to(1.5).door(); home(); if (S.rowOf(b.c.y) === 3) b.to(6).drop(2); if (!b.w.won) home(); assert(b.w.won); }
console.log('room VIII: whichever cat falls down the shaft, the other can rescue her'); }
