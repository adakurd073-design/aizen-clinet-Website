// The playable copy of the 1.8.0 menu: the ring, the settings, the HUD and a drawn block world. Uses script.js.
{
const stage = $('stage'), menu = $('menu'), panel = $('panel'), ring = $('ring'), hover = matchMedia('(hover:hover)').matches;
const state = {}, was = {}, mine = {};
for (const [n, [, v]] of Object.entries(SETTINGS)) state[n] = v;
Object.assign(state, START);
const helpOf = n => n in slotOf ? { Orbit: 'Circles around you.', Back: 'Worn on your back.', Head: 'Worn on your head.', Face: 'Worn on your face.', Pet: 'Floats beside your shoulder.', Ground: 'Moves with you on the floor.', Aura: 'Surrounds your body.' }[slotOf[n]] : SETTINGS[n][0];
for (const i of document.querySelectorAll('.ico[data-i]')) icon(i, i.dataset.i);
function icon(el, i) { el.style.setProperty('--x', i % 10); el.style.setProperty('--y', Math.floor(i / 10)); return el; }

/* ---------- What each group holds ---------- */
// An entry is { name, kids }. A cosmetic's name is its id.
const wearKids = id => id === 'china' ? ['China Hat color'] : slotOf[id] === 'Orbit' ? ['Orbit speed', 'Orbit range'] : slotOf[id] === 'Aura' ? ['Aura color', 'Glow strength'] : [];
const listed = MENU.flatMap(g => g[3]).filter(r => r[0] === '@' && r[1]).flatMap(r => r.slice(1).split(' '));
const groups = MENU.map(([name, help, sign, rows]) => ({ name, help, sign, entries: rows.flatMap(r => {
  if (r[0] === '@') return (r[1] ? r.slice(1).split(' ') : Object.keys(slotOf).filter(id => !listed.includes(id))).map(id => ({ name: id, kids: wearKids(id) }));
  const [n, kids] = r.split(' > ');
  return [{ name: n, kids: [...(moded(n) ? ['*' + n] : []), ...(kids ? kids.split(', ') : [])] }];
}) }));
// Lists that start with Off or Normal are a switch, with the other choices behind Mode ('*' + name).
function moded(n) { const k = SETTINGS[n][2]; return Array.isArray(k) && (k[0] === 'Off' || k[0] === 'Normal') && typeof k[1] === 'string'; }
const signOf = (n, group) => {
  const s = n.toLowerCase();
  for (const [words, i] of [['crosshair target', 36], ['blur', 37], ['shading', 12], ['color glow', 13], ['sky bright', 12], ['fog', 14], ['zoom', 19], ['time clock', 9], ['music song lyrics', 26], ['skin', 16], ['cape', 3], ['player', 8], ['position', 28], ['fps', 25]]) if (words.split(' ').some(w => s.includes(w))) return i;
  return group.sign;
};

/* ---------- Values ---------- */
const isOn = n => n in slotOf ? worn[slotOf[n]] === n : typeof state[n] === 'boolean' ? state[n] : moded(n) ? state[n] !== SETTINGS[n][2][0] : state[n] > 0;
const kindOf = n => {
  if (n in slotOf) return 'switch';
  const [, v, k] = SETTINGS[n];
  return typeof k === 'string' ? 'act' : typeof v === 'boolean' || moded(n) || k?.[3] ? 'switch' : 'slide';
};
// The numbers of a slider: { list } for steps, else { from, to, unit }
const slider = n => {
  const real = n.replace('*', ''), k = !(real in slotOf) && SETTINGS[real]?.[2];
  if (!Array.isArray(k)) return null;
  if (typeof k[0] === 'number') return { from: k[0], to: k[1], unit: k[2] };
  return { list: n[0] === '*' ? k.slice(1) : k };
};
const textOf = n => { const real = n.replace('*', ''), s = slider(n); return s ? s.list ? (n[0] === '*' && !isOn(real) ? was[real] || s.list[0] : state[real]) : state[real] + s.unit : state[real] === '>' ? '' : state[real]; };
const set = (n, v) => {
  // A color picked here wins over the one from Change colors
  delete mine[{ 'HUD color': 'accent', 'Menu color': 'menu', 'Crosshair color': 'cross', 'Fog color': 'fog' }[n]];
  state[n] = v; refresh(); apply();
};
const flip = n => {
  if (n in slotOf) return toggle(n);
  if (typeof state[n] === 'boolean') return set(n, !state[n]);
  const off = moded(n) ? SETTINGS[n][2][0] : 0;
  if (isOn(n)) { was[n] = state[n]; set(n, off); } else set(n, was[n] || (moded(n) ? SETTINGS[n][2][1] : 100));
};
const tip = t => { $('tip').textContent = t; };
const following = (all, n) => { const k = Object.keys(all); return state[n] = k[(k.indexOf(state[n]) + 1) % k.length]; };
const act = n => {
  const what = SETTINGS[n][2];
  if (what === 'done') return setOpen(false);
  if (what === 'colors') return show('paint');
  if (what === 'closet') return $('wardrobe').scrollIntoView();
  if (what === 'surprise') return surprise();
  if (what === 'naked') return wearOnly([]);
  if (what === 'copy') return navigator.clipboard?.writeText('128 71 -342').then(() => tip('Copied: 128 71 -342'), () => {});
  if (what === 'game') return tip(`${SETTINGS[n][0]} This screen opens in the game.`);
  if (what === 'kurdish') { const next = wearing('Newroz') ? 'Zagros' : 'Newroz'; wearOnly(setPieces(next)); return tip(`Wearing ${next}. Tap again for ${next === 'Zagros' ? 'Newroz' : 'Zagros'}.`); }
  if (what === 'look') {
    const [, trail, steps, color] = OUTFITS[following(OUTFITS, n)];
    Object.assign(state, { Trail: trail, Footsteps: steps, 'Trail color': color, 'Aura color': color }); wearOnly(setPieces(state[n]));
  }
  if (what === 'fight') {
    const [on, hit, kill, marker, ringOn] = FIGHTS[following(FIGHTS, n)];
    for (const b of FIGHT_BOXES) state[b] = on.includes(b);
    Object.assign(state, { 'Hit effect': hit, 'Kill effect': kill, 'Hit marker': marker, 'Combo ring': ringOn });
  }
  refresh(); apply();
};

/* ---------- Cards ---------- */
const title = n => nameOf[n] || n;
const range = n => { const s = slider(n); return `<input type="range" data-r="${n}" min="${s.list ? 0 : s.from}" max="${s.list ? s.list.length - 1 : s.to}" step="1" aria-label="${n.replace('*', '')}${n[0] === '*' ? ' mode' : ''}">`; };
const end = (n, slides) => { const k = slides ? 'slide' : kindOf(n); return k === 'switch' ? `<button class="sw" role="switch" data-s="${n}" aria-label="${title(n)}"></button>` : k === 'slide' ? `<output data-o="${n}"></output>` : `<button class="go" data-a="${n}" aria-label="Open ${n}"><output data-o="${n}"></output><i class="ico" data-i="7"></i></button>`; };
const cardOf = ({ name: n, kids }, group, i) => `<div class="card" data-n="${n}"><div class="face">${n in slotOf ? `<img class="tile" src="img/${n}.webp" alt="" width="360" height="360" loading="lazy">` : `<i class="ico tile" data-i="${signOf(n, group)}"></i>`}`
  + `<div><b>${title(n)}</b>${!(n in slotOf) && !moded(n) && slider(n) ? range(n) : `<small>${helpOf(n)}</small>`}</div>`
  + `${kids.length ? `<button class="chev" aria-expanded="false" aria-controls="kids${i}" aria-label="More for ${title(n)}"><i class="ico" data-i="7"></i></button>` : ''}${end(n)}</div>`
  + `${kids.length ? `<div class="kids" id="kids${i}" hidden>${kids.map(k => `<div class="kid" data-n="${k}"><span>${k[0] === '*' ? 'Mode' : k}</span>${end(k, slider(k))}${slider(k) ? range(k) : ''}</div>`).join('')}</div>` : ''}</div>`;
const rows = $('rows');
let group = 0, page = 'home', shownRows = 0;
const deal = list => {
  rows.innerHTML = list.map(([e, g], i) => cardOf(e, g, i)).join('') || '<p>No matching settings</p>';
  for (const i of rows.querySelectorAll('.ico[data-i]')) icon(i, i.dataset.i);
  rows.scrollTop = 0; shownRows = list.length; $('count').textContent = `${list.length} items`; refresh();
};
function refresh() {
  for (const b of rows.querySelectorAll('.sw')) b.setAttribute('aria-checked', isOn(b.dataset.s));
  for (const o of rows.querySelectorAll('output')) o.textContent = textOf(o.dataset.o);
  for (const r of rows.querySelectorAll('input')) {
    const n = r.dataset.r, s = slider(n), v = textOf(n);
    r.value = s.list ? s.list.indexOf(v) : state[n]; r.setAttribute('aria-valuetext', v);
    r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min || 1));
  }
}
const expand = card => { const c = card.querySelector('.chev'); if (!c) return false; const on = c.getAttribute('aria-expanded') !== 'true'; c.setAttribute('aria-expanded', on); card.querySelector('.kids').hidden = !on; card.classList.toggle('wide', on); return true; };
rows.onclick = e => {
  const card = e.target.closest('.card'), b = e.target.closest('button'); if (!card || e.target.tagName === 'INPUT') return;
  if (b?.classList.contains('chev')) return expand(card);
  if (b) return b.dataset.s ? flip(b.dataset.s) : act(b.dataset.a);
  const n = (e.target.closest('.kid') || card).dataset.n, k = e.target.closest('.kid') && slider(n) ? 'slide' : kindOf(n);
  if (k === 'switch') flip(n); else if (k === 'act') act(n); else if (e.target.closest('.face')) expand(card);
};
rows.oninput = e => {
  const n = e.target.dataset.r; if (!n) return;
  const s = slider(n); set(n.replace('*', ''), s.list ? s.list[+e.target.value] : +e.target.value); tip(helpOf(n.replace('*', '')));
};
rows.oncontextmenu = e => { const c = e.target.closest('.card'); if (c && expand(c)) e.preventDefault(); };
const RULE = hover ? 'Click to turn on or off. The arrow shows more options.' : 'Tap to turn on or off. The arrow shows more options.';
const explain = e => { const n = e.target.closest('.kid,.card')?.dataset.n; if (n) tip(helpOf(n.replace('*', ''))); };
if (hover) rows.addEventListener('pointerover', explain);
rows.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) explain(e); });

