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
