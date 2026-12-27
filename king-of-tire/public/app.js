import { SHOP, TYPES, TIRES, METHODS, iqd } from './shop.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const parts = t => t.size.match(/^(\d+)[/x]([\d.]+)Z?R(\d+)/).slice(1); // 205/55R17, 305/40ZR22, 31x10.50R15

// ---- Pictures ----
// One 3D picture per kind of tire: the profile follows the size, the tread follows the type.
const SUV_ROAD = /R06|IT-206/;
function picture(t) {
  const [w, h] = parts(t).map(Number);
  const look = t.type !== 'road' ? t.type : SUV_ROAD.test(t.name) ? 'hwy' : h <= 45 && w > 100 ? 'sport' : 'road';
  return `<img src="tire-${look}.webp" width="800" height="700" loading="lazy" alt="${TYPES[t.type]} tire">`;
}

// ---- Size finder and tire list ----
let type = '', size = '', brand = ''; // at most one of these is set
const fields = ['fW', 'fH', 'fR'];
function fillFinder(from) {
  // Each list only offers sizes in stock for the choices to its left.
  for (let i = from; i < 3; i++) {
    const before = fields.slice(0, i).map(f => $(f).value);
    const opts = [...new Set(TIRES.map(parts).filter(p => before.every((v, j) => p[j] === v)).map(p => p[i]))].sort((a, b) => a - b);
    const old = $(fields[i]).value;
    $(fields[i]).innerHTML = opts.map(o => `<option>${o}</option>`).join('');
    if (opts.includes(old)) $(fields[i]).value = old;
  }
  fitNumbers();
  const inch = picked().includes('x'); // 31x10.50R15 gives the height first, 205/55R16 the width
  $('sep').textContent = inch ? 'x' : '/';
  $('nW').textContent = inch ? 'Height' : 'Width';
  $('nH').textContent = inch ? 'Width' : 'Height';
  $('wheelSize').textContent = picked();
}
// Each list is exactly as wide as its number, so the three read as one size.
function fitNumbers() {
  const box = document.querySelector('.size-pick'), ruler = document.createElement('i');
  box.classList.toggle('long', $('fH').value.length > 3); // 31x10.50R15 needs smaller type
  box.append(ruler);
  for (const f of fields) {
    ruler.textContent = $(f).value;
    $(f).style.width = ruler.getBoundingClientRect().width / parseFloat(getComputedStyle(ruler).fontSize) + .05 + 'em';
  }
  ruler.remove();
}
document.fonts.ready.then(fitNumbers);
const picked = () => TIRES.find(t => parts(t).every((p, i) => p === $(fields[i]).value)).size;

function showTires() {
  $('chips').innerHTML = [['', 'All'], ...Object.entries(TYPES)].map(([k, v]) =>
    `<button type="button" data-type="${k}" aria-pressed="${!size && !brand && k === type}">${v}</button>`).join('') +
    (size || brand ? `<button type="button" data-type="" aria-pressed="true">${esc(size || brand)}: clear</button>` : '');
  $('tiresH').textContent = size ? `Tires in ${size}` : brand ? `${brand} tires` : type ? `${TYPES[type]} tires` : 'All tires';
  // One block per model, with a line for each size.
  const models = new Map();
  for (const t of TIRES.filter(t => size ? t.size === size : brand ? t.name.startsWith(brand) : !type || t.type === type)) models.set(t.name, [...(models.get(t.name) ?? []), t]);
  $('grid').innerHTML = [...models].map(([name, list]) => `<article class="model">${picture(list[0])}
    <div><h3>${esc(name)}</h3><p class="mute">${TYPES[list[0].type]}</p></div>
    <ul>${list.map(t => `<li class="tire"><p class="size">${esc(t.size)} <span>${esc(t.load)}</span></p><span class="price">${iqd(t.price)}</span><button type="button" data-add="${esc(t.id)}" aria-label="Add ${esc(name)} ${esc(t.size)} to cart">Add</button></li>`).join('')}</ul></article>`).join('');
}

// ---- Cart ----
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
let cart = Object.fromEntries(Object.entries(store.get('cart') ?? {}).filter(([id, q]) => TIRES.some(t => t.id === id) && q >= 1 && q <= 20));
let config = null;

