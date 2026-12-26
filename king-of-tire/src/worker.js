import { SHOP, TIRES, METHODS } from '../public/shop.js';
import { PROVIDERS, configured, isTestServer, verify } from './payments.js';

const DAY = 864e5;
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
class Problem extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const demo = env => env.DEMO === '1';
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function readOrder(body) {
  if (!Array.isArray(body?.items) || !body.items.length || body.items.length > 30) throw new Problem('Your cart is empty.');
  const seen = new Set();
  const items = body.items.map(item => {
    const { id, qty } = item ?? {};
    const t = TIRES.find(t => t.id === id);
    if (!t || seen.has(id)) throw new Problem('A tire in your cart is no longer sold. Remove it and try again.');
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Problem('Choose between 1 and 20 of each tire.');
    seen.add(id);
    return { id, name: t.name, size: t.size, qty, price: t.price }; // price always comes from shop.js
  });
  const name = text(body.name, 80);
  if (name.length < 2) throw new Problem('Enter your name.');
  const phone = text(body.phone, 30).replace(/[\s()-]/g, '').replace(/^(\+|00)964/, '0').replace(/^0?7/, '07');
  if (!/^07\d{9}$/.test(phone)) throw new Problem('Enter an Iraqi mobile number, like 0750 555 0100.');
  const delivery = body.delivery === true;
  const address = delivery ? text(body.address, 300) : '';
  if (delivery && address.length < 5) throw new Problem('Enter the delivery address.');
  if (!Object.hasOwn(METHODS, body.method ?? '')) throw new Problem('Choose how to pay.');
  const total = items.reduce((s, i) => s + i.price * i.qty, 0) + (delivery ? SHOP.deliveryFee : 0);
  return { items, name, phone, delivery, address, method: body.method, total };
}

