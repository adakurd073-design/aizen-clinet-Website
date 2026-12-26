import { SHOP, TYPES, TIRES, METHODS, iqd } from './shop.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const parts = t => t.size.match(/^(\d+)\/(\d+)R(\d+)/).slice(1);

// ---- Drawings ----
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n)).join('');
function wheel(size) {
  return `<svg viewBox="0 0 600 600" role="img" aria-label="Tire marked King Of Tire, ${esc(size)}">
  <defs><path id="up" d="M96 300a204 204 0 0 1 408 0"/><path id="dn" d="M72 300a228 228 0 0 0 456 0"/>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4f2f2"/><stop offset="1" stop-color="#9b9598"/></linearGradient>
  <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#38353b"/><stop offset="1" stop-color="#17161a"/></linearGradient></defs>
  <circle cx="318" cy="322" r="276" fill="#8a0b1f"/>
  ${ring(48, a => `<rect x="287" y="10" width="26" height="40" rx="4" fill="#17161a" transform="rotate(${a} 300 300)"/>`)}
  <circle cx="300" cy="300" r="276" fill="#17161a"/><circle cx="300" cy="300" r="262" fill="url(#wall)"/>
  <circle cx="300" cy="300" r="252" fill="none" stroke="#4d494f" stroke-width="2"/><circle cx="300" cy="300" r="178" fill="none" stroke="#4d494f" stroke-width="3"/>
  <g fill="#fff" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" text-anchor="middle">
  <text font-size="52" letter-spacing="5"><textPath href="#up" startOffset="50%">KING OF TIRE</textPath></text>
  <text font-size="46" letter-spacing="5"><textPath href="#dn" startOffset="50%" id="wheelSize">${esc(size)}</textPath></text></g>
  <circle cx="300" cy="300" r="168" fill="#0d0c0f"/><circle cx="300" cy="300" r="160" fill="none" stroke="url(#rim)" stroke-width="14"/>
  ${ring(5, a => `<g transform="rotate(${a} 300 300)"><path d="M272 262 256 148h88l-16 114z" fill="url(#rim)"/><path d="M300 250V148h44l-16 114z" fill="#17161a" opacity=".16"/></g>`)}
  <circle cx="300" cy="300" r="68" fill="url(#rim)"/><circle cx="300" cy="300" r="50" fill="#b5122b"/>
  <path fill="#ffd21f" d="M268 284l16 14 16-24 16 24 16-14-7 32h-50zM275 320h50v7h-50z"/></svg>`;
}
// Tread seen head-on: ribs for roads, blocks for rough ground, wide ribs for loads.
const TREADS = {
  car: '<path d="M88 0v190M118 0v190M182 0v190M212 0v190" stroke="#0a090b" stroke-width="5"/>' +
    [...Array(12)].map((_, i) => `<path d="M60 ${i * 18 - 12}l24 12M240 ${i * 18 - 12}l-24 12M124 ${i * 18 - 6}l22 10M176 ${i * 18 - 6}l-22 10" stroke="#0a090b" stroke-width="4"/>`).join(''),
  suv: '<path d="M150 0l-10 24 20 32-20 32 20 32-20 32 20 38" fill="none" stroke="#0a090b" stroke-width="9"/>' +
    [...Array(7)].map((_, i) => `<path d="M58 ${i * 32 - 6}h34l14 12 26-6M242 ${i * 32 + 10}h-34l-14 12-26-6" fill="none" stroke="#0a090b" stroke-width="9"/>`).join(''),
  van: '<path d="M96 0v190M132 0v190M168 0v190M204 0v190" stroke="#0a090b" stroke-width="8"/>' +
    [...Array(10)].map((_, i) => `<path d="M56 ${i * 21}h20M244 ${i * 21}h-20" stroke="#0a090b" stroke-width="6"/>`).join(''),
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
  const t = $('wheelSize');
  if (t) t.textContent = picked();
}
const picked = () => `${$('fW').value}/${$('fH').value}R${$('fR').value}`;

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
$('wheel').innerHTML = wheel('205/55R16');
fillFinder(0); $('fW').value = '205'; fillFinder(1);
showTires(); showCart(); showMethods();
$('ways').innerHTML = Object.values(METHODS).map(m => `<div><div class="big">${m.name}</div><p>${m.note}</p></div>`).join('');
$('fee').textContent = iqd(SHOP.deliveryFee);
$('sPhone').textContent = SHOP.phone; $('sAddr').textContent = SHOP.address; $('sHours').textContent = SHOP.hours;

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
