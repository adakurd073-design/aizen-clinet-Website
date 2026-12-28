// The page: ink art, live figures, wardrobe, songs, photos, helper and downloads. The menu is in menu.js.
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod = (a, n) => ((a % n) + n) % n;
const press = (box, test) => { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', !!test(b)); };
const soon = (run, ms, id) => () => { clearTimeout(id); id = setTimeout(run, ms); };

/* ---------- Speed lines and dots ---------- */
const chance = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77);
const rays = s => {
  const { clientWidth: w, clientHeight: h, dataset: d } = s, phone = innerWidth <= 800 && s.closest('.hero');
  const x = w * (phone ? .5 : d.x), y = h * (phone ? .36 : d.y), far = Math.hypot(w, h), N = +d.n; let p = '';
  for (let i = 0; i < N; i++) {
    const a = (i + chance() * .9) / N * 6.2832, t = .0035 + chance() * .012, r = Math.min(w, h) * d.in * (1 + chance() * .75) * (phone ? 1.15 : 1);
    p += `M${x + Math.cos(a) * r} ${y + Math.sin(a) * r}L${x + Math.cos(a - t) * far} ${y + Math.sin(a - t) * far}L${x + Math.cos(a + t) * far} ${y + Math.sin(a + t) * far}z`;
  }
  return p;
};
const dots = s => {
  const { clientWidth: w, clientHeight: h, dataset: d } = s, g = +d.s; let p = '';
  for (let j = 0; j * g / 2 < h + g; j++) for (let i = 0; i * g < w + g; i++) {
    const x = i * g + (j % 2 ? g / 2 : 0), y = j * g / 2, u = x / w, v = y / h;
    const k = { right: 1 - Math.hypot((u - .62) * 1.5, (v - .45) * 1.15) * 1.25, down: (v - .25) * 1.05, corner: Math.max(0, (u - .72) * 1.5 - v * 1.4) * 1.6 + Math.max(0, (v - .72) * 1.5 - u * .8) }[d.dir];
    const r = Math.max(0, Math.min(1, k)) * g * .4;
    if (r > .7) p += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }
  return p;
};
const ink = s => { s.setAttribute('viewBox', `0 0 ${s.clientWidth} ${s.clientHeight}`); s.innerHTML = `<path fill="${s.dataset.c || '#0f0b18'}" d="${(s.classList.contains('rays') ? rays : dots)(s)}"/>`; };
// Drawn just before they scroll into view, and again when their size changes
const inkSize = new ResizeObserver(list => { for (const e of list) ink(e.target); });
const inkSeen = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { inkSeen.unobserve(e.target); inkSize.observe(e.target); } }, { rootMargin: '600px' });
for (const s of document.querySelectorAll('.rays,.dots')) inkSeen.observe(s);
// The Kurdish sun has 21 rays
$('sun').setAttribute('viewBox', '-100 -100 200 200');
$('sun').innerHTML = `<path d="${Array.from({ length: 21 }, (_, i) => { const a = i / 21 * Math.PI * 2 - Math.PI / 2, p = (r, d) => `${(Math.cos(a + d) * r).toFixed(2)} ${(Math.sin(a + d) * r).toFixed(2)}`; return `M${p(40, -.13)}L${p(100, 0)}L${p(40, .13)}z`; }).join('')}"/><circle r="37"/>`;

