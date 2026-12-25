{
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod = (a, n) => ((a % n) + n) % n;
const press = (box, test) => { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', !!test(b)); };

/* ---------- Turning outfit ---------- */
const FRAMES = 30, turn = $('turn');
let at = 0, held = false, lastX = 0, rest = 0, wanted = '';
const showFrame = () => {
  const f = mod(Math.round(at), FRAMES);
  turn.style.backgroundPosition = `${f % 6 * 20}% ${Math.floor(f / 6) * 25}%`;
  turn.setAttribute('aria-valuenow', f * 12);
};
const wearSet = id => {
  wanted = id;
  press($('sets'), b => b.dataset.id === id);
  const img = new Image();
  // Swap only once the new picture is here, so the figure never blinks out.
  img.onload = () => { if (wanted === id) { turn.style.backgroundImage = `url(${img.src})`; $('top').dataset.set = id; } };
  img.src = `img/set-${id}.webp`;
};
$('sets').innerHTML = Object.entries(TURNING).map(([id, n]) => `<button data-id="${id}">${n}</button>`).join('');
$('sets').onclick = e => e.target.dataset.id && wearSet(e.target.dataset.id);
turn.onpointerdown = e => { held = true; lastX = e.clientX; turn.setPointerCapture(e.pointerId); };
turn.onpointermove = e => { if (held) { at -= (e.clientX - lastX) / 14; lastX = e.clientX; showFrame(); } };
turn.onpointerup = turn.onpointercancel = () => { held = false; rest = performance.now(); };
turn.onkeydown = e => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (d) { at += d; rest = performance.now(); showFrame(); e.preventDefault(); }
};
if (!still) setInterval(() => { if (!held && !document.hidden && scrollY < innerHeight && performance.now() - rest > 1500) { at++; showFrame(); } }, 100);
wearSet(Object.keys(TURNING)[0]); showFrame();

/* ---------- Wardrobe (shared with the menu) ---------- */
const slotOf = {}, nameOf = {};
for (const [slot, items] of Object.entries(COSMETICS)) for (const [id, n] of Object.entries(items)) { slotOf[id] = slot; nameOf[id] = n; }
let worn = {}, filter = 'All';
const setPieces = name => OUTFITS[name].split(' ');
const wearing = name => { const p = setPieces(name); return p.length === Object.keys(worn).length && p.every(id => worn[slotOf[id]] === id); };
const wearOnly = ids => { worn = {}; for (const id of ids) worn[slotOf[id]] = id; drawWorn(); };
const toggle = id => { const s = slotOf[id]; if (worn[s] === id) delete worn[s]; else worn[s] = id; drawWorn(); };
const surprise = () => wearOnly(Object.values(COSMETICS).map(o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; }));

$('outfits').innerHTML = Object.keys(OUTFITS).map(n => `<button data-set="${n}">${n}</button>`).join('')
  + '<button class="act" data-do="any">Surprise me</button><button class="act" data-do="off">Take all off</button>';
$('outfits').onclick = e => { const d = e.target.dataset; if (d.set) wearOnly(setPieces(d.set)); else if (d.do) d.do === 'any' ? surprise() : wearOnly([]); };
$('worn').innerHTML = Object.keys(COSMETICS).map(s => `<button data-slot="${s}"></button>`).join('');
$('worn').onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.slot); };
$('slots').innerHTML = ['All', ...Object.keys(COSMETICS)].map(s => `<button>${s}</button>`).join('');
$('slots').onclick = e => e.target.tagName === 'BUTTON' && pick(e.target.textContent);
$('grid').onclick = e => { const b = e.target.closest('button'); if (b) toggle(b.dataset.id); };

