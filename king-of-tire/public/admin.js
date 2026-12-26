import { METHODS, iqd } from './shop.js';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LABEL = { paid: 'Paid', pending: 'Not paid yet', failed: 'Payment failed', expired: 'Expired', review: 'Check with provider before handing over' };
let key = sessionStorage.getItem('key') ?? '', orders = [];

async function api(path, method = 'GET') {
  const res = await fetch('api/admin/' + path, { method, headers: { Authorization: 'Bearer ' + key } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
function show() {
  const list = orders.filter(o => $('all').checked || (!o.done && ['paid', 'review'].includes(o.status)));
  $('list').innerHTML = list.map(o => `<div class="row" style="align-items:flex-start;flex-wrap:wrap"><div style="flex:1 1 300px">
    <h3>${esc(o.name)}, <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a></h3>
    <p>${o.items.map(i => `${i.qty} &times; ${esc(i.name)} ${esc(i.size)}`).join('<br>')}</p>
    <p>${o.delivery ? 'Deliver to: ' + esc(o.address) : 'Collecting at the shop'}</p>
    <p class="mute">${new Date(o.created).toLocaleString()}, order ${esc(o.id.slice(0, 8))}${o.ref && o.ref !== 'demo' ? `, ${METHODS[o.method].name} ref ${esc(o.ref)}` : ''}</p></div>
    <div><div class="price">${iqd(o.total)}</div><p class="${o.status === 'paid' && !o.test ? '' : 'err'}">${o.test ? 'TEST, no money. ' : ''}${LABEL[o.status]} (${METHODS[o.method].name})</p>
    <button class="quiet" type="button" data-id="${esc(o.id)}" data-to="${o.done ? 'open' : 'done'}">${o.done ? 'Reopen' : 'Handed over'}</button></div></div>`).join('')
    || '<p>No paid orders waiting.</p>';
}
async function refresh() {
  $('err').textContent = '';
  try {
    orders = await api('orders');
    sessionStorage.setItem('key', key);
    $('login').hidden = true; $('tools').hidden = false;
    show();
  } catch (e) { $('err').textContent = e.message; }
}
$('login').addEventListener('submit', e => { e.preventDefault(); key = $('key').value; refresh(); });
$('reload').addEventListener('click', refresh);
$('all').addEventListener('change', show);
$('list').addEventListener('click', async e => {
  const b = e.target.closest('[data-id]');
  if (!b) return;
  try { await api(`orders/${b.dataset.id}/${b.dataset.to}`, 'POST'); await refresh(); } catch (x) { $('err').textContent = x.message; }
});
if (key) refresh();
