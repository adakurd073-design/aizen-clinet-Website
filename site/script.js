{
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod = (a, n) => ((a % n) + n) % n;
const press = (box, test) => { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', !!test(b)); };

/* ---------- Turning outfit ---------- */
// Drawn live by figure.js. Browsers without WebGL, or too slow for it, get a sheet of 30 pictures.
const FRAMES = 30, turn = $('turn'), AUTO = 4;
let at = 28, held = false, lastX = 0, lastMove = 0, speed = still ? 0 : AUTO, clock = 1.5, wanted = '', live = null, sheets = false, topSeen = true;
const face = () => .35 + at * Math.PI * 2 / FRAMES;
const showFrame = () => {
  const f = mod(Math.round(at), FRAMES);
  turn.setAttribute('aria-valuenow', f * 12);
  if (sheets) turn.style.backgroundPosition = `${f % 6 * 20}% ${Math.floor(f / 6) * 25}%`;
  else if (live && still) live.draw(face(), clock);
};
const wearSet = id => {
  wanted = id;
  press($('sets'), b => b.dataset.id === id);
  // Swap only once the new outfit is loaded, so the figure never blinks out.
  if (sheets) {
    const img = new Image();
    img.onload = () => { if (wanted === id) { turn.style.backgroundImage = `url(${img.src})`; $('top').dataset.set = id; } };
    img.src = `img/set-${id}.webp`;
  } else live?.wear(TURNING[id][1]);
};
function useSheets() { if (sheets) return; sheets = true; live?.stop(); live = null; wearSet(wanted); showFrame(); }
$('sets').innerHTML = Object.entries(TURNING).map(([id, [n]]) => `<button data-id="${id}">${n}</button>`).join('');
$('sets').onclick = e => e.target.dataset.id && wearSet(e.target.dataset.id);
turn.onpointerdown = e => { held = true; speed = 0; lastX = e.clientX; lastMove = e.timeStamp; turn.setPointerCapture(e.pointerId); };
turn.onpointermove = e => {
  if (!held) return;
  const d = (lastX - e.clientX) / 14, dt = Math.max(1, e.timeStamp - lastMove);
  at += d; speed = speed * .6 + d / dt * 400; lastX = e.clientX; lastMove = e.timeStamp; showFrame();
};
turn.onpointerup = turn.onpointercancel = e => { held = false; speed = still || e.timeStamp - lastMove > 80 ? 0 : Math.max(-60, Math.min(60, speed)); };
turn.onkeydown = e => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (d) { at += d; speed = 0; showFrame(); e.preventDefault(); }
};
new IntersectionObserver(e => { topSeen = e[0].isIntersecting; }).observe(turn);
let turned = 0, slow = 0, drawn = 0;
const turnLoop = now => {
  requestAnimationFrame(turnLoop);
  const gap = now - turned; turned = now;
  if (!topSeen || gap > 500 || !(live || sheets)) { slow = drawn = 0; return; }
  const dt = Math.min(gap, 100) / 1000;
  clock += dt;
  if (!held) { speed += ((sheets ? 10 : AUTO) - speed) * Math.min(1, dt * 1.5); at += speed * dt; }
  showFrame();
  if (!live) return;
  live.draw(face(), clock);
  // Too slow for a second: draw fewer dots, and in the end go back to the pictures.
  slow += gap; if (++drawn < 60) return;
  const mean = slow / drawn; slow = drawn = 0;
  if (mean > 21 && live.sharp > .75) live.sharp = Math.max(.75, live.sharp * .75); else if (mean > 60) useSheets();
};
if (!still) requestAnimationFrame(turnLoop);
wanted = Object.keys(TURNING)[0]; press($('sets'), b => b.dataset.id === wanted);
import('./figure.js').then(m => {
  live = m.start(turn, still, () => { $('top').dataset.set = wanted; }, useSheets); if (!live) return useSheets();
  turn.append(live.canvas); live.canvas.addEventListener('webglcontextlost', useSheets); wearSet(wanted); showFrame(); live.draw(face(), clock);
}).catch(useSheets);

/* ---------- Wardrobe (shared with the menu) ---------- */
const slotOf = {}, nameOf = {};
for (const [slot, items] of Object.entries(COSMETICS)) for (const [id, n] of Object.entries(items)) { slotOf[id] = slot; nameOf[id] = n; }
let worn = {}, filter = 'All';
const setPieces = name => OUTFITS[name][0].split(' ');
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
    .map(id => `<button data-id="${id}"><img src="img/${id}.webp" alt="" width="360" height="360" loading="lazy">${nameOf[id]}<small>${slotOf[id]}</small>${FRESH.includes(id) ? '<mark>New</mark>' : ''}</button>`).join('');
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

/* ---------- Sponsor ---------- */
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
const showHelper = on => { $('helper').hidden = !on; $('ask').hidden = on; $('ask').setAttribute('aria-expanded', on); // On phones the keyboard would cover the tips, so it waits for a tap.
  $(on ? matchMedia('(hover:hover)').matches ? 'words' : 'shut' : 'ask').focus({ preventScroll: true }); };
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
  } catch (e) { talk.pop(); p.textContent = sorry[e] || 'I cannot answer right now. The Install part of this page has the steps.'; }
  waiting = false; $('talk').scrollTop = $('talk').scrollHeight;
};
$('ask').onclick = () => showHelper(true);
$('shut').onclick = () => showHelper(false);
$('helper').onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') showHelper(false); };
$('say').onsubmit = e => { e.preventDefault(); askHelper($('words').value); };
$('tips').onclick = e => { if (e.target.tagName === 'BUTTON') askHelper(e.target.textContent); };

