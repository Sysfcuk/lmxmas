// code.js: rooms people build themselves, and the short codes that carry them. No DOM; tested in test/sim.test.js.
// A draft is { g: 50 tile characters, o: { cell: kind } } where cell = row * 10 + column.
(function (root) {
  const S = root.Sim || require('./sim.js'), TILES = ' =~#%mi<>', CELL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwx';
  const LINKS = 'abc', PLATE = 'pqr', HEAVY = 'PQR', GATE = 'xyz', KINDS = 'LMdykjJbsu' + PLATE + HEAVY + GATE;
  const blank = () => ({ g: ' '.repeat(40) + '='.repeat(10), o: { 41: 'L', 48: 'd' } });
  function level(d, name = 'A room of your own') {
    const objs = { doors: [], spikes: [], jaws: [], bales: [], guards: [], baubles: [], plates: [], gates: [] }, lv = { name, objs, hints: [], memory: '', custom: 1, rows: [0, 1, 2, 3, 4].map(r => d.g.slice(r * 10, r * 10 + 10)) };
    for (const k of Object.keys(d.o).map(Number).sort((a, b) => a - b)) {
      const t = d.o[k], c = k % 10, r = Math.floor(k / 10), at = { c, r };
      if (t === 'L') lv.luna = [c, r]; else if (t === 'M') lv.moon = [c, r]; else if (t === 'd') objs.doors.push(at); else if (t === 'y') objs.yarn = [c, r]; else if (t === 'k') objs.spikes.push([c, r]);
      else if (t === 'j' || t === 'J') objs.jaws.push({ ...at, ph: t === 'J' ? 0.9 : 0 }); else if (t === 'b') objs.bales.push(at); else if (t === 's') objs.guards.push({ ...at, face: c < 5 ? 1 : -1 }); else if (t === 'u') objs.baubles.push(at);
      else if (PLATE.includes(t)) objs.plates.push({ ...at, opens: LINKS[PLATE.indexOf(t)] }); else if (HEAVY.includes(t)) objs.plates.push({ ...at, heavy: 1, opens: LINKS[HEAVY.indexOf(t)] }); else if (GATE.includes(t)) objs.gates.push({ ...at, id: LINKS[GATE.indexOf(t)], close: 3 });
    }
    return lv;
  }
  // Why a room cannot be played yet, in words, or '' if it can.
  function problem(d) {
    const v = Object.entries(d.o), lv = level(d), cats = [['Luna', lv.luna], ['Moon', lv.moon]].filter(c => c[1]);
    if (!cats.length) return 'Put a cat in it first';
    for (const [n, [c, r]] of cats) if (!S.isFloor(lv.rows[r][c], n === 'Moon' ? 1 : 0)) return n + ' needs a floor to stand on';
    if (!v.some(e => e[1] === 'd')) return 'It needs a door to leave by';
    for (const g of lv.objs.gates) if (!lv.objs.plates.some(p => p.opens === g.id)) return 'One gate has no bell plate of its colour';
    return '';
  }
  function encode(d) {
    let n = 0n; for (const ch of d.g) n = n * 9n + BigInt(TILES.indexOf(ch));
    return 'STROUD-' + n.toString(36) + '-' + Object.keys(d.o).map(Number).sort((a, b) => a - b).map(k => d.o[k] + CELL[k]).join('');
  }
  // Codes come from other people, so anything unexpected is refused rather than guessed at.
  function decode(s) {
    const m = /STROUD-([0-9a-z]{1,31})-((?:[A-Za-z]{2}){1,50})(?![A-Za-z])/.exec(String(s).slice(0, 2000)); if (!m) return null;
    let n = 0n, g = ''; for (const ch of m[1]) n = n * 36n + BigInt(parseInt(ch, 36));
    for (let i = 0; i < 50; i++) { g = TILES[Number(n % 9n)] + g; n /= 9n; } if (n) return null;
    const o = {}, one = {}; for (let i = 0; i < m[2].length; i += 2) { const t = m[2][i], k = CELL.indexOf(m[2][i + 1]); if (!KINDS.includes(t) || k < 0 || o[k] || ('LMy'.includes(t) && one[t])) return null; one[t] = 1; o[k] = t; }
    return { g, o };
  }
  const api = { blank, level, problem, encode, decode, PLATE, HEAVY, GATE };
  if (typeof module !== 'undefined') module.exports = api; else root.Code = api;
})(typeof self !== 'undefined' ? self : globalThis);