/* ---------- Live 3D figures ---------- */
// Drawn by figure.js. If a browser cannot do it, or is too slow, the picture stays.
const actors = [];
const actor = async (box, camera, look, gone) => {
  const lost = () => { const i = actors.indexOf(a); if (i >= 0) actors.splice(i, 1); a.fig?.stop(); a.fig = null; box.classList.remove('live'); gone?.(); };
  const a = { box, look, seen: false, clock: 1.6, slow: 0, drawn: 0, fig: null };
  try {
    const { start } = await import('./figure.js');
    a.fig = start(box, camera, still, () => a.box.classList.add('live'), lost);
  } catch {}
  if (!a.fig) { gone?.(); return a; }
  a.fig.canvas.addEventListener('webglcontextlost', lost); box.append(a.fig.canvas); actors.push(a);
  return a;
};
let before = 0;
const stageLoop = now => {
  requestAnimationFrame(stageLoop);
  const gap = now - before; before = now;
  for (const a of [...actors]) {
    if (!a.seen || gap > 500) { a.slow = a.drawn = 0; continue; }
    const dt = Math.min(gap, 100) / 1000;
    a.clock += dt; a.fig.draw(a.look(dt, a.clock), a.clock);
    // Too slow for a second: draw fewer dots, and in the end go back to the picture.
    a.slow += gap; if (++a.drawn < 60) continue;
    const mean = a.slow / a.drawn; a.slow = a.drawn = 0;
    if (mean > 21 && a.fig.sharp > .75) a.fig.sharp = Math.max(.75, a.fig.sharp * .75); else if (mean > 60) { a.fig.canvas.dispatchEvent(new Event('webglcontextlost')); }
  }
};
if (!still) requestAnimationFrame(stageLoop);
const redraw = a => { if (still && a?.fig) a.fig.draw(a.look(0, a.clock), a.clock); };
// Drag to turn. by(angle) turns, let(speed) runs when the finger lifts.
const turnable = (box, by, let_) => {
  let x = 0, t = 0, v = 0, held = false;
  box.addEventListener('pointerdown', e => { held = true; v = 0; x = e.clientX; t = e.timeStamp; box.setPointerCapture(e.pointerId); let_(null); });
  box.addEventListener('pointermove', e => { if (!held) return; const d = (x - e.clientX) / 95; v = v * .6 + d / Math.max(1, e.timeStamp - t) * 400; x = e.clientX; t = e.timeStamp; by(d); });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, e => { if (held) { held = false; let_(still || e.timeStamp - t > 80 ? 0 : Math.max(-9, Math.min(9, v))); } });
};

/* ---------- The first screen ---------- */
addEventListener('load', async () => {
  let off = 0, held = false;
  const lead = $('lead'), a = await actor(lead, [1.42, 6.2, -.13, 2.35], (dt, t) => { if (!held) off *= Math.exp(-dt * 1.4); return .5 + off + (still ? 0 : Math.sin((t - 1.6) * .5) * .3); });
  if (!a.fig) return;
  a.fig.wear('dragon horns oni flames'); redraw(a);
  turnable(lead, d => { off += d; redraw(a); }, v => { held = v === null; });
  new IntersectionObserver(e => { a.seen = e[0].isIntersecting; }).observe(lead);
});

/* ---------- Wardrobe (shared with the menu) ---------- */
const slotOf = {}, nameOf = {};
for (const [slot, items] of Object.entries(COSMETICS)) for (const [id, n] of Object.entries(items)) { slotOf[id] = slot; nameOf[id] = n; }
let worn = {}, filter = 'New', whole = false, onWear = () => {};
const FIRST = innerWidth <= 800 ? 18 : 20, turn = $('turn');
const setPieces = name => OUTFITS[name][0].split(' ');
const wearing = name => { const p = setPieces(name); return p.length === Object.keys(worn).length && p.every(id => worn[slotOf[id]] === id); };
const wearOnly = ids => { worn = {}; for (const id of ids) worn[slotOf[id]] = id; dress(ids[0]); };
const toggle = id => { const s = slotOf[id]; if (worn[s] === id) delete worn[s]; else worn[s] = id; dress(id); };
const surprise = () => wearOnly(Object.values(COSMETICS).map(o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; }));