/* ---------- Pages: home, list, paint, notes ---------- */
function show(next, from) {
  const inside = panel.contains(document.activeElement) || ring.contains(document.activeElement);
  page = next; const home = next === 'home', g = groups[group];
  panel.hidden = home; ring.inert = !home; menu.classList.toggle('in', !home);
  $('body').hidden = next !== 'list'; $('paint').hidden = next !== 'paint'; $('notes').hidden = next !== 'notes'; $('find').hidden = next !== 'list';
  const q = $('query').value.trim().toLowerCase();
  icon($('sign'), next === 'notes' ? 21 : next === 'paint' ? 13 : q ? 19 : g.sign);
  $('tab').textContent = next === 'notes' ? "What's new" : next === 'paint' ? 'Change colors' : q ? 'Search results' : g.name;
  $('about').textContent = next === 'notes' ? NEWS[0].replace(/ +/g, ' ') : next === 'paint' ? 'Pick your own color for each part' : q ? 'Across all categories' : g.help;
  tip(next === 'list' ? RULE : ''); $('count').textContent = next === 'list' ? `${shownRows} items` : '';
  const dressing = next === 'list' && !q && g.name === 'Cosmetics'; panel.classList.toggle('dressing', dressing);
  if (next === 'paint') drawPaint();
  if (inside) (home ? gems[group] : $('back')).focus({ preventScroll: true });
  if (from && !still) { panel.style.transformOrigin = `${from[0]}px ${from[1]}px`; panel.animate([{ transform: 'scale(.16)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
  seat();
}
const openGroup = (i, from) => { group = i; $('query').value = ''; deal(groups[i].entries.map(e => [e, groups[i]])); show('list', from); rows.scrollTop = 0; };
$('back').onclick = () => { if (page === 'list' && $('query').value) return openGroup(group); show(page === 'paint' ? 'list' : 'home'); };
$('fresh').onclick = () => show('notes');
$('notes').innerHTML = NEWS.slice(1).map(t => `<li>${t}</li>`).join('');
$('query').oninput = () => {
  const q = $('query').value.trim().toLowerCase(); if (!q) return openGroup(group);
  const seen = new Set();
  deal(groups.flatMap(g => g.entries.filter(e => !seen.has(e.name) && [e.name, ...e.kids].some(n => title(n).toLowerCase().includes(q)) && seen.add(e.name)).map(e => [e, g]))); show('list');
};
onWear = refresh; seats.push($('look')); spinBox($('look'));

/* ---------- Change colors ---------- */
let part = 'accent';
const rainbow = () => `hsl(${Math.round(performance.now() / 6000 * 360) % 360} 90% 70%)`;
const colorOf = (key, normal) => mine[key] === 'rainbow' ? rainbow() : mine[key] || normal;
$('parts').innerHTML = Object.entries(PARTS).map(([k, n]) => `<button data-part="${k}">${n}</button>`).join('');
$('swatches').innerHTML = SWATCHES.map(([n]) => `<button aria-label="${n}" title="${n}"></button>`).join('');
[...$('swatches').children].forEach((b, i) => { if (SWATCHES[i][1] !== 'rainbow') b.style.background = SWATCHES[i][1]; });
function drawPaint() {
  press($('parts'), b => b.dataset.part === part);
  [...$('swatches').children].forEach((b, i) => b.setAttribute('aria-pressed', mine[part] === SWATCHES[i][1]));
  tip(`Changing: ${PARTS[part]}${mine[part] ? '' : ' (normal)'}`);
}
$('parts').onclick = e => { if (e.target.dataset.part) { part = e.target.dataset.part; drawPaint(); } };
$('swatches').onclick = e => { const i = [...$('swatches').children].indexOf(e.target); if (i >= 0) { mine[part] = SWATCHES[i][1]; drawPaint(); apply(); } };
$('normal').onclick = () => { delete mine[part]; drawPaint(); apply(); };
let foggy = 0;
if (!still) setInterval(() => {
  if (!onScreen || document.hidden || !Object.values(mine).includes('rainbow')) return;
  tint(); if (mine.fog === 'rainbow' && playing() && ++foggy % 5 === 0) drawWorld();
}, 100);

/* ---------- The ring ---------- */
const N = groups.length, STEP = Math.PI * 2 / N;
let rot = 0, goal = 0, spinning = false, then = null, front = 0;
const gems = groups.map((g, i) => {
  const b = document.createElement('button'), s = icon(document.createElement('i'), g.sign), t = document.createElement('span');
  s.className = 'ico'; t.textContent = g.name; b.append(s, t); b.dataset.i = i; ring.append(b); return b;
});
const oval = () => { const w = stage.clientWidth, h = stage.clientHeight; return { w, h, x: w / 2, y: h * .478, rx: w * (w < 700 ? .36 : .279), ry: h * (w < 700 ? .33 : .322) }; };
const drawRing = () => {
  const o = oval(), size = Math.max(60, Math.min(92, o.w * .072));
  gems.forEach((b, i) => {
    const a = i * STEP - rot, near = Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / STEP);
    b.style.transform = `translate(${o.x - Math.sin(a) * o.rx - 60}px,${o.y + Math.cos(a) * o.ry - size / 2}px) scale(${1 + near * .27})`;
    b.style.setProperty('--near', near); b.style.setProperty('--d', size + 'px');
  });
  const c = $('core'); c.style.left = o.x + 'px'; c.style.top = o.y + 'px';
  const f = mod(Math.round(rot / STEP), N); if (f !== front) { front = f; hintNow(); }
};
const hintNow = i => { $('hint').textContent = i >= 0 ? groups[i].help : groups[front].help; };
const spin = () => {
  rot += (goal - rot) * .17;
  if (still || Math.abs(goal - rot) < .003) { rot = goal; spinning = false; drawRing(); const t = then; then = null; return t?.(); }
  requestAnimationFrame(spin); drawRing();
};
const go = () => { if (!spinning) { spinning = true; still ? spin() : requestAnimationFrame(spin); } };
const turnTo = i => { goal = rot + mod(i * STEP - rot + Math.PI, Math.PI * 2) - Math.PI; go(); };
let drag = null, moved = false, wheel = 0;
ring.onpointerdown = e => { drag = { x: e.clientX, rot }; moved = false; };
addEventListener('pointermove', e => {
  if (!drag) return;
  const d = e.clientX - drag.x; if (Math.abs(d) > 6) moved = true;
  // The front of the ring follows the finger
  if (moved) { then = null; rot = goal = drag.rot + d / (oval().rx * .9); drawRing(); }
});
const drop = () => { if (drag && moved) turnTo(Math.round(rot / STEP)); drag = null; };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
ring.onclick = e => {
  const b = e.target.closest('button'); if (!b || moved) return;
  const i = +b.dataset.i;
  then = () => { const o = oval(), p = panel.getBoundingClientRect(), s = stage.getBoundingClientRect(); openGroup(i, [o.x - (p.left - s.left || o.w * .12), o.y + o.ry - (p.top - s.top || o.h * .05)]); };
  turnTo(i);
};
ring.addEventListener('wheel', e => { if (!e.target.closest('button,#core')) return; e.preventDefault(); if (e.timeStamp - wheel > 120) { wheel = e.timeStamp; turnTo(Math.round(goal / STEP) + Math.sign(e.deltaY || e.deltaX)); } }, { passive: false });
ring.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && hover) hintNow(+b.dataset.i); });
ring.addEventListener('pointerleave', () => hintNow());
ring.addEventListener('focusin', e => { const b = e.target.closest('button'); if (b?.matches(':focus-visible')) { turnTo(+b.dataset.i); hintNow(+b.dataset.i); } });