function pick(slot) {
  filter = slot;
  press($('slots'), b => b.textContent === slot);
  $('grid').innerHTML = Object.keys(slotOf).filter(id => slot === 'All' || slotOf[id] === slot)
    .map(id => `<button data-id="${id}"><img src="img/${id}.webp" alt="" width="360" height="360" loading="lazy">${nameOf[id]}<small>${slotOf[id]}</small></button>`).join('');
  drawWorn();
}
function drawWorn() {
  press($('grid'), b => worn[slotOf[b.dataset.id]] === b.dataset.id);
  press($('outfits'), b => b.dataset.set && wearing(b.dataset.set));
  for (const b of $('worn').children) {
    const id = worn[b.dataset.slot];
    b.innerHTML = `${id ? `<img src="img/${id}.webp" alt="" width="360" height="360">` : '<i></i>'}${b.dataset.slot}<b>${id ? nameOf[id] : 'Empty'}</b>`;
  }
  if ($('rows').children.length) drawValues();
}

/* ---------- Menu state ---------- */
const state = {}, stage = $('stage');
for (const [, , , list] of TABS) if (Array.isArray(list)) for (const [n, , v] of list) state[n] = v;

// Each tab becomes rows of { name, about, get, act, kind }
const rowsOf = list => {
  if (list === 'outfits') return [
    ...Object.keys(OUTFITS).map(n => ({ name: n + ' Set', about: setPieces(n).map(id => nameOf[id]).join(', ') + '.', get: () => wearing(n), act: () => wearOnly(wearing(n) ? [] : setPieces(n)), sw: true })),
    { name: 'Surprise Me', about: 'A random outfit every tap.', get: () => 'Roll', act: surprise },
    { name: 'Take All Off', about: 'Removes every cosmetic.', get: () => 'Clear', act: () => wearOnly([]) },
  ];
  if (list === 'cosmetics') return [
    ...Object.entries(COSMETICS).map(([s, o]) => ({
      name: s, about: `Tap to go through ${Object.keys(o).length} choices. They show up in the wardrobe below.`, get: () => nameOf[worn[s]] || 'Off',
      act: () => { const k = [undefined, ...Object.keys(o)], v = k[(k.indexOf(worn[s]) + 1) % k.length]; if (v) worn[s] = v; else delete worn[s]; drawWorn(); },
    })),
    { name: '3D preview', about: 'See your cosmetics on a figure you can turn.', get: () => 'Open', act: () => $('wardrobe').scrollIntoView() },
  ];
  return list.map(([name, about, v, choices]) => ({
    name, about, get: () => state[name], sw: typeof v === 'boolean',
    act: () => {
      if (choices === 'done') return setOpen(false);
      if (choices === 'copy') return navigator.clipboard?.writeText('128 71 -342').then(() => { $('about').textContent = 'Copied: 128 71 -342'; }, () => {});
      state[name] = choices ? choices[(choices.indexOf(state[name]) + 1) % choices.length] : !state[name];
      drawValues(); apply();
    },
  }));
};

