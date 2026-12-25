// toybox.js: everything beside the story. Tonight's room, the builder, the wardrobe, the album, and moving house.
self.Toybox = function (G) {
  const { $, on, show, save, store } = G, all = (q, f) => document.querySelectorAll(q).forEach(f);
  const page = (head, body, back = box) => { show('box', `<h2>${head}</h2>${body}<div class="row"><button id="back">Back</button></div>`); on('back', back); };
  async function copy(area, b) { area.focus(); area.select(); try { await navigator.clipboard.writeText(area.value); b.textContent = 'Copied'; } catch (e) { let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* no */ } b.textContent = ok ? 'Copied' : 'Press and hold the text to copy'; } }

  function box() {
    Sound.play(0);
    page('The toy box', `<div class="toys">${[['t1', 'Tonight’s room', 'A new one every day'], ['t2', 'Dress up', `${Art.HATS.filter(G.has).length} of ${Art.HATS.length} hats`], ['t3', 'Build a room', 'And send it to someone'], ['t4', 'Album', 'Every photo so far'], ['t5', 'Postcard', 'To keep or to post'], ['t6', 'Settings', 'Gentle mode, controls, sound'], ['t7', 'Move your progress', 'To another phone']].map(([i, t, d]) => `<button id="${i}">${t}<small>${d}</small></button>`).join('')}</div>`, G.title);
    [tonight, wardrobe, build, () => album(), G.postcard, settings, move].forEach((f, i) => on('t' + (i + 1), f));
  }
  function settings() { page('Settings', G.setsHTML()); G.bindSets(); }

  // ------------------------------------------------------------ tonight's room: one a day, with a twist
  const dayOf = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const TWISTS = [['Through the looking glass', 'The whole room is back to front', { flip: 1 }], ['By lamplight', 'Someone has put the lights out', { dark: 1 }], ['No globe', 'Tonight nothing can be rewound', { steady: 1 }]];
  const NEEDS_GLOBE = [3, 9, 12];       // rooms that cannot be finished without rewinding
  function choose(day) {
    const r = Art.rng((day * 7919) % 2147483646 + 1); r(); r(); const tw = Math.floor(r() * 3), pool = LEVELS.map((_, i) => i).filter(i => i !== 11 && !(tw === 2 && NEEDS_GLOBE.includes(i)) && (i < 13 ? i <= save.open && (i < 12 || save.open >= 12) : save.open > 3)); return { i: pool[Math.floor(r() * pool.length)], tw };
  }
  function tonight() {
    const day = dayOf(new Date()), o = save.daily || {}; if (o.day !== day || !LEVELS[o.i] || !TWISTS[o.tw]) { save.daily = { ...choose(day), day, best: 0, streak: o.last === day - 1 ? o.streak : 0, last: o.last || 0 }; store(); }
    const d = save.daily, lv = LEVELS[d.i], [n, t, f] = TWISTS[d.tw];
    page('Tonight’s room', `<p class="got"><b>${n}</b><br>${lv.name}. ${t}.</p><img class="stamp" src="img/m${d.i + 1}.jpg" alt="">${`<p class="got">${d.best ? `Done in ${G.mmss(d.best)}. ` : ''}${d.streak ? `${d.streak} ${d.streak > 1 ? 'nights' : 'night'} in a row` : 'The midnight clock does not run in here'}.</p>`}<button class="go" id="go">${d.best ? 'Play it again' : 'Go in'}</button>`, G.title);
    on('go', () => G.play(d.i, false, { kind: 'daily', lv: f.flip ? Sim.flip(lv) : { ...lv, hints: [], coach: undefined }, name: n, say: t, leave: tonight, ...f }));
  }

  // ------------------------------------------------------------ after a special room
  function done(sp, s, spent) {
    if (sp.kind === 'daily') { const d = save.daily, first = !d.best; d.best = d.best ? Math.min(d.best, spent) : spent; if (first && d.last !== d.day) { d.streak = (d.streak || 0) + 1; d.last = d.day; } store(); Sound.fx('bell'); const i = d.i;
      show('card', `<div class="polaroid"><img src="img/m${i + 1}.jpg" alt=""><p>${sp.name}, in ${G.mmss(spent)}</p></div><p class="got">${d.streak} ${d.streak > 1 ? 'nights' : 'night'} in a row. Another room tomorrow.</p><div class="row"><button id="b2">Play again</button><button class="go" id="b1">Home</button></div>`); on('b1', G.title); on('b2', () => G.play(i, false, sp)); return; }
    Sound.fx('bell'); if (sp.mine) { save.built = sp.code; store(); }
    show('card', `<div class="sheet"><h2>${sp.mine ? 'It can be done' : 'You got out'}</h2><p>${sp.mine ? `You did it in ${G.mmss(spent)}, so it is fair to send. Copy this and paste it to someone who has the game. They open it from Build a room.` : `In ${G.mmss(spent)}.`}</p>${sp.mine ? '<textarea id="code" readonly rows="3" aria-label="Room code"></textarea><button class="go" id="cp">Copy the code</button>' : ''}<div class="row"><button id="b2">Play again</button><button id="b1">${sp.mine ? 'Keep building' : 'Leave'}</button></div></div>`);
    if (sp.mine) { $('code').value = sp.code; on('cp', () => copy($('code'), $('cp'))); } on('b1', sp.leave); on('b2', () => G.play(0, false, sp));
  }

  // ------------------------------------------------------------ the wardrobe
  function wardrobe(who = 0) {
    const n = G.total();
    page('Dress up', `<div class="mirror">${[0, 1].map(k => `<button class="${k === who ? 'on' : ''}" data-who="${k}"><img src="${Art.portrait(k, save.hats[k]).toDataURL()}" alt="">${['Luna', 'Moon'][k]}</button>`).join('')}</div><div class="hats">${Art.HATS.map((h, i) => `<button data-h="${i}" aria-pressed="${save.hats[who] === i}" ${G.has(h) ? '' : 'disabled'}>${h.name}<small>${!G.has(h) ? h.quest ? 'Finish the quest' : `${h.need} crowns` : save.hats[who] === i ? 'Wearing it' : 'Try it on'}</small></button>`).join('')}</div><p class="got">You have ${n} crowns.</p>`);
    all('[data-who]', b => b.addEventListener('click', () => wardrobe(+b.dataset.who))); all('[data-h]', b => b.addEventListener('click', () => { save.hats[who] = +b.dataset.h; store(); G.dress(); Sound.meow(who); wardrobe(who); }));
  }

  // ------------------------------------------------------------ the album
  const mine = () => LEVELS.map((_, i) => i).filter(i => save.best[i]);
  function album(i = -1) {
    const m = mine(); if (!m.length) return page('Album', '<p class="got">Every room you finish leaves a photo here. None yet.</p>');
    if (i < 0) { page('Album', `<div class="album">${m.map(k => `<button data-m="${k}" style="background-image:url(img/m${k + 1}.jpg)" aria-label="${LEVELS[k].memory}"></button>`).join('')}</div><p class="got">${m.length} of ${LEVELS.length} photos</p>`); all('[data-m]', b => b.addEventListener('click', () => album(+b.dataset.m))); return; }
    const at = m.indexOf(i), go = k => album(m[(at + k + m.length) % m.length]);
    show('box', `<div class="polaroid"><img src="img/m${i + 1}.jpg" alt=""><p>${LEVELS[i].memory}</p></div><div class="row"><button id="pv" aria-label="Previous photo">◀</button><button class="go" id="bk">Album</button><button id="nx" aria-label="Next photo">▶</button></div>`); on('pv', () => go(-1)); on('nx', () => go(1)); on('bk', () => album());
  }

  // ------------------------------------------------------------ moving house
  const FIELDS = { clock: [0, 3600], open: [0, 13], extra: [0, 999], seen: [0, 1] };
  function pack() { return 'PRINCESS-' + btoa(JSON.stringify([save.clock | 0, save.open, save.extra, save.seen ? 1 : 0, LEVELS.map((_, i) => save.yarn[i] ? 1 : 0), LEVELS.map((_, i) => Math.round((save.best[i] || 0) * 10)), save.hats])); }
  function unpack(t) {
    const m = /PRINCESS-([A-Za-z0-9+/=]+)/.exec(String(t).slice(0, 4000)); if (!m) return null; let a; try { a = JSON.parse(atob(m[1])); } catch (e) { return null; }
    const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi; if (!Array.isArray(a) || !Object.values(FIELDS).every(([lo, hi], i) => num(a[i], lo, hi)) || ![4, 5, 6].every(i => Array.isArray(a[i]))) return null;
    if (!a[5].every(v => num(v, 0, 1e6)) || a[6].length !== 2 || !a[6].every(v => Number.isInteger(v) && Art.HATS[v])) return null;
    const n = LEVELS.length; return { clock: a[0] || 1, open: Math.floor(a[1]), extra: Math.floor(a[2]), seen: a[3], yarn: a[4].slice(0, n).map(v => v ? 1 : 0), best: a[5].slice(0, n).map(v => v / 10), hats: a[6] };
  }
  function move() {
    page('Move your progress', '<p class="got">Copy this code, open the game on the other phone, and paste it there.</p><textarea id="mine" readonly rows="4" aria-label="Your progress code"></textarea><button class="go" id="cp">Copy my code</button><p class="got">Or paste a code from another phone. It replaces the progress on this one.</p><textarea id="theirs" rows="3" placeholder="PRINCESS-…" aria-label="Code from another phone"></textarea><button id="use">Use this code</button>');
    $('mine').value = pack(); on('cp', () => copy($('mine'), $('cp'))); let sure = null; on('use', () => { const v = unpack($('theirs').value); if (!v) { $('use').textContent = 'That code is not complete'; sure = null; return; } if (sure !== $('theirs').value) { sure = $('theirs').value; $('use').textContent = 'Tap again to replace this phone’s progress'; return; } Object.assign(save, v); G.dress(); store(); G.map(); });
  }

  // ------------------------------------------------------------ build a room
  const TOOLS = [['=', 'Floor'], ['~', 'Loose'], ['%', 'Cracked'], ['m', 'Beam'], ['i', 'Ice'], ['>', 'Belt'], ['#', 'Wall'], ['L', 'Luna'], ['M', 'Moon'], ['d', 'Door'], ['y', 'Poop'], ['p', 'Bell'], ['P', 'Big bell'], ['x', 'Gate'], ['b', 'Bale'], ['k', 'Icicles'], ['j', 'Teeth'], ['s', 'Soldier'], ['u', 'Bauble'], ['0', 'Rub out']];
  const CYCLE = { p: Code.PLATE, P: Code.HEAVY, x: Code.GATE, j: 'jJ', '>': '><' }, isTile = t => '=~%mi>#'.includes(t);
  let d = null, tool = '=', undo = [], world = null, icons = null, paintOn = 0, last = -1;
  const keep = () => { save.draft = Code.encode(d); store(); }, refresh = () => { world = Sim.createWorld(Code.level(d)); G.paintStill(world.lv, 15, true); };
  function makeIcons() { // each tool pictured with the game's own drawing code
    icons = {}; for (const [t] of TOOLS) { if (t === '0') continue; const q = { g: ' '.repeat(50), o: {} }; if (isTile(t)) q.g = q.g.slice(0, 24) + t + q.g.slice(25); else { q.g = q.g.slice(0, 24) + '=' + q.g.slice(25); q.o[24] = t; }
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96; const k = t === '#' ? 44 : 50, w = Sim.createWorld(Code.level(q)); g.scale(k, k); g.translate(-4.5 + 48 / k, -6 + 88 / k); const A = Art.act(15); g.fillStyle = A.sky[1]; g.fillRect(0, 0, 10, 10); Art.paintTiles(g, 15, w.lv); Art.drawRoom(g, w, 15, 0, { cats: x => w.cats.forEach(p => p && Art.drawCat(x, p, 0)) }); icons[t] = c.toDataURL(); }
  }
  function build() {
    if (!d) d = Code.decode(save.draft || '') || Code.blank(); if (!icons) makeIcons();
    show('build', `<div class="row"><button class="go" id="try">Try it</button><button id="un">Undo</button><button id="cl">Clear</button><button id="ld">Codes</button><button id="bk">Back</button></div><div class="tools">${TOOLS.map(([t, n]) => `<button data-t="${t}" aria-pressed="${t === tool}">${icons[t] ? `<img src="${icons[t]}" alt="">` : '<span>✕</span>'}${n}</button>`).join('')}</div>`);
    $('num').textContent = ''; note('Pick a piece, then tap or drag on the room');
    all('.tools button', b => b.addEventListener('click', () => { tool = b.dataset.t; all('.tools button', q => q.setAttribute('aria-pressed', q === b)); note({ p: 'Tap a bell again to change its colour. It opens gates of that colour', P: 'Only Moon is heavy enough for this one', x: 'Tap a gate again to change its colour', '>': 'Tap a belt again to turn it round', m: 'Only Luna can walk on moonbeams', '%': 'Moon breaks it by landing on it', b: 'Throws Luna two floors up, and Moon one', j: 'Tap again to change the timing' }[tool] || ''); }));
    on('try', attempt); on('un', () => { if (undo.length) { d = undo.pop(); keep(); refresh(); } }); on('ld', load); on('bk', box);
    let sure = 0; on('cl', () => { if (!sure++) { $('cl').textContent = 'Sure?'; return; } push(); d = Code.blank(); keep(); refresh(); $('cl').textContent = 'Clear'; sure = 0; });
    G.layout(); refresh();
  }
  const note = t => { const h = $('hint'); h.textContent = t; h.classList.toggle('show', !!t); }, push = () => { undo.push({ g: d.g, o: { ...d.o } }); if (undo.length > 60) undo.shift(); };
  function attempt() {
    const p = Code.problem(d); if (p) { note(p); Sound.fx('clang'); return; } const code = Code.encode(d); G.play(0, false, { kind: 'custom', mine: 1, code, lv: Code.level(d), name: 'Your room', leave: build });
  }
  function load() {
    page('Open a room', '<p class="got">Paste the code someone sent you.</p><textarea id="code" rows="4" placeholder="STROUD-…" aria-label="Room code"></textarea><button class="go" id="go">Go in</button>', build);
    on('go', () => { const q = Code.decode($('code').value), p = q && Code.problem(q); if (!q || p) { $('go').textContent = q ? 'That room is not finished' : 'That code is not complete'; return; } G.play(0, false, { kind: 'custom', lv: Code.level(q), name: 'A room for you', leave: load }); });
  }
  function put(k, first) {
    const cyc = CYCLE[tool]; let changed = true; const before = { g: d.g, o: { ...d.o } }, tile = ch => { d.g = d.g.slice(0, k) + ch + d.g.slice(k + 1); };
    if (tool === '0') { if (d.o[k]) delete d.o[k]; else if (d.g[k] !== ' ') tile(' '); else changed = false; }
    else if (isTile(tool)) { const now = d.g[k]; if (cyc && first && cyc.includes(now)) tile(cyc[(cyc.indexOf(now) + 1) % cyc.length]); else if (now !== tool && !(cyc && cyc.includes(now))) tile(tool); else changed = false; if (tool === '#') delete d.o[k]; }
    else if (!first) changed = false;
    else { const now = d.o[k]; if (cyc && now && cyc.includes(now)) d.o[k] = cyc[(cyc.indexOf(now) + 1) % cyc.length]; else { if ('LMy'.includes(tool)) for (const q in d.o) if (d.o[q] === tool) delete d.o[q]; d.o[k] = tool; } if (d.g[k] === '#') tile('='); }
    if (changed) { undo.push(before); if (undo.length > 60) undo.shift(); keep(); refresh(); if (first) Sound.fx(tool === '0' ? 'grab' : 'land'); }
  }
  const grid = $('grid'), cell = e => { const r = grid.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / r.width * 10), q = Math.floor((e.clientY - r.top) / r.height * 5); return c < 0 || c > 9 || q < 0 || q > 4 ? -1 : q * 10 + c; };
  grid.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); try { grid.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } paintOn = 1; last = cell(e); if (last >= 0) put(last, true); });
  grid.addEventListener('pointermove', e => { if (!paintOn) return; const k = cell(e); if (k !== last && k >= 0) { last = k; put(k, false); } });
  for (const k of ['pointerup', 'pointercancel']) grid.addEventListener(k, () => { paintOn = 0; });
  function drawBuild(x, time) {
    if (!world) return; x.save(); x.beginPath(); x.rect(0, 0, 10, 10); x.clip(); Art.drawRoom(x, world, 15, time, { cats: g => world.cats.forEach(c => c && Art.drawCat(g, c, time)) });
    x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 0.025; x.setLineDash([0.1, 0.1]); x.beginPath(); for (let i = 1; i < 10; i++) { x.moveTo(i, 0); x.lineTo(i, 10); } for (let i = 1; i < 5; i++) { x.moveTo(0, i * 2); x.lineTo(10, i * 2); } x.stroke(); x.setLineDash([]); if (paintOn && last >= 0) { x.fillStyle = 'rgba(255,226,122,.3)'; x.fillRect(last % 10, Math.floor(last / 10) * 2, 1, 2); } x.restore();
  }
  return { box, tonight, wardrobe, album, build, move, done, drawBuild, settings, pack, unpack, choose, put: (t, k) => { tool = t; put(k, true); }, get draft() { return d; }, set draft(v) { d = v; refresh(); } };
};