async function createOrder(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  if (env.ORDER_LIMIT && !(await env.ORDER_LIMIT.limit({ key: ip })).success) {
    throw new Problem('Too many orders at once. Wait a minute and try again.', 429);
  }
  const order = { id: crypto.randomUUID().replaceAll('-', ''), ...readOrder(await request.json().catch(() => null)) };
  const real = configured(env, order.method);
  if (!real && !demo(env)) throw new Problem(`${METHODS[order.method].name} is not available yet. Choose another way to pay.`);

  await env.DB.prepare(
    `INSERT INTO orders (id, created, status, test, method, name, phone, delivery, address, items, total)
     VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(order.id, Date.now(), !real || isTestServer(env, order.method) ? 1 : 0, order.method, order.name, order.phone,
    order.delivery ? 1 : 0, order.address, JSON.stringify(order.items), order.total).run();

  const origin = new URL(request.url).origin;
  const back = `${origin}/order?id=${order.id}`;
  let started;
  try {
    started = real
      ? await PROVIDERS[order.method].start(env, order, { back, notify: `${origin}/api/notify/${order.id}` })
      : { ref: 'demo', pay: { url: `${origin}/demo-pay?id=${order.id}` } };
  } catch (e) {
    console.error('start failed', order.method, order.id, e.message);
    await env.DB.prepare(`UPDATE orders SET status = 'failed' WHERE id = ?`).bind(order.id).run();
    throw new Problem(`${METHODS[order.method].name} is not answering. You have not been charged. Try again or choose another way to pay.`, 502);
  }
  await env.DB.prepare('UPDATE orders SET ref = ?, pay = ? WHERE id = ?').bind(started.ref, JSON.stringify(started.pay), order.id).run();
  // FIB shows its QR code on our own order page; the others have their own page.
  return json({ id: order.id, go: started.pay.url ?? back });
}

const load = async (env, id) => {
  const row = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  if (!row) throw new Problem('Order not found.', 404);
  return { ...row, items: JSON.parse(row.items), pay: JSON.parse(row.pay ?? 'null') };
};

// Ask the provider and store the answer. "paid" is final; anything else can
// still change, because a customer may retry on the provider's page.
async function refresh(env, order) {
  if (order.status === 'paid' || !order.ref || order.ref === 'demo') return order;
  // Claim the check, so many open pages cannot hammer the provider.
  const now = Date.now();
  const claim = await env.DB.prepare('UPDATE orders SET checked = ? WHERE id = ? AND checked < ?').bind(now, order.id, now - 3000).run();
  if (!claim.meta.changes) return order;
  try {
    let status = await verify(env, order);
    if (status === 'pending' && now - order.created > DAY) status = 'expired';
    await env.DB.prepare(`UPDATE orders SET status = ? WHERE id = ? AND status != 'paid'`).bind(status, order.id).run();
    return { ...order, status };
  } catch (e) {
    console.error('check failed', order.method, order.id, e.message);
    return order;
  }
}

const publicOrder = o => ({
  id: o.id, status: o.status, test: !!o.test, method: o.method, items: o.items, total: o.total,
  delivery: !!o.delivery, pay: o.status === 'pending' ? o.pay : null,
});

async function isAdmin(request, env) {
  if (!env.ADMIN_KEY) return false;
  const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(request.headers.get('Authorization') ?? ''), hash(`Bearer ${env.ADMIN_KEY}`)]);
  return a.reduce((d, x, i) => d | (x ^ b[i]), 0) === 0;
}

async function api(request, env) {
  const { pathname } = new URL(request.url);
  const route = `${request.method} ${pathname}`;
  let m;

  if (route === 'GET /api/config') {
    return json({ demo: demo(env), methods: Object.keys(METHODS).filter(k => demo(env) || configured(env, k)) });
  }
  if (route === 'POST /api/orders') return createOrder(request, env);
  if ((m = route.match(/^GET \/api\/orders\/([0-9a-f]{32})$/))) {
    const order = await load(env, m[1]);
    return json(publicOrder(order.status === 'pending' ? await refresh(env, order) : order));
  }
  if ((m = route.match(/^POST \/api\/notify\/([0-9a-f]{32})$/))) {
    const order = await load(env, m[1]);
    // A page may have checked moments ago, before the money arrived, so skip that wait.
    await env.DB.prepare('UPDATE orders SET checked = MIN(checked, ?) WHERE id = ?').bind(Date.now() - 3001, order.id).run();
    await refresh(env, order);
    return new Response('SUCCESS');
  }
  if (demo(env) && (m = route.match(/^POST \/api\/demo\/([0-9a-f]{32})\/(paid|failed)$/))) {
    await env.DB.prepare(`UPDATE orders SET status = ? WHERE id = ? AND ref = 'demo' AND status = 'pending'`).bind(m[2], m[1]).run();
    return json({ ok: true });
  }
  if (pathname.startsWith('/api/admin/')) {
    if (!(await isAdmin(request, env))) throw new Problem('Wrong password.', 401);
    if (route === 'GET /api/admin/orders') {
      const { results } = await env.DB.prepare(
        'SELECT id, created, status, test, method, name, phone, delivery, address, items, total, ref, done FROM orders ORDER BY created DESC LIMIT 200').all();
      return json(results.map(r => ({ ...r, items: JSON.parse(r.items) })));
    }
    if ((m = route.match(/^POST \/api\/admin\/orders\/([0-9a-f]{32})\/(done|open)$/))) {
      await env.DB.prepare('UPDATE orders SET done = ? WHERE id = ?').bind(m[2] === 'done' ? 1 : 0, m[1]).run();
      return json({ ok: true });
    }
  }
  throw new Problem('Not found.', 404);
}

export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      return await api(request, env);
    } catch (e) {
      if (e instanceof Problem) return json({ error: e.message }, e.status);
      console.error(e.stack);
      return json({ error: 'Something went wrong on our side. Try again.' }, 500);
    }
  },
  async scheduled(_event, env) {
    const { results } = await env.DB.prepare(
      `SELECT id FROM orders WHERE status = 'pending' AND ref != 'demo' ORDER BY checked LIMIT 10`).all();
    for (const { id } of results) await refresh(env, await load(env, id));
  },
};