/* ---------- Ring of diamonds ---------- */
const ring = $('ring'), N = TABS.length, STEP = Math.PI * 2 / N;
let tab = 0, rot = 0, goal = 0, rows = [], spinning = false;
const gems = TABS.map(([k, n], i) => {
  const b = document.createElement('button');
  b.innerHTML = `${k}<span>${n}</span>`; b.dataset.i = i; b.setAttribute('aria-label', n);
  ring.append(b); return b;
});
const dust = Array.from({ length: 26 }, (_, i) => { const d = document.createElement('div'); d.className = 'dust'; d.w = (i * 7.31) % (Math.PI * 2); d.r = .93 + (i * 37 % 15) / 100; ring.append(d); return d; });
const place = (el, a, r, big) => {
  const w = ring.clientWidth, h = ring.clientHeight, z = (Math.cos(a) + 1) / 2;
  const x = w / 2 - Math.sin(a) * Math.min(w * .39, 330) * r, y = h * .46 + Math.cos(a) * h * .31 * r;
  const k = big ? .66 + z * z * .8 : 1;
  el.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  el.style.opacity = .6 + z * .4;
  if (big) el.style.setProperty('--k', k), el.style.zIndex = Math.round(z * 10) + 1;
};
// Tabs run counter-clockwise on screen, like in the game.
const drawRing = () => { gems.forEach((b, i) => place(b, -(i * STEP - rot), 1, true)); dust.forEach(d => place(d, d.w + rot, d.r)); };
const spin = () => {
  rot += (goal - rot) * .16;
  if (still || Math.abs(goal - rot) < .002) { rot = goal; spinning = false; } else requestAnimationFrame(spin);
  drawRing();
};
const go = () => { if (!spinning) { spinning = true; requestAnimationFrame(spin); } };
function openTab(i) {
  tab = mod(i, N);
  // Turn the short way round.
  goal = rot + mod(tab * STEP - rot + Math.PI, Math.PI * 2) - Math.PI; go();
  const [, name, about, list] = TABS[tab];
  rows = rowsOf(list);
  $('tab').textContent = name; $('count').textContent = `${rows.length} settings`; $('about').textContent = about;
  $('rows').innerHTML = rows.map((r, n) => `<button data-n="${n}"${r.sw ? ' role="switch"' : ''}><span>${r.name}</span>${r.sw ? '<i></i>' : '<em></em>'}</button>`).join('');
  $('rows').scrollTop = 0; press(ring, b => +b.dataset.i === tab); drawValues();
}
function drawValues() {
  [...$('rows').children].forEach((b, n) => { const v = rows[n].get(); if (rows[n].sw) b.setAttribute('aria-checked', v); else b.lastChild.textContent = v; });
}
const rowAt = e => { const b = e.target.closest('button'); return b && rows[b.dataset.n]; };
$('rows').onclick = e => { const r = rowAt(e); if (r) { $('about').textContent = r.about; r.act(); } };
const explain = e => { const r = rowAt(e); if (r) $('about').textContent = r.about; };
for (const t of ['pointerover', 'focusin']) $('rows').addEventListener(t, explain);

let drag = null, moved = false;
ring.onpointerdown = e => { drag = { x: e.clientX, rot }; moved = false; };
addEventListener('pointermove', e => {
  if (!drag) return;
  const d = e.clientX - drag.x;
  if (Math.abs(d) > 6) moved = true;
  if (moved) { rot = goal = drag.rot - d / 170; drawRing(); }
});
const drop = () => { if (drag && moved) openTab(Math.round(rot / STEP)); drag = null; };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
ring.onclick = e => { const b = e.target.closest('button'); if (b && !moved) openTab(+b.dataset.i); };
$('next').onclick = () => openTab(tab + 1);

function setOpen(on) {
  const inside = stage.contains(document.activeElement);
  stage.classList.toggle('open', on);
  if (on) drawRing(); else layHud();
  if (inside) $(on ? 'done' : 'open').focus({ preventScroll: true });
}
$('done').onclick = () => setOpen(false);
$('open').onclick = () => setOpen(true);