// The figure sits in the wardrobe, or in the menu while its Cosmetics part is open.
const AUTO = .35, seats = [turn];
let model = null, yaw = .45, speed = still ? 0 : AUTO, holding = false, plain = false;
const showYaw = () => turn.setAttribute('aria-valuenow', Math.round(mod(yaw, Math.PI * 2) * 180 / Math.PI) % 360);
const seat = () => {
  if (!model?.fig) return;
  const far = b => { const r = b.getBoundingClientRect(); return r.width ? Math.abs(r.top + r.height / 2 - innerHeight / 2) : 1e9; };
  const best = seats.reduce((a, b) => far(b) < far(a) ? b : a), r = best.getBoundingClientRect();
  model.seen = r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  if (best !== model.box) { model.box.classList.remove('live'); model.box = best; best.classList.add('live'); model.fig.move(best); redraw(model); }
};
const spinBox = box => turnable(box, d => { yaw += d; showYaw(); redraw(model); }, v => { holding = v === null; speed = v || 0; });
spinBox(turn);
turn.addEventListener('keydown', e => { const d = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (d) { yaw += d; speed = 0; showYaw(); redraw(model); e.preventDefault(); } });
new IntersectionObserver(async (e, o) => {
  if (!e[0].isIntersecting) return;
  o.disconnect();
  model = await actor(turn, [1.12, 7.4, .2, 2.1], dt => { if (!holding) { speed += (AUTO - speed) * Math.min(1, dt * 1.5); yaw += speed * dt; } return yaw; }, () => { plain = true; dress(); });
  dress(); seat(); redraw(model);
}, { rootMargin: '900px' }).observe($('try'));
addEventListener('scroll', seat, { passive: true }); addEventListener('resize', seat);

$('outfits').innerHTML = Object.keys(OUTFITS).map(n => `<button data-set="${n}">${n}</button>`).join('');
$('outfits').onclick = e => { const n = e.target.dataset.set; if (n) wearOnly(setPieces(n)); };
$('any').onclick = surprise; $('off').onclick = () => wearOnly([]);
for (const b of document.querySelectorAll('[data-wear]')) b.onclick = () => { wearOnly(setPieces(b.dataset.wear)); pick('Kurdish'); $('wardrobe').scrollIntoView(); };
$('slots').innerHTML = ['New', 'Kurdish', ...Object.keys(COSMETICS), 'All'].map(s => `<button>${s}</button>`).join('');
$('slots').onclick = e => e.target.tagName === 'BUTTON' && pick(e.target.textContent);
$('grid').onclick = e => { const b = e.target.closest('button'); if (b) toggle(b.dataset.id); };
$('worn').onclick = e => { const b = e.target.closest('button'); if (b) toggle(b.dataset.id); };
$('more').onclick = () => { const next = $('grid').children.length; whole = true; hang(); $('grid').children[next]?.focus({ preventScroll: true }); };
function pick(slot) { filter = slot; whole = false; press($('slots'), b => b.textContent === slot); hang(); }
function hang() {
  const list = Object.keys(slotOf).filter(id => filter === 'All' || filter === 'New' && FRESH.includes(id) || filter === 'Kurdish' && KURDISH.includes(id) || slotOf[id] === filter);
  const shown = whole || list.length < FIRST + 4 ? list : list.slice(0, FIRST);
  $('grid').innerHTML = shown.map(id => `<button data-id="${id}"><img src="img/${id}.webp" alt="" width="360" height="360" loading="lazy">${nameOf[id]}<small>${slotOf[id]}</small>${FRESH.includes(id) && filter !== 'New' ? '<mark>New</mark>' : ''}</button>`).join('');
  $('more').hidden = shown.length === list.length; $('more').textContent = `Show all ${list.length}`;
  mirror();
}
const mirror = () => {
  press($('grid'), b => worn[slotOf[b.dataset.id]] === b.dataset.id);
  press($('outfits'), b => wearing(b.dataset.set));
};
let shownId = 'pressure';
function dress(id) {
  const ids = Object.values(worn);
  $('worn').innerHTML = ids.map(i => `<li><button data-id="${i}" aria-label="Take off ${nameOf[i]}">${nameOf[i]}</button></li>`).join('') || '<li>Nothing on. Tap a piece.</li>';
  if (id) shownId = id;
  // A picture until the live figure is ready, or for good where 3D does not work
  if (plain || !model?.fig) { const src = `img/${ids.includes(shownId) ? shownId : ids[0] || shownId}.webp`, img = turn.querySelector('img') || turn.appendChild(new Image()); if (!img.src.endsWith(src)) img.src = src; img.alt = ''; }
  model?.fig?.wear(ids.join(' ') || 'none'); redraw(model);
  mirror(); onWear();
}

