import { SHOP, METHODS, iqd } from './shop.js';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const q = new URLSearchParams(location.search);
const started = Date.now();
const shopLink = '<a class="btn quiet" href="./#tires">Back to the shop</a>';

function show(o) {
  const via = METHODS[o.method].name;
  const [head, msg] = {
    paid: ['Paid. Thank you!', (o.delivery ? 'We will call you to arrange delivery.' : 'Your tires will be ready to collect at the shop. We will call you.')],
    pending: o.pay?.code ? ['Pay with FIB', 'Scan this code with your FIB app. This page updates once the payment arrives.']
      : [q.has('cancelled') ? 'Payment cancelled' : 'Waiting for your payment', `${via} has not confirmed a payment yet. If you already paid, keep this page open.`],
    failed: ['Payment did not go through', `${via} says the payment was not completed. Your cart is still saved, so you can try again.`],
    expired: ['This order has expired', 'No payment arrived in time. Your cart is still saved, so you can order again.'],
    review: ['We are checking your payment', `Something about this payment needs a person to look at it. Do not pay again. Call us on ${SHOP.phone}.`],
  }[o.status];
  $('head').textContent = head;
  $('msg').textContent = msg + (o.test ? ' (Test order: no real money.)' : '');
  $('fib').hidden = !o.pay?.code;
  if (o.pay?.code && !$('links').innerHTML) {
    const ok = /^data:image\//.test(o.pay.qr ?? '');
    $('qr').hidden = !ok;
    if (ok) $('qr').src = o.pay.qr;
    $('code').textContent = o.pay.code;
    $('links').innerHTML = o.pay.links.map(([n, u]) => `<a class="btn" href="${esc(u)}">${esc(n)}</a>`).join('');
  }
  $('lines').innerHTML = o.items.map(i => `<div class="row"><div><b>${i.qty} &times; ${esc(i.name)}</b><div class="mute">${esc(i.size)}</div></div><span>${iqd(i.price * i.qty)}</span></div>`).join('') +
    (o.delivery ? `<div class="row"><b>Delivery</b><span>${iqd(o.total - o.items.reduce((s, i) => s + i.price * i.qty, 0))}</span></div>` : '') +
    `<div class="row"><b>Total</b><span class="price">${iqd(o.total)}</span></div>`;
  $('ref').textContent = `Order number ${o.id.slice(0, 8)}`;
  $('acts').innerHTML = (o.status === 'pending' && o.pay?.url ? `<a class="btn" href="${esc(o.pay.url)}">Continue to ${esc(via)}</a>` : '') + shopLink;
  if (o.status === 'paid') try { localStorage.removeItem('cart'); } catch {}
}

async function poll() {
  let again = true;
  try {
    const res = await fetch(`api/orders/${encodeURIComponent(q.get('id') ?? '')}`);
    const o = await res.json();
    if (res.status === 404) {
      $('head').textContent = 'Order not found';
      $('msg').textContent = 'Check the link, or call us if you have paid.';
      $('acts').innerHTML = shopLink;
      return;
    }
    if (res.ok) { show(o); again = o.status === 'pending'; }
  } catch { /* offline for a moment: keep trying */ }
  if (again) setTimeout(poll, Date.now() - started < 3e5 ? 4000 : 20000);
}
poll();
