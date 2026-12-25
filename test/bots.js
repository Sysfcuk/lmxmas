// Plays every room from start to finish with scripted paws. Run: node test/bots.js
const S = require('../js/sim.js'), LV = require('../js/levels.js'), assert = require('assert');
const { L, R, U, D, P, fy } = S;
class Bot {
  constructor(i, gentle) { this.i = i; this.s = new S.Session(LV[i], gentle); this.total = 0; this.log = []; }
  get c() { return this.s.w.cats[this.s.active]; }
  get w() { return this.s.w; }
  fail(m) { const c = this.c; throw new Error(`room ${this.i + 1}: ${m} at t=${this.w.t} x=${c.x.toFixed(2)} y=${c.y.toFixed(2)} st=${c.st} lost=${this.w.lost}`); }
  tick(b = 0, n = 1) { while (n--) { const l = this.log[this.log.length - 1]; if (l && l[0] === b) l[1]++; else this.log.push([b, 1]); this.s.tick(b); this.total++; if (this.w.lost) this.fail('lost'); } return this; }
  until(b, f, max = 400) { while (!f(this.c, this.w)) { if (!max--) this.fail('timeout ' + f); this.tick(b); } return this; }
  dir(x) { return x > this.c.x ? R : L; }
  run(x, extra = 0) { const d = this.dir(x); return this.until(d | extra, c => d === R ? c.x >= x : c.x <= x); }
  to(x) { this.run(x); return this.stop(); }
  creep(x) { return this.run(x, D).stop(); }
  stop() { return this.tick(0).until(0, c => Math.abs(c.vx) < 0.01 && c.st === 'ground'); }
  leapOver(x, land) { const d = this.dir(x); this.run(x); this.tick(d | U); this.until(d, c => c.st === 'ground' || c.st === 'hang'); if (this.c.st === 'hang') this.until(d, c => c.st === 'ground'); return this; }
  up(d = 0) { const r = S.rowOf(this.c.y); this.tick(0); this.tick(d | U); this.until(0, c => c.st === 'ground' && S.rowOf(c.y) === r - 1, 80); return this; }
  drop(d) { const r = S.rowOf(this.c.y); this.until(d, c => c.st === 'air' || c.y > fy(r) + 0.05); this.until(D, c => c.st === 'ground' || c.st === 'sit'); this.tick(0); return this; }
  door() { this.stop(); this.tick(U); const a = this.s.active; this.until(0, c => c.st === 'out', 3); return this.until(0, (c, w) => w.won || this.s.active !== a || w.cats[1 - a].echo, 40); }
  swap() { if (!this.s.swap()) this.fail('swap'); this.log.push('s'); return this; }
  rewind(t = 0) { this.s.rewindTo(t); this.log.push(['r', t]); return this; }
  lead(id) { this.s.active = id; this.log.push(['a', id]); return this; }
  swat() { return this.tick(0).tick(P).until(0, c => c.st === 'ground', 30); }
  jaws(c, r, x) { const j = LV[this.i].objs.jaws.find(q => q.c === c && q.r === r); this.stop().until(0, (_, w) => S.jawOpen(w, j) >= 1 && S.jawOpen({ t: w.t - 2 }, j) < 1); return this.run(x); }
  // Imagine it first: hold nothing for n ticks, then b until done(cat) or trouble; do the first n that ends well.
  aim(b, done, ok = () => true, pre = 0) { this.stop(); for (let n = 0; n < 130; n++) { const w = S.clone(this.w), a = this.s.active, tr = [[], []]; let i = 0; const go = q => S.step(w, q, a, tr); for (let k = 0; k < n && !w.lost; k++) go(pre); while (i < 260 && !w.lost && !done(w.cats[a])) { go(b); i++; } if (!w.lost && i < 260 && ok(w.cats[a])) return this.tick(pre, n).tick(b, i); } this.fail('no way to ' + done); }
  // Jump from x onto a bale, then find when to steer d so as to land on floor r.
  bale(x, d, e, r) { this.to(x); this.tick(d | U); this.until(d, c => c.vy < -8, 120); return this.steer(e, r); }
  steer(e, r) { const a = this.s.active; for (let n = 0; n < 70; n++) { const w = S.clone(this.w), tr = [[], []]; let i = 0; for (let k = 0; k < n; k++) S.step(w, 0, a, tr); while (i++ < 150 && !w.lost && w.cats[a].st !== 'ground') S.step(w, e, a, tr); if (!w.lost && w.cats[a].st === 'ground' && S.rowOf(w.cats[a].y) === r) return this.tick(0, n).until(e, c => c.st === 'ground'); } this.fail('cannot steer to floor ' + r); }
  duel() { const g = this.w.guards.find(g => g.st !== 'dead' && g.r === S.rowOf(this.c.y)); const f = g.x > this.c.x ? R : L;
    while (g && this.w.guards.find(q => q.home === g.home && q.r === g.r).st !== 'dead') {
      const q = () => this.w.guards.find(q => q.home === g.home && q.r === g.r);
      this.until(0, () => q().st === 'wind' && q().tm >= S.windUp(this.w) - 8); this.tick(P); this.until(0, () => q().st === 'stag'); this.until(0, c => c.st === 'ground');
      if (Math.abs(q().x - this.c.x) > 1.2) this.run(q().x - (f === R ? 1.1 : -1.1)).stop(); this.tick(f === R ? 0 : 0); this.swat(); } return this; }
}
const plays = [
  b => b.leapOver(3.7).to(7.4).up(L).to(0.5).up(R).leapOver(3.7).to(9.2).to(8.4).up(L).to(1.5).door(),
  b => b.to(5.5).tick(U).until(0, c => c.st === 'ground' && c.y > 2).to(8.5).drop(L).run(8).run(9.3).to(9.4).creep(3.5).drop(L).to(9.4).to(6.5).door(),
  b => { b.up(R).to(4.4).up(L).to(1.5).drop(R).to(7.5).swap().run(8).to(9.4).door(); b.to(7.8).drop(R).to(9.4).door(); },
  b => { b.to(2.5).up(R).to(4.5).drop(L).run(5.3).until(0, c => S.rowOf(c.y) === 2 && c.st === 'ground').drop(R).to(8.6).door(); const T = b.s.tracks[0].findIndex(f => f.x > 5.0 && f.st === 'ground' && S.rowOf(f.y) === 1);
    b.rewind(0); b.lead(0).swap().tick(0, T - 62).run(7.3).to(8.5).door().until(0, (_, w) => w.won, 600); },
  b => { b.to(3.9).swat().tick(0, 60); b.leapOver(4.8).to(9.4); b.drop(L); b.swap(); b.run(8).drop(R); b.until(L, c => c.x < 6.6).stop().duel(); b.drop(L).to(5.5).door(); b.run(8).drop(R).drop(L).to(5.5).door(); },
  b => { b.to(4.5).to(0.4).tick(L, 20).up(R).creep(3.6).to(4.6).tick(R, 25).up(L).run(0.4).tick(L, 30); b.up(R); const j = b.i; b.until(0, (_, w) => S.jawOpen(w, { ph: 0 }) >= 1 && S.jawOpen({ t: w.t - 2 }, { ph: 0 }) < 1); b.to(3.5); b.tick(U).until(0, (_, w) => w.won, 20); },
  b => { b.swap(); b.to(2).jaws(3, 3, 3.9).to(4).jaws(5, 3, 6).to(7.5).swap(); b.to(0.5).up(R).to(8.5).drop(R).to(8.8).run(6.3).to(6.3).jaws(5, 4, 4).to(0.5).to(2.5).door(); b.drop(R).run(6.3).jaws(5, 4, 4).to(2.5).door(); },
  b => { b.leapOver(3.6).to(5.2).tick(0, 60); b.drop(R).tick(0, 1); b.until(0, () => b.w.guards[0].face === 1); b.duel(); b.drop(L); b.to(7); b.swap(); b.leapOver(2.7).run(8).drop(R).drop(L).to(8.5).tick(U).until(0, c => S.rowOf(c.y) === 4 && c.st === 'ground').to(9.3).to(7.3).jaws(6, 4, 5.3).jaws(4, 4, 3.2).to(1.5).door(); b.drop(R).to(7.3).jaws(6, 4, 5.3).jaws(4, 4, 3.2).to(1.5).door(); },
  b => { b.to(1.5).swap().to(9.4).up(L).to(7.5).swap().to(0.5).up(R).to(4.5).up(L).to(2.5).swap().to(5.5).up(R).to(7.5).swap().to(0.5).up(R).to(4.5).to(3.5).door(); b.to(9.4).up(L).to(6.5).door(); },
  b => { const go = b => { b.run(9.2).stop().up(L); b.leapOver(5.15); b.to(0.5); b.up(R).to(9.5).door(); }; go(b); b.rewind(0); b.lead(0).swap(); go(b); b.until(0, (_, w) => w.won, 300); },
  b => { b.swap().to(2.8).swap(); b.to(1.4).up(R).to(6.5).drop(R); b.to(6.6); b.run(b.w.guards[0].x + 1.2).stop(); b.swat(); assert(b.w.guards[0].st === 'dead'); const rest = b => { b.to(7.4).up(R).to(9.4).to(8.4).up(L).run(3.5).stop().creep(1.6).to(0.5).up(R).jaws(2, 1, 3); b.leapOver(3.8).stop().jaws(8, 1, 9.5).door(); }; rest(b); b.to(7.4).up(R).to(8.4).up(L); b.run(6.2); b.leapOver(6.1); b.to(3.5).creep(1.6).to(0.5).up(R).jaws(2, 1, 3).leapOver(3.8).stop().jaws(8, 1, 9.5).door(); },
  b => { const sit = n => b.until(D, (_, w) => w.boss.sniffs === n, 600).until(D, (_, w) => w.boss.st === 'aim' || w.won); const calm = () => b.until(D, (c, w) => w.boss.st === 'rest' || w.boss.st === 'huff').tick(0); sit(1); b.to(4.4); calm(); b.up(L); sit(2); calm(); b.up(R); sit(3); b.until(0, (_, w) => w.won, 200); },
  b => { b.up(R).run(6.3).until(0, c => S.rowOf(c.y) === 4 && c.st === 'ground'); const T = b.s.tracks[0].findIndex(f => f.x > 5.98 && f.st === 'ground' && S.rowOf(f.y) === 3);
    b.rewind(0).swap().to(1.8).tick(0, Math.max(0, T - 50 - b.w.t)).run(6.5).to(9.4); b.swap(); b.to(7.6).up(R).to(9.3).to(8.5).up(L).to(3.5); b.swap(); b.to(7.6).up(R).to(8.4).up(L).to(2.5); b.swap().to(2.5); const t0 = Math.ceil(b.w.t / 3) * 3; b.tick(0, t0 - b.w.t);
    const go = () => { b.up(R).run(8.4).to(9.4).door(); }; go(); b.rewind(t0).lead(0).swap(); go(); b.until(0, (_, w) => w.won, 200); },
  // the five valleys
  b => { const claws = d => b.until(D, c => Math.abs(c.vx) < 0.01 && (c.st === 'sit' || c.st === 'ground')).tick(0), hop = (x, d) => { b.run(x).tick(d | U).until(d, c => c.st === 'ground'); claws(); };
    hop(6.6, R); b.to(8.4); b.leapOver(7.25).stop(); b.drop(R); claws(); b.swap(); b.to(2.4); hop(6.6, R); b.run(7.3).stop().drop(L); claws(); b.to(8.4); b.swap(); b.creep(1.6); b.stop().drop(L); b.to(8.5).door(); b.drop(R).to(8.5).door(); },
  b => { b.aim(R, c => c.x > 5.5); b.run(6.7).tick(R | U).until(R, c => c.st === 'ground').to(9.4); b.drop(L).to(8.4).aim(L, c => c.x < 3); b.until(L, c => S.rowOf(c.y) === 3 && c.st === 'ground').to(1.5).aim(R, c => c.x > 6.5).to(8.5); b.swap().to(3.5).swap(); b.drop(R).to(3).to(1.5).door(); b.to(1.5).door(); },
  b => { b.bale(1.5, R, R, 2).bale(6.5, R, L, 0).to(4.4); b.until(L, c => S.rowOf(c.y) === 2 && c.st === 'ground').to(0.5); b.swap().to(4.2).to(7.5).swap(); b.drop(R).to(7).to(9.5).door(); b.to(9.5).door(); },
  b => { b.leapOver(3.7).to(8.4).to(6.5).tick(L | U).until(0, c => c.vy < -8, 200).steer(R, 3).duel(); b.to(9.4).up(L); b.to(8.4).aim(L, c => c.x < 5.4); b.until(L, c => S.rowOf(c.y) === 3 && c.st === 'ground').to(0.5).drop(R).to(0.6).door(); },
  b => { b.to(4.5).to(0.4).tick(L, 30).up(R); b.aim(R, c => c.x > 4.5).tick(R, 60).stop().up(L); b.until(L | D, () => b.w.cats[1].x > 8.1).tick(L, 90).stop(); b.up(R); b.to(3.5).door(); },
];
let bad = 0; const only = +process.argv[2];
const demos = [];
if (require.main === module) for (const gentle of [0, 1]) plays.forEach((p, i) => { if (only && +only !== i + 1) return; const b = new Bot(i, gentle); try { p(b); if (!b.w.won) b.fail('not won'); if (LV[i].objs.yarn && !b.w.yarn) b.fail('yarn not collected'); if (!gentle) demos[i] = b.log; console.log(`${gentle ? 'soft' : 'ok  '} ${String(i + 1).padStart(2)}  ${LV[i].name.padEnd(24)} ${(b.total / 60).toFixed(1)}s`); } catch (e) { bad++; console.log('FAIL', e.message, only ? e.stack : ''); } });
if (require.main === module && process.argv.includes('--write') && !bad) require('fs').writeFileSync(__dirname + '/../js/demos.js', '// demos.js: written by "node test/bots.js --write". One way through each room: [input bits, ticks], "s" swap, ["r", tick] rewind, ["a", cat] lead.\nself.DEMOS = [\n' + demos.map(d => '  ' + JSON.stringify(d)).join(',\n') + '\n];\n');
if (require.main === module) process.exitCode = bad ? 1 : 0;
module.exports = { Bot, plays };