/* ---------- Downloads ---------- */
$('files').innerHTML = FILES.map(([mc, v, java, loader, mb]) => `<a href="download/aizen-client-${v}-mc${mc}.jar" download><b>Minecraft ${mc}</b><span>Aizen Client ${v}, ${mb} MB, Java ${java}+, Fabric Loader ${loader}+</span></a>`).join('');
$('sums').innerHTML = FILES.map(([mc, , , , , sum]) => `<dt>${mc}</dt><dd><code>${sum}</code></dd>`).join('');

/* ---------- Menu state ---------- */
const state = {}, stage = $('stage');
for (const [, , , list] of TABS) if (Array.isArray(list)) for (const s of list) if (!s.aura) state[s[0]] = s[2];
Object.assign(state, { 'China Hat color': 'Aizen', 'Orbit speed': 'Normal', 'Orbit range': 'Normal' });

// Each tab becomes rows of { name, about, get, act, kind }
const rowsOf = list => {
  const wearRow = (id, about) => ({ name: nameOf[id], about, sw: true, get: () => worn[slotOf[id]] === id, act: () => toggle(id) });
  const where = { Orbit: 'circles around you', Back: 'worn on your back', Head: 'worn on your head', Face: 'worn on your face', Pet: 'floats beside your shoulder', Ground: 'moves with you on the floor', Aura: 'surrounds your body' };
  if (list === 'cosmetics') return [
    { name: '3D preview', about: 'See your cosmetics on a figure you can turn. Here it opens the wardrobe.', get: () => 'Open', act: () => $('wardrobe').scrollIntoView() },
    ...rowsOf([['Design my cape', 'Paint your own cape, or pick one of 21 more.', '>', 'game']]),
    ...Object.keys(slotOf).map(id => wearRow(id, `${slotOf[id]}: ${where[slotOf[id]]}.`)),
    ...rowsOf([['China Hat color', 'The moving colors of the China Hat.', '', ['Aizen', 'Rainbow', 'Crimson', 'Ice', 'Gold', 'Emerald']]]),
    { name: 'Surprise Me', about: 'A random thing for every slot.', get: () => 'Roll', act: surprise },
    { name: 'Take All Off', about: 'Removes every cosmetic.', get: () => 'Clear', act: () => wearOnly([]) },
    ...rowsOf([['Orbit speed', 'How fast your orbit moves.', '', ['Slow', 'Normal', 'Fast']], ['Orbit range', 'How far your orbit is from you.', '', ['Close', 'Normal', 'Wide']]]),
  ];
  return list.map(s => s.aura ? wearRow(s.aura, s.about) : makeRow(s));
};
const mine = {};
const makeRow = ([name, about, v, choices]) => ({
    name, about, get: () => state[name], sw: typeof v === 'boolean',
    act: () => {
      if (choices === 'done') return setOpen(false);
      if (choices === 'copy') return navigator.clipboard?.writeText('128 71 -342').then(() => { $('about').textContent = 'Copied: 128 71 -342'; }, () => {});
      if (choices === 'colors') return showPaint(true);
      if (choices === 'game') { $('about').textContent = `${about} This screen opens in the game.`; return; }
      if (choices === 'look' || choices === 'fight') {
        const all = choices === 'look' ? OUTFITS : FIGHTS, names = Object.keys(all), next = names[(names.indexOf(state[name]) + 1) % names.length];
        state[name] = next;
        if (choices === 'look') {
          const [, trail, steps, color] = all[next];
          Object.assign(state, { Trail: trail, Footsteps: steps, 'Trail color': color, 'Aura color': color }); wearOnly(setPieces(next));
        } else {
          const [on, hit, kill, marker, ringOn] = all[next];
          for (const b of FIGHT_BOXES) state[b] = on.includes(b);
          Object.assign(state, { 'Hit effect': hit, 'Kill effect': kill, 'Hit marker': marker, 'Combo ring': ringOn });
        }
        drawValues(); return apply();
      }
      // A color picked here wins over the one from Change colors
      delete mine[{ 'HUD color': 'accent', 'Menu color': 'menu', 'Crosshair color': 'cross', 'Fog color': 'fog' }[name]];
      state[name] = choices ? choices[(choices.indexOf(state[name]) + 1) % choices.length] : !state[name];
      drawValues(); apply();
    },
});