function setQty(id, qty) {
  if (qty < 1) delete cart[id]; else cart[id] = Math.min(qty, 20);
  store.set('cart', cart);
  showCart();
}
function showCart() {
  const items = Object.entries(cart).map(([id, qty]) => ({ ...TIRES.find(t => t.id === id), qty }));
  $('cartBtn').textContent = `Cart (${items.reduce((s, i) => s + i.qty, 0)})`;
  $('lines').innerHTML = items.map(i => `<div class="row"><div><b>${esc(i.name)}</b><div class="mute">${esc(i.size)}, ${iqd(i.price)} each</div></div>
    <div class="step"><button type="button" data-step="-1" data-id="${esc(i.id)}" aria-label="One less ${esc(i.name)} ${esc(i.size)}">&minus;</button><b>${i.qty}</b><button type="button" data-step="1" data-id="${esc(i.id)}" aria-label="One more ${esc(i.name)} ${esc(i.size)}">+</button></div></div>`).join('')
    || '<p>No tires yet. Add some from the list and they will show here.</p>';
  const open = config?.methods?.length;
  $('form').hidden = !items.length || !open;
  $('callBox').hidden = !items.length || !!open;
  $('callTotal').textContent = iqd(items.reduce((s, i) => s + i.price * i.qty, 0));
  const home = $('gHome').checked;
  $('addr').hidden = !home;
  $('total').textContent = iqd(items.reduce((s, i) => s + i.price * i.qty, 0) + (home ? SHOP.deliveryFee : 0));
}
function showMethods() {
  const open = config?.methods ?? [];
  const chosen = document.querySelector('[name=method]:checked')?.value;
  $('methods').innerHTML = '<legend>Pay with</legend>' + Object.entries(METHODS).map(([k, m]) => {
    const on = open.includes(k);
    return `<label class="pick"><input type="radio" name="method" id="m-${k}" value="${k}" ${on ? '' : 'disabled'} ${on && k === chosen ? 'checked' : ''}><div><b>${m.name}</b><span>${on ? m.note : 'Not available yet'}</span></div></label>`;
  }).join('');
}

async function pay(e) {
  e.preventDefault();
  const fail = (msg, id) => { $('err').textContent = msg; if (id) $(id).focus(); };
  const home = $('gHome').checked, method = document.querySelector('[name=method]:checked')?.value;
  if ($('cName').value.trim().length < 2) return fail('Enter your name.', 'cName');
  if (!/^(0|\+?964|00964)?7\d{9}$/.test($('cPhone').value.replace(/[\s()-]/g, ''))) return fail('Enter an Iraqi mobile number, like 0750 555 0100.', 'cPhone');
  if (home && $('cAddr').value.trim().length < 5) return fail('Enter the delivery address.', 'cAddr');
  if (!method) return fail('Choose how to pay.');
  fail('');
  $('go').disabled = true;
  $('go').textContent = `Opening ${METHODS[method].name}\u2026`;
  try {
    const res = await fetch('api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: Object.entries(cart).map(([id, qty]) => ({ id, qty })), name: $('cName').value, phone: $('cPhone').value, delivery: home, address: $('cAddr').value, method }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    location.href = data.go;
  } catch (err) {
    fail(err instanceof TypeError || err instanceof SyntaxError ? 'No connection to the shop. Check your internet and try again.' : err.message);
    reset();
  }
}
const reset = () => { $('go').disabled = false; $('go').textContent = 'Pay now'; };

// ---- Start ----
fillFinder(0); $('fW').value = '205'; fillFinder(1); // start on a common car size
showTires(); showCart(); showMethods();
$('ways').innerHTML = Object.values(METHODS).map(m => `<div><div class="big">${m.name}</div><p>${m.note}</p></div>`).join('');
$('fee').textContent = $('callFee').textContent = iqd(SHOP.deliveryFee);
$('sPhone').textContent = SHOP.phone; $('hPhone').textContent = $('callBtn').textContent = `Call ${SHOP.phone}`;
$('sPhone').href = $('hPhone').href = $('callBtn').href = 'tel:' + SHOP.phone.replace(/[^\d+]/g, '');
for (const [id, v] of [['sAddr', SHOP.address], ['sHours', SHOP.hours]]) { $(id).textContent = v; $(id).parentElement.hidden = !v; }
$('brands').textContent = SHOP.brands.join(', ');

fields.forEach((f, i) => $(f).addEventListener('change', () => fillFinder(i + 1)));
$('find').addEventListener('submit', e => { e.preventDefault(); size = picked(); type = brand = ''; showTires(); $('tires').scrollIntoView(); });
$('seeRydanz').addEventListener('click', () => { brand = 'Rydanz'; type = size = ''; showTires(); $('tires').scrollIntoView(); });
$('chips').addEventListener('click', e => { const b = e.target.closest('[data-type]'); if (b) { type = b.dataset.type; size = brand = ''; showTires(); } });
$('grid').addEventListener('click', e => {
  const b = e.target.closest('[data-add]');
  if (!b) return;
  setQty(b.dataset.add, (cart[b.dataset.add] ?? 0) + 1);
  b.textContent = `Added (${cart[b.dataset.add]})`;
});
$('lines').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) setQty(b.dataset.id, cart[b.dataset.id] + +b.dataset.step); });
$('cartBtn').addEventListener('click', () => $('cart').showModal());
$('close').addEventListener('click', () => $('cart').close());
$('cart').addEventListener('click', e => { if (e.target === $('cart')) $('cart').close(); });
$('form').addEventListener('change', showCart);
$('form').addEventListener('submit', pay);
addEventListener('pageshow', reset); // coming Back from a payment page

try { config = await (await fetch('api/config')).json(); } catch {}
showMethods(); showCart();
$('payNote').hidden = !!config?.methods?.length;
const notes = [SHOP.sample && 'Sample tires, prices and shop details.', config?.demo && 'Test mode: no money is taken.'].filter(Boolean);
if (notes.length) { $('note').textContent = notes.join(' '); $('note').hidden = false; }
