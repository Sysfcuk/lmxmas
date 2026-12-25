// Finds places a cat can get into but never out of, even with every gate open and every soldier gone.
// Explores each room with real inputs from the real physics. Run: node test/traps.js [room]
const S = require('../js/sim.js'), LV = require('../js/levels.js'), { L, R, U, D } = S;
const HOLD = [[[L, 10]], [[R, 10]], [[L, 24]], [[R, 24]], [[L, 60]], [[R, 60]], [[U, 3]], [[D, 40]], [[D, 4], [0, 6], [D, 40]], [[L, 14], [0, 20], [D, 4], [0, 6], [D, 40]], [[R, 14], [0, 20], [D, 4], [0, 6], [D, 40]], [[L | D, 40]], [[R | D, 40]], [[L | U, 40]], [[R | U, 40]], [[L, 16], [L | U, 40]], [[R, 16], [R | U, 40]], [[L, 26], [L | U, 40]], [[R, 26], [R | U, 40]]];
function explore(i, id) {
  const lv = { ...LV[i], mirror: 0, boss: 0, objs: { ...LV[i].objs, jaws: [], guards: [] } }, w0 = S.createWorld(lv, 1); if (!w0.cats[id]) return null; w0.cats[1 - id] = null; w0.gates.forEach(g => { g.perma = 1; g.h = 1; });
  const doors = lv.objs.doors || []; if (!doors.length) return null;
  const key = w => { const c = w.cats[id]; return Math.floor(c.x * 2) + ',' + S.rowOf(c.y + 0.1) + '|' + w.grid.join(''); }, nodes = new Map(), q = [];
  const add = (w, from) => { const k = key(w); if (!nodes.has(k)) { nodes.set(k, { w, from: [], home: false }); q.push(k); } if (from) nodes.get(k).from.push(from); };
  const settle = w => { const t = [[], []]; for (let n = 0; n < 150 && !w.lost && (n < 6 || !['ground', 'sit'].includes(w.cats[id].st) || Math.abs(w.cats[id].vx) > 0.02) && w.cats[id].st !== 'out'; n++) S.step(w, w.cats[id].st === 'hang' ? U : 0, id, t); return w; };
  add(settle(S.clone(w0)));
  while (q.length && nodes.size < 9000) {
    const k = q.shift(), n = nodes.get(k), c = n.w.cats[id];
    if (doors.some(d => Math.abs(d.c + 0.5 - c.x) < 0.65 && S.fy(d.r) === c.y)) { n.home = true; }
    for (const seq of HOLD) { const w = S.clone(n.w), t = [[], []]; for (const [b, m] of seq) for (let j = 0; j < m && !w.lost && w.cats[id].st !== 'out'; j++) S.step(w, b, id, t); if (w.cats[id].st === 'out') { n.home = true; continue; } settle(w); if (!w.lost && w.cats[id].st !== 'out') add(w, k); }
    if (id === 0 && n.w.grid.includes('%')) { const w = S.clone(n.w); w.grid = w.grid.map(x => x === '%' ? ' ' : x); add(settle(w), k); } // Moon can do this for her
  }
  const ok = new Set(), st = [...nodes].filter(([, n]) => n.home).map(([k]) => k); while (st.length) { const k = st.pop(); if (ok.has(k)) continue; ok.add(k); for (const f of nodes.get(k).from) if (!ok.has(f)) st.push(f); }
  const bad = {}, all = {}; for (const k of nodes.keys()) { const [xy, grid] = k.split('|'), [x, r] = xy.split(',').map(Number), cell = Math.min(9, Math.floor(x / 2)) + ',' + r; all[cell] = (all[cell] || 0) + 1; if (!ok.has(k)) { bad[cell] = bad[cell] || { n: 0, lost: new Set() }; bad[cell].n++; [...grid].forEach((g, j) => { if (g !== w0.grid[j]) bad[cell].lost.add(j % 10 + ',' + Math.floor(j / 10)); }); } }
  const groups = {}; for (const k of nodes.keys()) if (!ok.has(k)) { const [xy, grid] = k.split('|'), g = [...grid].map((c, j) => c !== w0.grid[j] ? j % 10 + ',' + Math.floor(j / 10) : '').filter(Boolean).join(' ') || 'nothing', [x, r] = xy.split(',').map(Number); (groups[g] = groups[g] || new Set()).add(Math.min(9, Math.floor(x / 2)) + ',' + r); }
  return { groups, full: nodes.size >= 9000, size: nodes.size, always: Object.keys(bad).filter(c => bad[c].n === all[c]), sometimes: Object.keys(bad).filter(c => bad[c].n < all[c]) };
}
module.exports = explore;
if (require.main === module) { const only = +process.argv[2]; let bad = 0; LV.forEach((lv, i) => { if (only && only !== i + 1) return; for (const id of [0, 1]) { const r = explore(i, id); if (r) console.log(`${String(i + 1).padStart(2)} ${lv.name} / ${['Luna', 'Moon'][id]}: ${r.size} states. trapped always at [${r.always.join(' ')}], sometimes at [${r.sometimes.join(' ')}]${r.full ? ' (too many states to be sure)' : ''}`);
    if (r && !r.full) for (const c of r.always) if (!(lv.traps || []).some(t => t[0] + ',' + t[1] === c)) { bad++; console.log('   no warning for ' + c); } } }); process.exitCode = bad ? 1 : 0; }