/* ---------- Change colors ---------- */
let part = 'accent';
const rainbow = () => `hsl(${Math.round(performance.now() / 6000 * 360) % 360} 90% 70%)`;
const colorOf = (key, normal) => mine[key] === 'rainbow' ? rainbow() : mine[key] || normal;
$('parts').innerHTML = Object.entries(PARTS).map(([k, n]) => `<button data-part="${k}">${n}</button>`).join('');
$('swatches').innerHTML = SWATCHES.map(([n]) => `<button aria-label="${n}" title="${n}"></button>`).join('');
[...$('swatches').children].forEach((b, i) => { if (SWATCHES[i][1] !== 'rainbow') b.style.background = SWATCHES[i][1]; });
const drawPaint = () => {
  press($('parts'), b => b.dataset.part === part);
  [...$('swatches').children].forEach((b, i) => b.setAttribute('aria-pressed', mine[part] === SWATCHES[i][1]));
  $('about').textContent = `Changing: ${PARTS[part]}${mine[part] ? '' : ' (normal)'}`;
};
function showPaint(on) {
  const inside = $('panel').contains(document.activeElement);
  $('paint').hidden = !on; $('rows').hidden = on;
  $('tab').textContent = on ? 'Change colors' : TABS[tab][1]; $('count').textContent = on ? '' : `${rows.length} settings`;
  if (on) drawPaint(); else $('about').textContent = TABS[tab][2];
  if (inside) (on ? $('parts') : $('rows')).querySelector('button')?.focus({ preventScroll: true });
}
$('parts').onclick = e => { if (e.target.dataset.part) { part = e.target.dataset.part; drawPaint(); } };
$('swatches').onclick = e => { const i = [...$('swatches').children].indexOf(e.target); if (i >= 0) { mine[part] = SWATCHES[i][1]; drawPaint(); apply(); } };
$('normal').onclick = () => { delete mine[part]; drawPaint(); apply(); };
$('back').onclick = () => showPaint(false);
let foggy = 0;
if (!still) setInterval(() => {
  if (!onScreen || document.hidden || !Object.values(mine).includes('rainbow')) return;
  tint(); if (mine.fog === 'rainbow' && playing() && ++foggy % 5 === 0) drawWorld();
}, 100);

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
  rows = rowsOf(list); showPaint(false);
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
let hits = 0, combo = 0, best = 0, fps = 60, lastHit = 0;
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
  const ago = clicks.at(-1) || lastHit;
  const live = { fps, combo, best, rank: combo >= 20 ? 'S' : combo >= 12 ? 'A' : combo >= 7 ? 'B' : combo >= 4 ? 'C' : combo >= 2 ? 'D' : '-', date: `${two(now.getDate())}/${two(now.getMonth() + 1)}/${now.getFullYear()}`, hits, since: ago ? ((Date.now() - ago) / 1000).toFixed(1) + 's' : 'none', time: `${two(now.getHours())}:${two(now.getMinutes())}`, session: `${Math.floor(s / 60)}:${two(s % 60)}` };
  for (const b of boxes) if (b.text) { const t = b.text.replace(/\{(\w+)\}/g, (_, k) => live[k]); if (t !== b.last) b.el.innerHTML = b.last = t; }
  hud.querySelector('.cps').textContent = clicks.length;
};
function layHud() { fill(); for (const b of boxes) { b.el.hidden = !state.HUD || !state[b.name]; b.el.style.display = b.el.hidden ? 'none' : ''; if (!b.el.hidden) put(b); } }
const key = (k, on) => hud.querySelector(`[data-k="${k}"]`)?.classList.toggle('down', on);
let markOff = 0;
const playing = () => !stage.classList.contains('open');
stage.addEventListener('pointerdown', e => {
  if (!playing() || e.target.closest('#play,#hud>div')) return;
  lastHit = Date.now(); clicks.push(lastHit); hits++; combo++; best = Math.max(best, combo); burst(e); key(e.button === 2 ? 'R' : 'L', true); fill();
  if (state['Hit marker']) { $('mark').className = 'on ' + state['Marker shape'].toLowerCase(); clearTimeout(markOff); markOff = setTimeout(() => { $('mark').className = ''; }, 140); }
});
addEventListener('pointerup', () => { key('L', false); key('R', false); });
stage.oncontextmenu = e => { if (playing()) e.preventDefault(); };
const zoom = on => { $('world').style.transform = on && state.Zoom && playing() ? `scale(${{ Low: 2, High: 4 }[state['Zoom power']]})` : ''; };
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
let W = 0, H = 0, motes = [], cycle = 0;