/* ---------- Songs ---------- */
const player = $('player'), seek = $('seek'), kurdish = s => /[\u0600-\u06ff]/.test(s);
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let song = 0, line = -2, seeking = false;
$('list').innerHTML = SONGS.map((s, i) => `<li><button data-i="${i}"><b${s.name ? ' lang="ckb" dir="rtl"' : ''}>${s.title}</b><span>${s.name ? `${s.name}, in Kurdish` : 'in English'}</span></button></li>`).join('');
const say = n => {
  if (n === line) return; line = n;
  const w = SONGS[song].words, [a, b, c] = $('lyrics').children, put = (el, t = '') => { el.textContent = t; if (kurdish(t)) { el.lang = 'ckb'; el.dir = 'rtl'; } else { el.removeAttribute('lang'); el.removeAttribute('dir'); } };
  put(a, w[n - 1]?.[1]); put(b, w[n]?.[1] || (n < 0 ? SONGS[song].title : '♪')); put(c, w[n + 1]?.[1]);
};
const follow = () => {
  const t = player.currentTime || 0, w = SONGS[song].words;
  let n = -1; while (n + 1 < w.length && w[n + 1][0] <= t) n++;
  say(n); if (!seeking) seek.value = t; $('clock').textContent = clock(seeking ? +seek.value : t);
  if (!player.paused) requestAnimationFrame(follow);
};
const load = i => { song = i; line = -2; player.src = `music/${SONGS[i].id}.m4a`; seek.value = 0; seek.max = 100; press($('list'), b => +b.dataset.i === i); follow(); };
const play = () => player.play().catch(e => { if (e.name !== 'AbortError') $('lyrics').children[1].textContent = 'This song could not play here.'; });
$('list').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (+b.dataset.i === song && !player.paused) return player.pause(); if (+b.dataset.i !== song || !player.src) load(+b.dataset.i); play(); };
$('go').onclick = () => { if (!player.src) load(song); player.paused ? play() : player.pause(); };
player.onloadedmetadata = () => { seek.max = player.duration; };
player.onplay = () => { $('go').textContent = 'Pause'; document.body.classList.add('playing'); requestAnimationFrame(follow); };
player.onpause = () => { $('go').textContent = 'Play'; document.body.classList.remove('playing'); };
player.onended = () => { load((song + 1) % SONGS.length); play(); };
seek.oninput = () => { seeking = true; $('clock').textContent = clock(+seek.value); };
seek.onchange = async () => {
  const to = +seek.value, ready = player.readyState && player.seekable.length && player.seekable.end(0) >= to;
  seeking = false;
  if (!player.src) load(song);
  // Not every connection can jump inside a file, so then take the whole song first
  if (!ready) {
    const going = song, on = !player.paused, whole = await fetch(`music/${SONGS[song].id}.m4a`).then(r => r.blob()).catch(() => null);
    if (!whole || going !== song) return;
    URL.revokeObjectURL(player.src); player.src = URL.createObjectURL(whole); player.currentTime = to; if (on) play();
  } else player.currentTime = to;
  follow();
};
press($('list'), b => +b.dataset.i === 0); say(-1);