// The ring around the player on the first screen opens the same parts, and the sky pictures change the world
const jump = () => stage.scrollIntoView({ block: 'center' });
$('orbit').append(...groups.map((g, i) => {
  const b = document.createElement('button'), s = icon(document.createElement('i'), g.sign), t = document.createElement('span'), a = i * STEP;
  s.className = 'ico'; t.textContent = g.name; b.append(s, t);
  b.style.setProperty('--x', -Math.sin(a)); b.style.setProperty('--y', Math.cos(a));
  b.onclick = () => { setOpen(true); then = null; spinning = false; rot = goal = i * STEP; drawRing(); openGroup(i); jump(); };
  return b;
}));
for (const b of document.querySelectorAll('[data-sky]')) b.onclick = () => { set('Sky scene', b.dataset.sky); setOpen(false); jump(); };

// Orbit lines, moving sparks and floating lights
const mist = $('dust'), d2 = mist.getContext('2d');
const drawDust = t => {
  const o = oval(), k = Math.min(devicePixelRatio || 1, 2), c = colorOf('menu', COLORS[state['Menu color']]);
  if (mist.width !== Math.round(o.w * k)) { mist.width = Math.round(o.w * k); mist.height = Math.round(o.h * k); }
  d2.setTransform(k, 0, 0, k, 0, 0); d2.clearRect(0, 0, o.w, o.h); d2.fillStyle = '#cdb0ff';
  if (state['Menu dust']) for (let i = 0; i < Math.round(32 * state['Menu quality'] / 100); i++) {
    d2.globalAlpha = .5 + .3 * Math.sin(t + i); d2.beginPath();
    d2.arc(o.w * mod(i * .618 + .01 * Math.sin(t + i), 1), o.h * (1 - mod(i * .317 + t * .018, 1)), 1.7, 0, 7); d2.fill();
  }
  if (page !== 'home') return;
  for (const [lane, spin] of [[0, .54], [1, -.36]]) {
    const rx = o.rx * (1 + lane * .082), ry = o.ry * (1 + lane * .08);
    d2.strokeStyle = c; d2.globalAlpha = lane ? .4 : .85; d2.lineWidth = lane ? 1.5 : 2; d2.beginPath(); d2.ellipse(o.x, o.y, rx, ry, 0, 0, 7); d2.stroke();
    for (let j = 8; j >= 0; j--) { const a = (t - j * .04) * spin + lane * 2.4; d2.globalAlpha = 1 - .11 * j; d2.beginPath(); d2.arc(o.x + rx * Math.sin(a), o.y - ry * Math.cos(a), 4 - j * .3, 0, 7); d2.fill(); }
  }
};