/* ---------- HUD ---------- */
const hud = $('hud'), clicks = [], began = Date.now();
let hits = 0, combo = 0, fps = 60;
const boxes = [['Keystrokes + CPS', 3, 60, ''], ...BOXES].map(([name, x, y, text]) => {
  const el = document.createElement('div');
  if (!text) {
    el.className = 'keys';
    el.innerHTML = ['k0 W', 'k1 A', 'k2 S', 'k3 D'].map(k => `<span class="${k.slice(0, 2)}" data-k="${k[3]}">${k[3]}</span>`).join('')
      + '<span class="h" data-k="L">LMB</span><span class="h" data-k="R">RMB</span><span class="f" data-k=" ">Space</span><span class="f"><b class="cps">0</b> CPS</span>';
  }
  el.title = name; hud.append(el);
  // Phones are too narrow for three boxes side by side at the top.
  if (innerWidth < 700 && x === 50 && y < 25) y += 11;
  const box = { name, x, y, text, el };
  el.onpointerdown = e => { box.grab = [e.clientX, e.clientY, box.x, box.y]; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => {
    if (!box.grab) return;
    const [sx, sy, bx, by] = box.grab, lim = v => Math.max(0, Math.min(100, v));
    box.x = lim(bx + (e.clientX - sx) / Math.max(1, hud.clientWidth - el.offsetWidth) * 100);
    box.y = lim(by + (e.clientY - sy) / Math.max(1, hud.clientHeight - el.offsetHeight) * 100); put(box);
  };
  el.onpointerup = el.onpointercancel = () => { box.grab = null; };
  return box;
});
// 0% sticks to one edge and 100% to the other, so a box never leaves the screen.
const put = b => { b.el.style.left = (hud.clientWidth - b.el.offsetWidth) * b.x / 100 + 'px'; b.el.style.top = (hud.clientHeight - b.el.offsetHeight) * b.y / 100 + 'px'; };
const two = n => String(n).padStart(2, '0');
const fill = () => {
  const now = new Date(), s = Math.floor((Date.now() - began) / 1000);
  while (clicks.length && clicks[0] < Date.now() - 1000) clicks.shift();
  const live = { fps, combo, hits, time: `${two(now.getHours())}:${two(now.getMinutes())}`, session: `${Math.floor(s / 60)}:${two(s % 60)}` };
  for (const b of boxes) if (b.text) { const t = b.text.replace(/\{(\w+)\}/g, (_, k) => live[k]); if (t !== b.last) b.el.innerHTML = b.last = t; }
  hud.querySelector('.cps').textContent = clicks.length;
};
function layHud() { fill(); for (const b of boxes) { b.el.hidden = !state.HUD || !state[b.name]; b.el.style.display = b.el.hidden ? 'none' : ''; if (!b.el.hidden) put(b); } }
const key = (k, on) => hud.querySelector(`[data-k="${k}"]`)?.classList.toggle('down', on);
const playing = () => !stage.classList.contains('open');
stage.addEventListener('pointerdown', e => {
  if (!playing() || e.target.closest('#play,#hud>div')) return;
  clicks.push(Date.now()); hits++; combo++; key(e.button === 2 ? 'R' : 'L', true); fill();
  if (state['Hit marker']) { $('cross').classList.add('hit'); setTimeout(() => $('cross').classList.remove('hit'), 90); }
});
addEventListener('pointerup', () => { key('L', false); key('R', false); });
stage.oncontextmenu = e => { if (playing()) e.preventDefault(); };
const zoom = on => { $('world').style.transform = on && state.Zoom && playing() ? `scale(${{ Low: 2, Normal: 3, High: 5 }[state['Zoom power']]})` : ''; };
const seen = () => { const r = stage.getBoundingClientRect(); return r.top < innerHeight * .7 && r.bottom > innerHeight * .3; };
addEventListener('keydown', e => {
  if (e.code === 'ShiftRight' && !e.repeat && seen()) setOpen(playing());
  if (e.ctrlKey || e.metaKey) return;
  key(e.key.toUpperCase(), true); if (e.key === 'z') zoom(true);
});
addEventListener('keyup', e => { key(e.key.toUpperCase(), false); if (e.key.toLowerCase() === 'z') zoom(false); });
addEventListener('blur', () => { zoom(false); for (const k of hud.querySelectorAll('.down')) k.classList.remove('down'); });
$('zoom').onpointerdown = e => { e.preventDefault(); zoom(true); };
$('zoom').onpointerup = $('zoom').onpointerleave = $('zoom').onpointercancel = () => zoom(false);
$('zoom').oncontextmenu = e => e.preventDefault();
setInterval(() => { if (combo && Date.now() - (clicks.at(-1) || 0) > 2500) combo = 0; if (playing() && !document.hidden) fill(); }, 250);

/* ---------- Drawn block world ---------- */
const view = $('world'), g = view.getContext('2d'), base = document.createElement('canvas'), bg = base.getContext('2d');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
// top of sky, horizon, light on the land, sun or moon height (0 to 1), night?
const SKIES = {
  Morning: ['#6fa8e8', '#ffd9a8', .85, .45], Noon: ['#5b9bf0', '#b9dcff', 1, .12], Sunset: ['#3b2a78', '#ff9a62', .85, .52],
  Night: ['#0c0a2a', '#2a2058', .34, .3, 1], Midnight: ['#05040f', '#15102e', .22, .12, 1], Sunrise: ['#5a4a9c', '#ffb48c', .7, .55],
};
const FOGS = { Normal: null, Purple: '#8a5ad8', Black: '#08060e', White: '#f0edf6', Crimson: '#a02040', Ice: '#9adcf4', Pink: '#f09ac8', Gold: '#e8b850', Green: '#4a9860' };
const rand = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
let W = 0, H = 0, motes = [], cycle = 0;

function drawWorld() {
  if (!W) return;
  const cyc = Object.keys(SKIES), time = state['Sky time'] === 'Fast cycle' ? ['Sunrise', 'Morning', 'Noon', 'Sunset', 'Night', 'Midnight'][Math.floor(cycle) % 6] : state['Sky time'];
  const sky = SKIES[cyc.includes(time) ? time : 'Morning'], wet = /Rain|Thunder/.test(state.Weather);
  const grey = [62, 66, 82], dull = c => wet ? blend(c, blend(grey, [0, 0, 0], sky[4] ? .6 : 0), .6) : c;
  const top = dull(rgb(sky[0])), low = dull(rgb(sky[1])), light = state.Fullbright ? 1 : sky[2] * (wet ? .75 : 1);
  const fogC = FOGS[state['Fog color']] ? blend(rgb(FOGS[state['Fog color']]), [0, 0, 0], sky[4] ? .35 : 0) : low;
  const end = +state['Custom end'], start = Math.min(+state['Custom start'], end - 1);
  const [a, b] = { Normal: [60, 320], Clear: [900, 1000], Light: [10, 230], Thick: [0, 90], 'Very thick': [0, 38], Custom: [start, end] }[state['World fog']];
  const fog = d => Math.max(0, Math.min(1, (d - a) / (b - a)));
  const hz = Math.round(H * .6);
  const grad = bg.createLinearGradient(0, 0, 0, hz); grad.addColorStop(0, css(top)); grad.addColorStop(1, css(low));
  bg.fillStyle = grad; bg.fillRect(0, 0, W, H);
  if (sky[4] && !wet) { bg.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { bg.globalAlpha = .3 + rand(i) * .7; bg.fillRect(Math.floor(rand(i + 200) * W), Math.floor(rand(i + 400) * hz), 1, 1); } bg.globalAlpha = 1; }
  if (!wet) {
    const s = 22, x = Math.round(W * .68), y = Math.round(hz * sky[3] * 1.15);
    bg.fillStyle = sky[4] ? '#cfd3ee40' : '#ffe9a840'; bg.fillRect(x - 5, y - 5, s + 10, s + 10);
    bg.fillStyle = sky[4] ? '#e4e6f6' : '#fff3c4'; bg.fillRect(x, y, s, s);
    if (sky[4]) { bg.fillStyle = '#b9bdd8'; bg.fillRect(x + 4, y + 5, 5, 5); bg.fillRect(x + 13, y + 12, 4, 4); }
  }
  bg.fillStyle = css(blend(low, [255, 255, 255], sky[4] ? .06 : .4), .6);
  for (let i = 0; i < 7; i++) { const x = rand(i + 9) * W, y = hz * (.12 + rand(i + 19) * .4), w = 24 + rand(i + 29) * 40; bg.fillRect(Math.round(x), Math.round(y), Math.round(w), 5); bg.fillRect(Math.round(x + 8), Math.round(y - 4), Math.round(w * .5), 4); }
  if (state['Fog the sky']) {
    const f = fog(200), k = bg.createLinearGradient(0, 0, 0, hz); k.addColorStop(0, css(fogC, f * f)); k.addColorStop(1, css(fogC, Math.min(1, f * 1.3)));
    bg.fillStyle = k; bg.fillRect(0, 0, W, H);
  }
  // Hills from far to near: distance, base height, wave height, block size
  const shade = (hex, d, k = 1) => css(blend(rgb(hex).map(v => v * light * k), fogC, fog(d)));
  [[190, .56, 30, 3], [110, .63, 26, 4], [58, .71, 20, 6], [24, .82, 14, 9]].forEach(([d, y0, amp, u], L) => {
    const tall = c => Math.round((H * y0 - (Math.sin(c * u / 43 + L * 2.1) + Math.sin(c * u / 19 + L * 5)) * amp / 2) / u) * u;
    for (let c = 0; c * u < W; c++) {
      const y = tall(c), x = c * u;
      bg.fillStyle = shade('#6b4a33', d, .8); bg.fillRect(x, y, u, H - y);
      for (let r = 2; r < 9; r++) if (rand(c * 31 + r * 7 + L) > .6) { bg.fillStyle = shade('#6b4a33', d, .62); bg.fillRect(x, y + r * u, u, u); }
      bg.fillStyle = shade('#6aa84a', d, .86 + rand(c + L * 50) * .2); bg.fillRect(x, y, u, u);
      if (L > 1) { bg.fillStyle = shade('#7fc058', d); bg.fillRect(x, y, u, Math.ceil(u / 4)); }
    }
    // Cherry trees, matching the sample biome
    for (let t = 0; t < 9 - L * 1.5; t++) {
      const c = Math.floor((t + rand(t * 3 + L * 11) * .8) * W / u / (9 - L * 1.5)), y = tall(c), x = c * u, h = 4 + Math.floor(rand(t + L * 9) * 2);
      if (L === 3 && x > W * .3 && x < W * .7) continue;
      bg.fillStyle = shade('#4a2c3c', d); bg.fillRect(x, y - h * u, u, h * u);
      for (let i = -3; i <= 3; i++) for (let j = 0; j < 4; j++) {
        if ((Math.abs(i) === 3 && (j === 0 || j === 3)) || (Math.abs(i) === 2 && j === 0)) continue;
        bg.fillStyle = shade('#f3a6c8', d, (1.04 - j * .11) * (.9 + rand(i * 5 + j * 13 + t) * .14)); bg.fillRect(x + i * u, y - (h + 3 - j) * u, u, u);
      }
    }
  });
  paint(0);
}
function paint(dt) {
  g.drawImage(base, 0, 0);
  const kind = state['Air particles'], amount = { Few: .4, Normal: 1, Many: 2.2 }[state['Particle amount']];
  const look = { Snow: ['#fff', 9, 4], Sakura: ['#ffc0dc', 11, 12], Embers: ['#ff9a40', -13, 5], Fireflies: ['#f4ff8a', -2, 6], Reiatsu: ['#a66bff', -18, 2], Stardust: ['#e8dcff', 3, 3] }[kind];
  if (look) {
    g.fillStyle = look[0];
    for (let i = 0; i < Math.min(motes.length, 60 * amount); i++) {
      const m = motes[i]; m.y = mod(m.y + look[1] * m.v * dt, H); m.x = mod(m.x + Math.sin(m.y / 14 + i) * look[2] * dt, W);
      g.globalAlpha = kind === 'Fireflies' || kind === 'Stardust' ? .35 + .65 * Math.abs(Math.sin(performance.now() / 700 + i)) : .9;
      g.fillRect(Math.round(m.x), Math.round(m.y), m.v > 1 ? 2 : 1, kind === 'Reiatsu' ? 4 : m.v > 1.2 ? 2 : 1);
    }
    g.globalAlpha = 1;
  }
  if (/Rain|Thunder/.test(state.Weather)) {
    const t = still ? 0 : performance.now() / 1000; g.fillStyle = '#a8bcec90';
    for (let i = 0; i < 130; i++) g.fillRect(Math.round(rand(i) * W), Math.round(mod(rand(i + 300) * H + t * 230, H)), 1, 6);
    // One soft flash now and then, at most every 7 seconds
    if (state.Weather === 'Thunder' && !state['No lightning flash'] && !still && t % 7 < .12) { g.fillStyle = '#dfe4ff50'; g.fillRect(0, 0, W, H); }
  }
}
let last = 0, count = 0, mark = 0;
const loop = now => {
  requestAnimationFrame(loop);
  count++; if (now - mark > 1000) { fps = Math.round(count * 1000 / (now - mark)); count = 0; mark = now; if (state['Sky time'] === 'Fast cycle' && playing()) { cycle += 1 / 3; drawWorld(); } }
  if (now - last < 40 || document.hidden || !playing() || !onScreen) return;
  paint(Math.min(.1, (now - last) / 1000)); last = now;
};
let onScreen = false;
new IntersectionObserver(e => { onScreen = e[0].isIntersecting; }).observe(stage);

/* ---------- Settings that change the preview ---------- */
const X = {
  Normal: '<path d="M12 3h2v20h-2zM3 12h20v2H3z"/>', Dot: '<path d="M11 11h4v4h-4z"/>',
  Cross: '<path d="M12 3h2v6h-2zM12 17h2v6h-2zM3 12h6v2H3zM17 12h6v2h-6z"/>',
  Diamond: '<path d="M13 4l9 9-9 9-9-9z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12h2v2h-2z"/>',
  Circle: '<circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12h2v2h-2z"/>',
  Aizen: '<path d="M13 3l8 20h-4L13 12 9 23H5zM2 17l22-6-22 8z"/>',
};
function apply() {
  const s = stage.style, on = (sel, v) => { $('menu').querySelector(sel).style.display = v ? '' : 'none'; };
  s.setProperty('--c', COLORS[state['Menu color']]);
  const h = COLORS[state['HUD color']] || '#ff86c8';
  s.setProperty('--h', h);
  s.setProperty('--s', { Small: .82, Normal: 1, Big: 1.25 }[state['HUD size']]);
  s.setProperty('--b', { Off: 'transparent', Light: '#0b041660', Normal: '#0b0416a8', Dark: '#0b0416e8' }[state['HUD background']]);
  s.setProperty('--t', state['Text shadow'] ? '1px 2px #0b0416' : 'none');
  s.setProperty('--x', state['Crosshair color'] ? h : '#fff');
  $('cross').innerHTML = `<svg viewBox="0 0 26 26" fill="currentColor">${X[state.Crosshair]}</svg>`;
  hud.classList.toggle('rainbow', state['HUD color'] === 'Rainbow');
  on('.lights', state['Light beams']); on('.mist', state['Menu fog'] !== 'Off'); $('core').style.display = state['Menu logo'] ? '' : 'none';
  $('menu').querySelector('.mist').style.opacity = state['Menu fog'] === 'Thick' ? 1 : .55;
  for (const d of dust) d.style.display = state['Menu dust'] ? '' : 'none';
  layHud(); drawWorld();
}
const size = new ResizeObserver(() => {
  const cw = stage.clientWidth, ch = stage.clientHeight, px = cw < 700 ? 3 : 4;
  W = view.width = base.width = Math.ceil(cw / px); H = view.height = base.height = Math.ceil(ch / px);
  motes = Array.from({ length: 140 }, (_, i) => ({ x: rand(i + 1) * W, y: rand(i + 77) * H, v: .5 + rand(i + 5) }));
  drawRing(); layHud(); drawWorld();
});

pick('All'); wearOnly(setPieces('Samurai')); openTab(0); rot = goal; apply(); size.observe(stage);
document.fonts?.ready.then(layHud);
if (!still) requestAnimationFrame(loop);
}