/* ---------- Photos ---------- */
const shots = [...$('shots').children], big = $('big');
let shot = 0;
const showShot = i => {
  shot = mod(i, shots.length);
  big.querySelector('img').src = shots[shot].href; big.querySelector('p').textContent = shots[shot].textContent;
};
// The pictures are plain links, so they still open without this script.
$('shots').onclick = e => { const a = e.target.closest('a'); if (a && !e.ctrlKey && !e.metaKey) { e.preventDefault(); showShot(shots.indexOf(a)); big.showModal(); } };
big.onclick = e => { const go = e.target.dataset.go; if (e.target === big || go === '0') big.close(); else if (go) showShot(shot + +go); };
big.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) showShot(shot + d); };

/* ---------- Copy the sponsor's IP ---------- */
for (const b of document.querySelectorAll('.ip')) b.onclick = async () => {
  const word = b.querySelector('i');
  try { await navigator.clipboard.writeText(b.dataset.ip); word.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren(b.querySelector('span')); word.textContent = 'Selected'; }
  setTimeout(() => word.textContent = 'Copy IP', 2000);
};

/* ---------- AI helper ---------- */
const talk = [], sorry = { slow: 'That was a lot of questions. Wait a minute, then try again.', long: 'That is too long for me. Try a shorter question.' };
let waiting = false;
const bubble = (text, mine) => { const p = document.createElement('p'); p.textContent = text; if (mine) p.className = 'mine'; $('talk').append(p); $('talk').scrollTop = $('talk').scrollHeight; return p; };
const showHelper = on => {
  $('helper').hidden = !on; $('ask').hidden = on; $('ask').setAttribute('aria-expanded', on);
  // On phones the keyboard would cover the tips, so it waits for a tap.
  $(on ? matchMedia('(hover:hover)').matches ? 'words' : 'shut' : 'ask').focus({ preventScroll: true });
};
const askHelper = async text => {
  text = text.trim(); if (!text || waiting) return;
  waiting = true; $('tips').hidden = true; $('words').value = ''; bubble(text, true);
  const p = bubble('Thinking...'); talk.push({ role: 'user', content: text });
  try {
    // Plain text, so the browser asks no extra permission first
    const r = await fetch(HELPER, { method: 'POST', body: JSON.stringify(talk.slice(-5)), signal: AbortSignal.timeout(30000) });
    const { answer, error } = await r.json();
    if (!answer) throw error;
    p.textContent = answer; talk.push({ role: 'assistant', content: answer });
  } catch (e) { talk.pop(); p.textContent = sorry[e] || 'I cannot answer right now. The Download part of this page has the steps.'; }
  waiting = false; $('talk').scrollTop = $('talk').scrollHeight;
};
$('ask').onclick = () => showHelper(true);
$('shut').onclick = () => showHelper(false);
$('helper').onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') showHelper(false); };
$('say').onsubmit = e => { e.preventDefault(); askHelper($('words').value); };
// On small screens the button would cover these
const under = new Set(), cover = new IntersectionObserver(list => { for (const e of list) under[e.isIntersecting ? 'add' : 'delete'](e.target); $('ask').classList.toggle('away', under.size > 0); }, { rootMargin: '-60% 0px 0px' });
for (const q of ['.hero .act', '#stage', '#deck', '#model .act', 'footer']) cover.observe(document.querySelector(q));
$('tips').onclick = e => { if (e.target.tagName === 'BUTTON') askHelper(e.target.textContent); };

/* ---------- Downloads ---------- */
$('files').innerHTML = FILES.map(([mc, v, java, loader, mb]) => `<li${v === RELEASE ? ' class="new"' : ''}><a href="download/aizen-client-${v}-mc${mc}.jar" download><small>Minecraft</small><b>${mc}</b><span>Aizen Client ${v}</span><small>${mb} MB, Java ${java}+, Loader ${loader}+</small>${v === RELEASE ? '<i>Download</i>' : ''}</a></li>`).join('');
$('sums').innerHTML = FILES.map(([mc, v, , , , sum]) => `<dt>${mc} (${v})</dt><dd><code>${sum}</code></dd>`).join('');

pick('New'); wearOnly(setPieces('Neon Runner'));