function setOpen(on) {
  const inside = stage.contains(document.activeElement);
  stage.classList.toggle('open', on);
  if (on) drawRing(); else layHud();
  if (inside) $(on ? 'done' : 'open').focus({ preventScroll: true });
  seat();
}
$('done').onclick = () => setOpen(false);
$('open').onclick = () => { setOpen(true); show('home'); };
menu.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); page === 'home' ? setOpen(false) : $('back').click(); } });

/* ---------- HUD ---------- */
const hud = $('hud'), clicks = [], began = Date.now();
let combo = 0, fps = 60, lastHit = 0;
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
  const live = { fps, combo, rank: combo >= 20 ? 'S' : combo >= 12 ? 'A' : combo >= 7 ? 'B' : combo >= 4 ? 'C' : combo >= 2 ? 'D' : '-', time: `${two(now.getHours())}:${two(now.getMinutes())}`, session: `${Math.floor(s / 60)}:${two(s % 60)}` };
  for (const b of boxes) if (b.text) { const t = b.text.replace(/\{(\w+)\}/g, (_, k) => live[k]); if (t !== b.last) b.el.innerHTML = b.last = t; }
  hud.querySelector('.cps').textContent = clicks.length;
};
function layHud() { fill(); for (const b of boxes) { b.el.hidden = !state.HUD || !state[b.name]; b.el.style.display = b.el.hidden ? 'none' : ''; if (!b.el.hidden) put(b); } }
const key = (k, on) => hud.querySelector(`[data-k="${k}"]`)?.classList.toggle('down', on);
let markOff = 0;
const playing = () => !stage.classList.contains('open');
stage.addEventListener('pointerdown', e => {
  if (!playing() || e.target.closest('#play,#hud>div')) return;
  lastHit = Date.now(); clicks.push(lastHit); combo++; burst(e); key(e.button === 2 ? 'R' : 'L', true); fill();
  if (state['Hit marker']) { $('mark').className = 'on ' + state['Marker shape'].toLowerCase(); clearTimeout(markOff); markOff = setTimeout(() => { $('mark').className = ''; }, 140); }
});
addEventListener('pointerup', () => { key('L', false); key('R', false); });
stage.addEventListener('contextmenu', e => { if (playing()) e.preventDefault(); });
const zoom = on => { $('world').style.transform = on && state.Zoom && playing() ? `scale(${1.4 + state['Zoom power'] * .026})` : ''; };
const seen = () => { const r = stage.getBoundingClientRect(); return r.top < innerHeight * .7 && r.bottom > innerHeight * .3; };
addEventListener('keydown', e => {
  if (e.code === 'ShiftRight' && !e.repeat && seen() && !e.target.closest?.('input')) { if (playing()) $('open').onclick(); else setOpen(false); }
  if (e.ctrlKey || e.metaKey) return;
  key(e.key.toUpperCase(), true); if (e.key === 'z') zoom(true);
});
addEventListener('keyup', e => { key(e.key.toUpperCase(), false); if (e.key.toLowerCase() === 'z') zoom(false); });
addEventListener('blur', () => { zoom(false); for (const k of hud.querySelectorAll('.down')) k.classList.remove('down'); });
$('zoom').onpointerdown = e => { e.preventDefault(); zoom(true); };
$('zoom').onpointerup = $('zoom').onpointerleave = $('zoom').onpointercancel = () => zoom(false);
$('zoom').oncontextmenu = e => e.preventDefault();
setInterval(() => { if (combo && Date.now() - lastHit > 2500) combo = 0; if (playing() && !document.hidden) fill(); }, 250);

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
const FOGS = { Normal: null, Purple: '#8a5ad8', Black: '#08060e', White: '#f0edf6', Crimson: '#a02040', Ice: '#9adcf4', Pink: '#f09ac8', Gold: '#e8b850', Green: '#4a9860', Orange: '#e08a48', Blue: '#4a70e0', Cyan: '#58d8e0', Lavender: '#c4a8f4', Rainbow: '#d080d0' };
const rand = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const disc = (c, x, y, r) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); c.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1); } };
let W = 0, H = 0, motes = [], cycle = 0;

