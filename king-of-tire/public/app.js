import { SHOP, TYPES, TIRES, METHODS, iqd } from './shop.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const parts = t => t.size.match(/^(\d+)[/x]([\d.]+)Z?R(\d+)/).slice(1); // 205/55R17, 305/40ZR22, 31x10.50R15

// ---- Drawings ----
// Tread seen head-on: ribs for roads, blocks for rough ground, deep lugs for mud.
const TREADS = {
  road: '<path d="M88 0v190M118 0v190M182 0v190M212 0v190" stroke="#0a090b" stroke-width="5"/>' +
    [...Array(12)].map((_, i) => `<path d="M60 ${i * 18 - 12}l24 12M240 ${i * 18 - 12}l-24 12M124 ${i * 18 - 6}l22 10M176 ${i * 18 - 6}l-22 10" stroke="#0a090b" stroke-width="4"/>`).join(''),
  at: '<path d="M150 0l-10 24 20 32-20 32 20 32-20 32 20 38" fill="none" stroke="#0a090b" stroke-width="9"/>' +
    [...Array(7)].map((_, i) => `<path d="M58 ${i * 32 - 6}h34l14 12 26-6M242 ${i * 32 + 10}h-34l-14 12-26-6" fill="none" stroke="#0a090b" stroke-width="9"/>`).join(''),
  mud: [...Array(5)].map((_, i) => `<path d="M52 ${i * 44}h52l16 14v16l-16 8H52M248 ${i * 44 + 20}h-52l-16 14v16l16 8h52M136 ${i * 44 + 4}l28 12-6 20-26-10z" fill="none" stroke="#0a090b" stroke-width="12"/>`).join(''),
  winter: '<path d="M96 0v190M204 0v190" stroke="#0a090b" stroke-width="7"/>' +
    [...Array(8)].map((_, i) => `<path d="M58 ${i * 26}l32 10M242 ${i * 26}l-32 10M150 ${i * 26 + 14}l-48-16M150 ${i * 26 + 14}l48-16" stroke="#0a090b" stroke-width="7"/><path d="M106 ${i * 26 + 12}l8-4 8 6 8-4 8 6M194 ${i * 26 + 12}l-8-4-8 6-8-4-8 6" fill="none" stroke="#0a090b" stroke-width="2"/>`).join(''),
};
const tread = type => `<svg viewBox="0 0 300 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <path d="M78 190V0h180v190z" fill="#dcd6d8"/><path d="M52 190V0h196v190z" fill="#2b292e"/>${TREADS[type]}
  <path d="M52 0h16v190H52z" fill="#4a474e"/><path d="M222 0h26v190h-26z" fill="#0a090b" opacity=".45"/></svg>`;

// ---- Size finder and tire list ----
let type = '', size = '';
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
  $('wheelSize').textContent = picked();
}
const picked = () => TIRES.find(t => parts(t).every((p, i) => p === $(fields[i]).value)).size;

function showTires() {
  $('chips').innerHTML = [['', 'All'], ...Object.entries(TYPES)].map(([k, v]) =>
    `<button type="button" data-type="${k}" aria-pressed="${!size && k === type}">${v}</button>`).join('') +
    (size ? `<button type="button" data-type="" aria-pressed="true">${esc(size)}: clear size</button>` : '');
  $('tiresH').textContent = size ? `Tires in ${size}` : type ? `${TYPES[type]} tires` : 'All tires';
  $('grid').innerHTML = TIRES.filter(t => size ? t.size === size : !type || t.type === type).map(t => `<article class="tire">${tread(t.type)}
    <h3>${esc(t.name)}</h3><p class="size">${esc(t.size)} ${esc(t.load)}</p><p class="mute">${TYPES[t.type]}</p>
    <div class="buy"><span class="price">${iqd(t.price)}</span><button type="button" data-add="${esc(t.id)}" aria-label="Add ${esc(t.name)} ${esc(t.size)} to cart">Add</button></div></article>`).join('');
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
  $('form').hidden = !items.length;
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
$('fee').textContent = iqd(SHOP.deliveryFee);
$('sPhone').textContent = $('bPhone').textContent = SHOP.phone; $('bPhone').href = 'tel:' + SHOP.phone.replace(/[^\d+]/g, ''); 
for (const [id, v] of [['sAddr', SHOP.address], ['sHours', SHOP.hours]]) { $(id).textContent = v; $(id).parentElement.hidden = !v; }
$('brands').textContent = SHOP.brands.join(', ');

fields.forEach((f, i) => $(f).addEventListener('change', () => fillFinder(i + 1)));
$('find').addEventListener('submit', e => { e.preventDefault(); size = picked(); type = ''; showTires(); $('tires').scrollIntoView(); });
$('chips').addEventListener('click', e => { const b = e.target.closest('[data-type]'); if (b) { type = b.dataset.type; size = ''; showTires(); } });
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
showMethods();
const notes = [SHOP.sample && 'Sample tires, prices and shop details.', config?.demo && 'Test mode: no money is taken.'].filter(Boolean);
if (notes.length) { $('note').textContent = notes.join(' '); $('note').hidden = false; }
