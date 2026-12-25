// Drives the real page with real touches. Needs Playwright and a server on :8123 (python3 -m http.server 8123). Run: node test/browser.js [screenshot-dir]
const { chromium } = require('playwright'), assert = require('assert'), dir = process.argv[2];
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', ...o }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('response', r => r.status() >= 400 && errs.push(r.url())); await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__game && __game.mode === 'title'); return p; };
  const p = await open(390, 844), cdp = await p.context().newCDPSession(p), shot = async (q, n) => dir && q.screenshot({ path: `${dir}/${n}.png` });
  const mid = async id => { const r = await p.locator(id).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ ...q, id: i })) });
  const cat = () => p.evaluate(() => { const s = __game.s, c = s.w.cats[s.active]; return { x: c.x, y: c.y, st: c.st, t: s.w.t, a: s.active, lost: s.w.lost }; });
  await p.locator('#b1').tap(); for (let i = 0; i < 4; i++) await p.locator('#b1').tap(); assert.strictEqual(await p.evaluate(() => __game.mode), 'play');
  const right = await mid('#dr'), left = await mid('#dl'), up = await mid('#up'), globe = await mid('#globe');
  // two thumbs: run right, leap the gap
  await touch('touchStart', [right]); await p.waitForFunction(() => __game.s.w.cats[0].x > 3.5); await touch('touchStart', [right, up]); await p.waitForFunction(() => __game.s.w.cats[0].st === 'air'); await shot(p, 'leap'); await touch('touchEnd', []);
  await p.waitForFunction(() => __game.s.w.cats[0].st === 'ground'); let c = await cat(); assert(c.x > 5.8 && !c.lost, 'cleared the gap: ' + JSON.stringify(c));
  // hold the globe: time runs back; let go: it waits
  await touch('touchStart', [globe]); await p.waitForTimeout(350); await shot(p, 'rewind'); await touch('touchEnd', []); const r = await cat(); assert(r.t < c.t, 'rewound'); await p.waitForTimeout(250); assert.strictEqual((await cat()).t, r.t, 'time waits for a move');
  // slide a thumb from right to left without lifting
  await touch('touchStart', [right]); await p.waitForTimeout(80); await touch('touchMove', [left]); await p.waitForTimeout(200); assert((await p.evaluate(() => __game.s.w.cats[0].face)) === -1, 'slide turns the cat'); await touch('touchEnd', []);
  // drag the tape back, then forward again
  const T = await p.locator('#tape').boundingBox(), y = T.y + T.height / 2, was = await cat(); await touch('touchStart', [{ x: T.x + 60, y }]); await touch('touchMove', [{ x: T.x + 12, y }]); await p.waitForTimeout(120); const back = await cat(); await touch('touchMove', [{ x: T.x + T.width, y }]); await p.waitForTimeout(120); await touch('touchEnd', []); const fwd = await cat(); assert(back.t < 12 && fwd.t > back.t && fwd.t >= was.t - 3, `tape ${was.t} ${back.t} ${fwd.t}`);
  // the walkthrough plays, and hands back
  await p.evaluate(() => { __game.play(3); __game.show_me(); }); await p.waitForFunction(() => __game.s.w.cats[0].st === 'air'); await p.locator('#stop').tap(); assert((await cat()).t < 20, 'my turn');
  // swap
  await p.evaluate(() => __game.play(2)); await p.locator('#swap').tap(); assert.strictEqual((await cat()).a, 1, 'swapped to Moon');
  // no control overlaps another or leaves the screen
  for (const left of [0, 1]) for (const [w, h] of left ? [[390, 844], [844, 390]] : [[320, 568], [360, 640], [390, 844], [430, 932], [768, 1024], [568, 320], [667, 375], [844, 390], [1280, 720]]) {
    await p.evaluate(l => { __game.save.left = l; }, left); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(120); const B = {}; for (const id of ['dl', 'dr', 'dd', 'up', 'paw', 'globe', 'swap', 'hint', 'menu']) B[id] = await p.locator('#' + id).boundingBox();
    const k = Object.keys(B); for (const i of k) { const a = B[i]; assert(a.x >= -1 && a.y >= -1 && a.x + a.width <= w + 1 && a.y + a.height <= h + 1, `${i} off screen at ${w}x${h}`); for (const j of k) if (i < j) { const d = B[j], ox = Math.min(a.x + a.width, d.x + d.width) - Math.max(a.x, d.x), oy = Math.min(a.y + a.height, d.y + d.height) - Math.max(a.y, d.y); if (ox > 5 && oy > 5) { console.log(`overlap ${i}/${j} at ${w}x${h}: ${ox.toFixed()}x${oy.toFixed()}`); process.exitCode = 1; } } }
    await shot(p, `size-${w}x${h}${left ? '-left' : ''}`);
  }
  // frame cost on a slow phone
  await p.evaluate(() => { __game.save.left = 0; }); await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => __game.play(8)); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const fps = await p.evaluate(() => new Promise(res => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 2000 ? requestAnimationFrame(f) : res(n / 2); }; f(); })); console.log('frames per second, software rendering, CPU slowed 4x:', fps);
  assert.deepStrictEqual(errs, []); console.log('touch, rewind, swap and layout: ok'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