function drawWorld() {
  if (!W) return;
  const cyc = Object.keys(SKIES), time = state['Sky time'] === 'Fast cycle' ? ['Sunrise', 'Morning', 'Noon', 'Sunset', 'Night', 'Midnight'][Math.floor(cycle) % 6] : state['Sky time'];
  const scene = SKY_SCENES[state['Sky scene']], wet = /Rain|Thunder/.test(state.Weather);
  const day = SKIES[cyc.includes(time) ? time : 'Morning'], sky = scene ? [scene[1], scene[0], state['Sky sets the light'] ? scene[7] ? .42 : .82 : day[2], .3, scene[7]] : day;
  const grey = [62, 66, 82], dull = c => wet && !scene ? blend(c, blend(grey, [0, 0, 0], sky[4] ? .6 : 0), .6) : c;
  const top = dull(rgb(sky[0])), low = dull(rgb(sky[1])), light = state.Fullbright ? 1 : sky[2] * (wet ? .75 : 1);
  const fogPick = mine.fog === 'rainbow' ? `#${[0, 4, 2].map(o => Math.round(110 + 145 * Math.max(0, Math.min(1, Math.abs((performance.now() / 1000 + o) % 6 - 3) - 1))).toString(16).padStart(2, '0')).join('')}` : mine.fog || FOGS[state['Fog color']];
  const fogC = scene ? blend(low, rgb(scene[2]), .35) : fogPick ? blend(rgb(fogPick), [0, 0, 0], sky[4] ? .35 : 0) : low;
  const last = state['Custom end'], first = Math.min(state['Custom start'], last - 1);
  const [a, b] = { Normal: [60, 320], Clear: [900, 1000], Light: [10, 230], Thick: [0, 90], 'Very thick': [0, 38], Custom: [first, last] }[state['World fog']];
  const clearDay = state['Night fog only'] && !sky[4];
  const fog = d => clearDay ? 0 : Math.max(0, Math.min(1, (d - a) / (b - a)));
  const hz = Math.round(H * .6), tint = light < .5 && scene ? rgb(scene[2]) : null;
  const grad = bg.createLinearGradient(0, 0, 0, hz); grad.addColorStop(0, css(top)); grad.addColorStop(1, css(low));
  bg.fillStyle = grad; bg.fillRect(0, 0, W, H);
  if (scene) {
    // Glowing clouds: soft blobs along a slanted band, then the darker shade between them
    const [, , glow, shade, stars, moonC, size] = scene;
    for (let i = 0; i < 34; i++) {
      const u = rand(i + 60), x = u * W, y = hz * (.72 - u * .46 + (rand(i + 90) - .5) * .4), r = 12 + rand(i + 120) * W * .13, f = bg.createRadialGradient(x, y, 0, x, y, r), c = rgb(i % 3 ? glow : shade);
      f.addColorStop(0, css(c, i % 3 ? .3 : .34)); f.addColorStop(1, css(c, 0)); bg.fillStyle = f; bg.fillRect(x - r, y - r, r * 2, r * 2);
    }
    bg.fillStyle = '#fff'; for (let i = 0; i < stars * .6; i++) { bg.globalAlpha = .25 + rand(i) * .75; bg.fillRect(Math.floor(rand(i + 200) * W), Math.floor(rand(i + 400) * hz), rand(i + 5) > .95 ? 2 : 1, 1); } bg.globalAlpha = 1;
    if (moonC) {
      const r = Math.round(H * size * .75), x = W * .67, y = hz * .4, c = rgb(moonC);
      bg.fillStyle = css(c, .14); disc(bg, x, y, Math.round(r * 1.35)); bg.fillStyle = css(c); disc(bg, x, y, r);
      if (state['Sky scene'] === 'Black Void' || state['Sky scene'] === 'Eclipse') { bg.fillStyle = '#050208'; disc(bg, x, y, Math.round(r * .88)); }
      if (state['Sky scene'] === 'Ringed Planet') { bg.fillStyle = css(blend(c, [60, 20, 40], .3)); for (let j = -2; j < 3; j += 2) bg.fillRect(Math.round(x - r * .9), Math.round(y + j * r * .28), Math.round(r * 1.8), 2); bg.fillStyle = css(blend(c, [255, 255, 255], .4)); for (let t = 0; t < 1; t += .004) { const q = t * 6.283, s = Math.sin(q); if (s > -.2 || Math.abs(Math.cos(q)) > .62) bg.fillRect(Math.round(x + Math.cos(q) * r * 1.75), Math.round(y + s * r * .38 - Math.cos(q) * r * .3), 2, 1); } }
    }
  } else {
    if (sky[4] && !wet) { bg.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { bg.globalAlpha = .3 + rand(i) * .7; bg.fillRect(Math.floor(rand(i + 200) * W), Math.floor(rand(i + 400) * hz), 1, 1); } bg.globalAlpha = 1; }
    if (!wet) {
      const s = 22, x = Math.round(W * .68), y = Math.round(hz * sky[3] * 1.15);
      bg.fillStyle = sky[4] ? '#cfd3ee40' : '#ffe9a840'; bg.fillRect(x - 5, y - 5, s + 10, s + 10);
      bg.fillStyle = sky[4] ? '#e4e6f6' : '#fff3c4'; bg.fillRect(x, y, s, s);
      if (sky[4]) { bg.fillStyle = '#b9bdd8'; bg.fillRect(x + 4, y + 5, 5, 5); bg.fillRect(x + 13, y + 12, 4, 4); }
    }
    bg.fillStyle = css(blend(low, [255, 255, 255], sky[4] ? .06 : .4), .6);
    for (let i = 0; i < 7; i++) { const x = rand(i + 9) * W, y = hz * (.12 + rand(i + 19) * .4), w = 24 + rand(i + 29) * 40; bg.fillRect(Math.round(x), Math.round(y), Math.round(w), 5); bg.fillRect(Math.round(x + 8), Math.round(y - 4), Math.round(w * .5), 4); }
  }
  night = !!sky[4] && !wet; horizon = hz;
  if (night && (state['Night aurora'] || state['Sky scene'] === 'Ice Lights' || state['Sky scene'] === 'Emerald Night')) for (let x = 0; x < W; x += 2) {
    const y = hz * .3 + Math.sin(x / 31) * 9 + Math.sin(x / 13) * 4, k = 26 + Math.sin(x / 9) * 10, f = bg.createLinearGradient(0, y - k, 0, y + 6), c = scene ? scene[2] : '#5cf0c8';
    f.addColorStop(0, '#9b5cff00'); f.addColorStop(.6, scene ? scene[3] + '60' : '#8f6bff60'); f.addColorStop(1, c + '90'); bg.fillStyle = f; bg.fillRect(x, y - k, 2, k + 6);
  }
  if (state['Fog the sky']) {
    const f = fog(200) * (scene ? .4 : 1), k = bg.createLinearGradient(0, 0, 0, hz); k.addColorStop(0, css(fogC, f * f)); k.addColorStop(1, css(fogC, Math.min(1, f * 1.3)));
    bg.fillStyle = k; bg.fillRect(0, 0, W, H);
  }
  // Hills from far to near: distance, base height, wave height, block size
  const shade = (hex, d, k = 1) => { let c = rgb(hex).map(v => v * light * k); if (tint) c = blend(c, tint, .16); return css(blend(c, fogC, fog(d))); };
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
  if (state['Ground mist'] !== 'Off') {
    const m = rgb(GLOWS[state['Mist color']] || '#ff86c8'), k = state['Ground mist'] === 'Thick' ? .75 : .4, y = H * .74;
    const f = bg.createLinearGradient(0, y, 0, H); f.addColorStop(0, css(m, 0)); f.addColorStop(.5, css(blend(m, [255, 255, 255], .3), k)); f.addColorStop(1, css(m, k * .6));
    bg.fillStyle = f; bg.fillRect(0, y, W, H - y);
  }
  paint(0);
}
let night = false, horizon = 0, bits = [];
const glow = n => GLOWS[n] || `hsl(${performance.now() / 12 % 360} 90% 70%)`;
// A burst where the visitor clicked, in world pixels: [how many, speed, size, fall, color]
const BURSTS = { Sparks: [22, 60, 1, 110], Shatter: [22, 60, 3, 110], Petals: [22, 60, 2, 30, '#ffc0dc'], Ice: [22, 60, 3, 110, '#bfeaff'], Stars: [16, 50, 2, 10, '#fff4b0'], Cards: [12, 70, 5, 60, '#ffffff'], Bubbles: [18, 30, 3, -40, '#c8f0ff'], Butterflies: [12, 34, 3, -26] };
function burst(e) {
  const kind = state['Hit effect']; if (kind === 'Off' || still) return;
  const b = stage.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, c = glow(state['Effect color']);
  if (kind === 'Shockwave') return bits.push({ x, y, ring: 1, life: .5, c });
  if (kind === 'Slash' || kind === 'Zap') { for (let i = 0; i < 40; i++) bits.push({ x: x + i - 20, y: y - (i - 20) * .7 + (kind === 'Zap' ? Math.sin(i * 2.1) * 4 : 0), vx: 0, vy: 0, life: .2 + i / 120, c, s: 2, g: 0 }); return; }
  const [n, v, s, fall, own] = BURSTS[kind];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, k = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - 20, life: .7, c: own && i % 3 ? own : c, s: Math.max(1, s - i % 2), tall: kind === 'Cards' ? 7 : 0, g: fall }); }
}
function paintBits(dt) {
  bits = bits.filter(b => (b.life -= dt) > 0);
  for (const b of bits) {
    g.fillStyle = b.c; g.globalAlpha = Math.min(1, b.life * 3);
    if (b.ring) { const r = (.5 - b.life) * 110; for (let i = 0; i < 60; i++) g.fillRect(Math.round(b.x + Math.cos(i / 9.55) * r), Math.round(b.y + Math.sin(i / 9.55) * r * .5), 2, 2); continue; }
    b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.tall || b.s);
  }
  g.globalAlpha = 1;
}
/* Sky life: birds, the whale and the dragon */
function paintLife(kind, t) {
  const px = (x, y, w, h) => g.fillRect(Math.round(x), Math.round(y), w, h);
  if (kind === 'Sky whale' || kind === 'Sky dragon') {
    const dragon = kind === 'Sky dragon', n = dragon ? 46 : 26, x0 = mod(t * 9, W + 160) - 80, c = rgb(dragon ? glow(state['Dragon color'])[0] === '#' ? glow(state['Dragon color']) : '#ff86c8' : '#33406e');
    for (let i = n; i >= 0; i--) {
      const x = x0 - i * 2, y = horizon * .3 + Math.sin(t * .9 - i * (dragon ? .16 : .05)) * (dragon ? 9 : 3), r = dragon ? (i < 5 ? 5 : 4 - i / 14) : i < 14 ? 8 - Math.abs(i - 6) * .35 : 6 - (i - 14) * .42;
      g.fillStyle = css(blend(c, [0, 0, 0], dragon ? i % 4 === 0 ? .1 : .4 : .1)); px(x, y - r, 3, Math.max(1, Math.round(r * 2)));
      g.fillStyle = css(blend(c, [255, 255, 255], .45)); if (dragon ? i % 3 === 0 : i < 15) px(x, y + (dragon ? -r - 2 : r - 2), 2, 2);
      if (!dragon && (i === n || i === n - 1)) { g.fillStyle = css(c); px(x - 3, y - 6, 4, 4); px(x - 3, y + 2, 4, 4); }
      if (!i) { g.fillStyle = '#fff'; px(x + 1, y - 2, 1, 1); if (dragon) { g.fillStyle = css(blend(c, [255, 255, 255], .6)); px(x - 2, y - 9, 1, 4); px(x + 1, y - 9, 1, 4); px(x + 3, y, 5, 3); } }
    }
    return;
  }
  g.fillStyle = { Crows: '#0b0812', Doves: '#ffffff', 'Spirit birds': '#c9a6ff' }[kind];
  for (let i = 0; i < 11; i++) {
    const x = mod(t * (11 + i % 3) + i * 37 + rand(i) * 40, W + 20) - 10, y = horizon * (.16 + rand(i + 3) * .5) + Math.sin(t + i) * 3, up = Math.sin(t * 7 + i * 2) > 0 ? -1 : 1;
    px(x, y, 2, 1); px(x - 2, y + up, 2, 1); px(x + 2, y + up, 2, 1); if (i % 2) { px(x - 3, y + up * 2, 1, 1); px(x + 4, y + up * 2, 1, 1); }
  }
}
/* Sky wonder: one giant thing far up */
function paintWonder(kind, t) {
  const x = W * .36, y = horizon * .38, s = H / 175, c = glow(state['Magic color']), px = (a, b, w, h, col = c) => { g.fillStyle = col; g.fillRect(Math.round(a), Math.round(b), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const loop = (rx, ry, n, tilt, spin, size = 1) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * spin; px(x + Math.cos(a) * rx * s, y + (Math.sin(a) * ry + Math.cos(a) * tilt) * s, size, size); } };
  if (kind === 'Floating islands') [[0, 0, 22], [-46, 14, 12], [40, 18, 14]].forEach(([dx, dy, w], i) => { const oy = y + (dy + Math.sin(t * .6 + i) * 2) * s; for (let j = 0; j < w * .8; j += 2) px(x + (dx - w + j * 1.2) * s, oy + j * s, (w * 2 - j * 2.4) * s, 2 * s + 1, j ? '#6b5a66' : '#7cc05a'); px(x + dx * s, oy - 7 * s, 2 * s, 7 * s, '#5a3a3c'); px(x + (dx - 4) * s, oy - 13 * s, 10 * s, 7 * s, '#f3a6c8'); });
  if (kind === 'Magic gate') { loop(26, 26, 150, 0, .2); loop(22, 22, 40, 0, -.3); g.globalAlpha = .3; g.fillStyle = c; disc(g, x, y, Math.round(20 * s)); g.globalAlpha = 1; loop(30, 30, 12, 0, .2, 3); }
  if (kind === 'Giant sword') { px(x - 3 * s, y - 34 * s, 7 * s, 56 * s, '#c9d0e6'); px(x, y - 34 * s, 2 * s, 56 * s, '#ffffff'); px(x - s, y - 38 * s, 3 * s, 4 * s, '#ffffff'); px(x - 13 * s, y + 22 * s, 27 * s, 4 * s); px(x - 2 * s, y + 26 * s, 5 * s, 12 * s, '#4a2c5c'); }
  if (kind === 'Balloons') [[-30, 8, '#ff6b6b'], [2, -8, c], [34, 10, '#ffd060']].forEach(([dx, dy, col], i) => { const oy = y + (dy + Math.sin(t * .5 + i * 2) * 3) * s; g.fillStyle = col; disc(g, x + dx * s, oy, Math.round(10 * s)); px(x + (dx - 3) * s, oy + 11 * s, 1, 6 * s, '#5a4030'); px(x + (dx + 3) * s, oy + 11 * s, 1, 6 * s, '#5a4030'); px(x + (dx - 3) * s, oy + 16 * s, 7 * s, 5 * s, '#8a5a32'); });
  if (kind === 'Jellyfish') { const oy = y - 10 * s + Math.sin(t) * 3 * s; g.globalAlpha = .7; for (let j = 0; j < 14; j++) px(x - Math.sqrt(196 - (13 - j) ** 2) * 1.5 * s, oy + j * s, Math.sqrt(196 - (13 - j) ** 2) * 3 * s, s + 1); for (let k = -3; k <= 3; k++) for (let j = 0; j < 26; j += 2) px(x + (k * 5 + Math.sin(t * 2 + j * .3 + k) * 2) * s, oy + (14 + j) * s, 1, 2 * s, '#ffffff'); g.globalAlpha = 1; }
  if (kind === 'Star rings') { loop(44, 9, 120, 8, .2); loop(36, 14, 80, -12, -.25); loop(24, 24, 60, 0, .3); g.fillStyle = '#fff'; disc(g, x, y, Math.round(5 * s)); }
  if (kind === 'Crystal circle') for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + t * .2, q = x + Math.cos(a) * 34 * s, r = y + Math.sin(a) * 15 * s; for (let j = -5; j <= 5; j++) px(q - (5 - Math.abs(j)) * .5 * s, r + j * 1.4 * s, (5 - Math.abs(j)) * s, 1.4 * s + 1, j < 0 ? '#ffffff' : c); }
  if (kind === 'Sky koi') for (const k of [0, 1]) for (let i = 14; i >= 0; i--) { const a = t * .5 + k * 3.14 - i * .07, r = i < 9 ? 4 - Math.abs(i - 3) * .5 : i > 12 ? 4 : 1.5; px(x + Math.cos(a) * 34 * s, y + (Math.sin(a) * 15 - r) * s, 3 * s, r * 2 * s, i % 5 < 2 ? '#ff7a4a' : '#ffffff'); }
}
const TINT = { Purple: '#a66bff', Red: '#ff5a5a', Blue: '#6a9cff', Green: '#6ae07a', Gold: '#ffd060', Pink: '#ff9ad0' };
// color, falling speed, sway, height of one bit
const MOTES = { Snow: ['#fff', 9, 4], Sakura: ['#ffc0dc', 11, 12], Embers: ['#ff9a40', -13, 5], Fireflies: ['#f4ff8a', -2, 6], Reiatsu: ['#a66bff', -18, 2, 4], Stardust: ['#e8dcff', 3, 3], Leaves: ['#8fc060', 14, 14], Bubbles: ['#c8f0ff', -9, 8], Meteors: ['#ffb060', 70, 2, 4], Sparkles: ['#ffffff', -1, 3], Lanterns: ['#ffa040', -5, 5, 2], 'Light rain': ['#a8bcec', 90, 0, 4], Dandelions: ['#f6f3e6', 3, 20] };
function paint(dt) {
  const t = still ? 2 : performance.now() / 1000;
  g.drawImage(base, 0, 0);
  if (state['Sky wonder'] !== 'Off') paintWonder(state['Sky wonder'], t);
  if (state['Sky life'] !== 'Off') paintLife(state['Sky life'], t);
  if (night && state['Shooting stars'] && !still) {
    const u = t % 4;
    if (u < .8) { const n = Math.floor(t / 4), x = (rand(n) * .6 + .3) * W - u * 90, y = rand(n + 5) * horizon * .4 + u * 34; for (let i = 0; i < 16; i++) { g.globalAlpha = 1 - i / 16; g.fillStyle = '#fff'; g.fillRect(Math.round(x + i * 2), Math.round(y - i * .75), 2, 1); } g.globalAlpha = 1; }
  }
  paintBits(dt);
  const look = MOTES[state['Air particles']], wind = state.Wind * .55, grow = state['Particle size'] / 100;
  if (look) {
    const twinkle = /Fireflies|Stardust|Sparkles/.test(state['Air particles']);
    g.fillStyle = TINT[state['Particle color']] || look[0];
    for (let i = 0; i < Math.min(motes.length, .6 * state['Particle amount']); i++) {
      const m = motes[i], w = Math.max(1, Math.round((m.v > 1 ? 2 : 1) * grow)); m.y = mod(m.y + look[1] * m.v * dt, H); m.x = mod(m.x + (Math.sin(m.y / 14 + i) * look[2] + wind) * dt, W);
      g.globalAlpha = twinkle ? .35 + .65 * Math.abs(Math.sin(t / .7 + i)) : .9;
      g.fillRect(Math.round(m.x), Math.round(m.y), look[3] === 4 ? Math.max(1, Math.round(grow)) : w, look[3] ? Math.max(1, Math.round(look[3] * grow)) : w);
    }
    g.globalAlpha = 1;
  }
  if (/Rain|Thunder/.test(state.Weather)) {
    g.fillStyle = '#a8bcec90';
    for (let i = 0; i < 130; i++) g.fillRect(Math.round(rand(i) * W), Math.round(mod(rand(i + 300) * H + t * 230, H)), 1, 6);
    // One soft flash now and then, at most every 7 seconds
    if (state.Weather === 'Thunder' && !state['No lightning flash'] && !still && t % 7 < .12) { g.fillStyle = '#dfe4ff50'; g.fillRect(0, 0, W, H); }
  }
}
let last = 0, count = 0, tick = 0, onScreen = false;
const loop = now => {
  requestAnimationFrame(loop);
  count++; if (now - tick > 1000) { fps = Math.round(count * 1000 / (now - tick)); count = 0; tick = now; if (state['Sky time'] === 'Fast cycle' && playing()) { cycle += 1 / 3; drawWorld(); } }
  if (document.hidden || !onScreen) return;
  if (playing()) paint(Math.min(.1, (now - last) / 1000)); else drawDust(now / 1000);
  last = now;
};
new IntersectionObserver(e => { onScreen = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(stage);

/* ---------- Settings that change the preview ---------- */
const X = {
  Normal: '<path d="M12 3h2v20h-2zM3 12h20v2H3z"/>', Dot: '<path d="M11 11h4v4h-4z"/>',
  Cross: '<path d="M12 3h2v6h-2zM12 17h2v6h-2zM3 12h6v2H3zM17 12h6v2h-6z"/>',
  Diamond: '<path d="M13 4l9 9-9 9-9-9z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12h2v2h-2z"/>',
  Circle: '<circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12h2v2h-2z"/>',
  Square: '<path d="M5 5h16v16H5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12h2v2h-2z"/>', X: '<path d="M5 5l16 16M21 5L5 21" stroke="currentColor" stroke-width="2"/>', T: '<path d="M3 12h7v2H3zM16 12h7v2h-7zM12 16h2v7h-2z"/>',
  'PvP Plus': '<path d="M12 6h2v14h-2zM6 12h14v2H6z"/>', 'PvP Dot': '<path d="M12 12h2v2h-2z"/>', 'PvP Gap': '<path d="M12 5h2v5h-2zM12 16h2v5h-2zM5 12h5v2H5zM16 12h5v2h-5z"/>',
  'PvP Arrow': '<path d="M13 12l7 8M13 12l-7 8" stroke="currentColor" stroke-width="2"/>', Mine: '<path d="M12 12h2v2h-2zM8 8h2v2H8zM16 8h2v2h-2zM8 16h2v2H8zM16 16h2v2h-2z"/>',
  Aizen: '<path d="M13 3l8 20h-4L13 12 9 23H5zM2 17l22-6-22 8z"/>',
};
function tint() {
  const h = colorOf('accent', COLORS[state['HUD color']] || '#ff86c8');
  for (const [k, v] of Object.entries({
    c: colorOf('menu', COLORS[state['Menu color']]), h, name: colorOf('label', 'inherit'), num: colorOf('text', `color-mix(in srgb,${h} 60%,#fff)`),
    b: `color-mix(in srgb,${colorOf('back', '#0b0416')} ${state['HUD background']}%,transparent)`,
    x: colorOf('cross', state['Crosshair color'] ? h : '#fff'), mk: colorOf('marker', '#fff'), f: colorOf('fog', '#8fb4dc'),
  })) stage.style.setProperty('--' + k, v);
}
function apply() {
  const s = stage.style; tint();
  s.setProperty('--s', state['HUD size'] / 100);
  s.setProperty('--t', state['Text shadow'] ? '1px 2px #0b0416' : 'none');
  $('cross').innerHTML = `<svg viewBox="0 0 26 26" fill="currentColor">${X[state.Crosshair]}</svg>`;
  $('cross').style.scale = state['Crosshair size'] / 100;
  $('cross').classList.toggle('bar', state['Crosshair cooldown']);
  hud.dataset.edge = state['HUD edge'];
  hud.classList.toggle('rainbow', state['HUD color'] === 'Rainbow' && !mine.accent && !mine.text);
  menu.querySelector('.lights').hidden = !state['Light beams']; menu.querySelector('.mist').style.opacity = state['Menu fog'] / 100;
  $('core').querySelector('img').hidden = !state['Menu logo'];
  layHud(); drawWorld(); if (still) drawDust(1);
}
const size = new ResizeObserver(() => {
  const cw = stage.clientWidth, ch = stage.clientHeight, px = cw < 700 ? 3 : 4;
  W = view.width = base.width = Math.ceil(cw / px); H = view.height = base.height = Math.ceil(ch / px);
  motes = Array.from({ length: 180 }, (_, i) => ({ x: rand(i + 1) * W, y: rand(i + 77) * H, v: .5 + rand(i + 5) }));
  drawRing(); layHud(); drawWorld(); if (still) drawDust(1);
});
show('home'); hintNow(); apply(); size.observe(stage);
document.fonts?.ready.then(layHud);
if (!still) requestAnimationFrame(loop);
}