function drawWorld() {
  if (!W) return;
  const cyc = Object.keys(SKIES), time = state['Sky time'] === 'Fast cycle' ? ['Sunrise', 'Morning', 'Noon', 'Sunset', 'Night', 'Midnight'][Math.floor(cycle) % 6] : state['Sky time'];
  const sky = SKIES[cyc.includes(time) ? time : 'Morning'], wet = /Rain|Thunder/.test(state.Weather);
  const grey = [62, 66, 82], dull = c => wet ? blend(c, blend(grey, [0, 0, 0], sky[4] ? .6 : 0), .6) : c;
  const top = dull(rgb(sky[0])), low = dull(rgb(sky[1])), light = state.Fullbright ? 1 : sky[2] * (wet ? .75 : 1);
  const fogPick = mine.fog === 'rainbow' ? `#${[0, 4, 2].map(o => Math.round(110 + 145 * Math.max(0, Math.min(1, Math.abs((performance.now() / 1000 + o) % 6 - 3) - 1))).toString(16).padStart(2, '0')).join('')}` : mine.fog || FOGS[state['Fog color']];
  const fogC = fogPick ? blend(rgb(fogPick), [0, 0, 0], sky[4] ? .35 : 0) : low;
  const end = +state['Custom end'], start = Math.min(+state['Custom start'], end - 1);
  const [a, b] = { Normal: [60, 320], Clear: [900, 1000], Light: [10, 230], Thick: [0, 90], 'Very thick': [0, 38], Custom: [start, end] }[state['World fog']];
  const clearDay = state['Night fog only'] && !sky[4];
  const fog = d => clearDay ? 0 : Math.max(0, Math.min(1, (d - a) / (b - a)));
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
  night = !!sky[4] && !wet; horizon = hz;
  if (night && state['Night aurora']) for (let x = 0; x < W; x += 2) {
    const y = hz * .3 + Math.sin(x / 31) * 9 + Math.sin(x / 13) * 4, k = 26 + Math.sin(x / 9) * 10, f = bg.createLinearGradient(0, y - k, 0, y + 6);
    f.addColorStop(0, '#9b5cff00'); f.addColorStop(.6, '#8f6bff60'); f.addColorStop(1, '#5cf0c890'); bg.fillStyle = f; bg.fillRect(x, y - k, 2, k + 6);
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
  if (state['Ground mist'] !== 'Off') {
    const m = rgb(GLOWS[state['Mist color']] || '#ff86c8'), k = state['Ground mist'] === 'Thick' ? .75 : .4, y = H * .74;
    const f = bg.createLinearGradient(0, y, 0, H); f.addColorStop(0, css(m, 0)); f.addColorStop(.5, css(blend(m, [255, 255, 255], .3), k)); f.addColorStop(1, css(m, k * .6));
    bg.fillStyle = f; bg.fillRect(0, y, W, H - y);
  }
  paint(0);
}
let night = false, horizon = 0, bits = [];
const glow = n => GLOWS[n] || `hsl(${performance.now() / 12 % 360} 90% 70%)`;
// A burst where the visitor clicked, in world pixels
function burst(e) {
  const kind = state['Hit effect']; if (kind === 'Off' || still) return;
  const b = stage.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, c = glow(state['Effect color']);
  if (kind === 'Shockwave') bits.push({ x, y, ring: 1, life: .5, c });
  else if (kind === 'Slash' || kind === 'Zap') for (let i = 0; i < 40; i++) bits.push({ x: x + i - 20, y: y - (i - 20) * .7 + (kind === 'Zap' ? Math.sin(i * 2.1) * 4 : 0), vx: 0, vy: 0, life: .2 + i / 120, c, s: 2, g: 0 });
  else for (let i = 0; i < 22; i++) { const a = Math.random() * 6.3, v = 20 + Math.random() * 60; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: .7, c: kind === 'Petals' && i % 3 ? '#ffc0dc' : kind === 'Ice' ? '#bfeaff' : c, s: kind === 'Shatter' || kind === 'Ice' ? 3 + i % 3 : kind === 'Petals' ? 2 : 1, g: kind === 'Petals' ? 30 : 110 }); }
}
function paintBits(dt) {
  bits = bits.filter(b => (b.life -= dt) > 0);
  for (const b of bits) {
    g.fillStyle = b.c; g.globalAlpha = Math.min(1, b.life * 3);
    if (b.ring) { const r = (.5 - b.life) * 110; for (let i = 0; i < 60; i++) g.fillRect(Math.round(b.x + Math.cos(i / 9.55) * r), Math.round(b.y + Math.sin(i / 9.55) * r * .5), 2, 2); continue; }
    b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s);
  }
  g.globalAlpha = 1;
}
const TINT = { Purple: '#a66bff', Red: '#ff5a5a', Blue: '#6a9cff', Green: '#6ae07a', Gold: '#ffd060', Pink: '#ff9ad0' };
function paint(dt) {
  g.drawImage(base, 0, 0);
  if (night && state['Shooting stars'] && !still) {
    const t = performance.now() / 1000 % 4;
    if (t < .8) { const n = Math.floor(performance.now() / 4000), x = (rand(n) * .6 + .3) * W - t * 90, y = rand(n + 5) * horizon * .4 + t * 34; for (let i = 0; i < 16; i++) { g.globalAlpha = 1 - i / 16; g.fillStyle = '#fff'; g.fillRect(Math.round(x + i * 2), Math.round(y - i * .75), 2, 1); } g.globalAlpha = 1; }
  }
  paintBits(dt);
  const kind = state['Air particles'], amount = { Few: .4, Normal: 1, Many: 2.2 }[state['Particle amount']];
  const look = { Snow: ['#fff', 9, 4], Sakura: ['#ffc0dc', 11, 12], Embers: ['#ff9a40', -13, 5], Fireflies: ['#f4ff8a', -2, 6], Reiatsu: ['#a66bff', -18, 2], Stardust: ['#e8dcff', 3, 3], Leaves: ['#8fc060', 14, 14], Bubbles: ['#c8f0ff', -9, 8], Meteors: ['#ffb060', 70, 2] }[kind];
  const wind = { Calm: 0, Breeze: 9, Storm: 55 }[state.Wind], grow = { Small: 0, Normal: 0, Big: 1 }[state['Particle size']], small = state['Particle size'] === 'Small';
  if (look) {
    g.fillStyle = TINT[state['Particle color']] || look[0];
    for (let i = 0; i < Math.min(motes.length, 60 * amount); i++) {
      const m = motes[i]; m.y = mod(m.y + look[1] * m.v * dt, H); m.x = mod(m.x + (Math.sin(m.y / 14 + i) * look[2] + wind) * dt, W);
      g.globalAlpha = kind === 'Fireflies' || kind === 'Stardust' ? .35 + .65 * Math.abs(Math.sin(performance.now() / 700 + i)) : .9;
      g.fillRect(Math.round(m.x), Math.round(m.y), small ? 1 : (m.v > 1 ? 2 : 1) + grow, (kind === 'Reiatsu' || kind === 'Meteors' ? 4 : small ? 1 : m.v > 1.2 ? 2 : 1) + grow);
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
  if (document.hidden || !playing() || !onScreen) return;
  paint(Math.min(.1, (now - last) / 1000)); last = now;
};
let onScreen = false;
// On small screens the AI button would cover the menu
new IntersectionObserver(e => { onScreen = e[0].isIntersecting; $('ask').classList.toggle('away', e[0].intersectionRatio > .4); }, { threshold: [0, .4, .5] }).observe(stage);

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
  const h = colorOf('accent', COLORS[state['HUD color']] || '#ff86c8'), dark = { Off: 0, Light: 38, Normal: 66, Dark: 91 }[state['HUD background']];
  for (const [k, v] of Object.entries({
    c: colorOf('menu', COLORS[state['Menu color']]), h, v: colorOf('visual', h),
    name: colorOf('label', 'inherit'), num: colorOf('text', `color-mix(in srgb,${h} 60%,#fff)`),
    b: `color-mix(in srgb,${colorOf('back', '#0b0416')} ${dark}%,transparent)`,
    x: colorOf('cross', state['Crosshair color'] ? h : '#fff'), mk: colorOf('marker', '#fff'), f: colorOf('fog', '#8fb4dc'),
  })) stage.style.setProperty('--' + k, v);
}
function apply() {
  const on = (sel, v) => { $('menu').querySelector(sel).style.display = v ? '' : 'none'; };
  const s = stage.style; tint();
  s.setProperty('--s', { Small: .82, Normal: 1, Big: 1.25 }[state['HUD size']]);
  s.setProperty('--t', state['Text shadow'] ? '1px 2px #0b0416' : 'none');
  $('cross').innerHTML = `<svg viewBox="0 0 26 26" fill="currentColor">${X[state.Crosshair]}</svg>`;
  $('cross').style.scale = { Small: .7, Normal: 1, Big: 1.5 }[state['Crosshair size']];
  $('cross').classList.toggle('bar', state['Crosshair cooldown']);
  hud.dataset.edge = state['HUD edge']; stage.dataset.frame = state['Screen frame']; stage.classList.toggle('scan', state.Scanlines);
  $('look').dataset.filter = state['Color filter']; $('look').dataset.edge = state.Vignette; $('look').dataset.bars = state['Movie bars'];
  view.style.filter = { 'Old film': 'grayscale(.75) sepia(.35) contrast(1.1)', Warm: 'sepia(.3) saturate(1.2)', Cool: 'saturate(.9) hue-rotate(12deg)', Night: 'brightness(.75) saturate(.8)' }[state['Color filter']] || '';
  hud.classList.toggle('rainbow', state['HUD color'] === 'Rainbow' && !mine.accent && !mine.text);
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

pick('All'); wearOnly(setPieces('Phoenix')); openTab(0); rot = goal; apply(); size.observe(stage);
document.fonts?.ready.then(layHud);
if (!still) requestAnimationFrame(loop);
}
