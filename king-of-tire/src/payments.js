// One entry per provider. start() opens a payment and returns { ref, pay }.
// check() asks the provider itself what happened and returns { status, amount }.
// Notifications and return URLs are never trusted; they only trigger check().

async function call(url, { headers, ...init } = {}) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    ...init,
    headers: { Accept: 'application/json', ...headers },
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = null; }
  if (!res.ok || !data) throw new Error(`${new URL(url).host} answered ${res.status}: ${text.slice(0, 300)}`);
  return data;
}
const post = (url, body, headers) =>
  call(url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...headers } });

const https = url => {
  if (!/^https:\/\//.test(url ?? '')) throw new Error('Provider did not return a payment link');
  return url;
};

const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function jwt(payload, secret) {
  const enc = new TextEncoder();
  const body = [{ typ: 'JWT', alg: 'HS256' }, payload].map(p => b64url(enc.encode(JSON.stringify(p)))).join('.');
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return body + '.' + b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(body))));
}

// ---- FIB (First Iraqi Bank) ----
async function fibHeaders(env) {
  const { access_token } = await call(`${env.FIB_URL}/auth/realms/fib-online-shop/protocol/openid-connect/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'client_credentials', client_id: env.FIB_CLIENT_ID, client_secret: env.FIB_CLIENT_SECRET,
    }),
  });
  return { Authorization: `Bearer ${access_token}` };
}
const fib = {
  keys: ['FIB_URL', 'FIB_CLIENT_ID', 'FIB_CLIENT_SECRET'],
  async start(env, order, urls) {
    const p = await post(`${env.FIB_URL}/protected/v1/payments`, {
      monetaryValue: { amount: order.total, currency: 'IQD' },
      description: 'King Of Tire order',
      statusCallbackUrl: urls.notify,
      redirectUri: urls.back,
      expiresIn: 'PT1H',
    }, await fibHeaders(env));
    if (!p.paymentId) throw new Error('FIB returned no payment id');
    return {
      ref: p.paymentId,
      pay: { code: p.readableCode, qr: p.qrCode, until: p.validUntil, links: [
        ['Personal', p.personalAppLink], ['Business', p.businessAppLink], ['Corporate', p.corporateAppLink],
      ].filter(l => /^https:\/\//.test(l[1] ?? '')) },
    };
  },
  async check(env, order) {
    const p = await call(`${env.FIB_URL}/protected/v1/payments/${encodeURIComponent(order.ref)}/status`, { headers: await fibHeaders(env) });
    return {
      status: { PAID: 'paid', DECLINED: 'failed', UNPAID: 'pending' }[p.status] ?? 'review',
      amount: p.amount?.amount, currency: p.amount?.currency,
    };
  },
};

// ---- QiCard ----
const qiHeaders = env => ({
  Authorization: 'Basic ' + btoa(`${env.QICARD_USERNAME}:${env.QICARD_PASSWORD}`),
  'X-Terminal-Id': env.QICARD_TERMINAL_ID,
});
const qicard = {
  keys: ['QICARD_URL', 'QICARD_USERNAME', 'QICARD_PASSWORD', 'QICARD_TERMINAL_ID'],
  async start(env, order, urls) {
    const p = await post(`${env.QICARD_URL}/payment`, {
      requestId: order.id, amount: order.total, currency: 'IQD', locale: 'en_US',
      finishPaymentUrl: urls.back, notificationUrl: urls.notify,
    }, qiHeaders(env));
    if (!p.paymentId) throw new Error('QiCard returned no payment id');
    return { ref: p.paymentId, pay: { url: https(p.formUrl) } };
  },
  async check(env, order) {
    const p = await call(`${env.QICARD_URL}/payment/${encodeURIComponent(order.ref)}/status`, { headers: qiHeaders(env) });
    const failed = p.canceled || ['FAILED', 'AUTHENTICATION_FAILED'].includes(p.status);
    return {
      status: p.status === 'SUCCESS' ? (p.canceled ? 'review' : 'paid') : failed ? 'failed' : 'pending',
      amount: p.amount, currency: p.currency,
    };
  },
};

// ---- AsiaPay (asiapay.iq) ----
async function asia(env, path, method, biz) {
  const base = `${env.ASIAPAY_URL}/payment/gateway/payment/v1`;
  const key = { 'X-APP-Key': env.ASIAPAY_APP_KEY };
  const { token } = await post(`${base}/token`, { appSecret: env.ASIAPAY_APP_SECRET }, key);
  if (!token) throw new Error('AsiaPay returned no token');
  const body = {
    biz_content: { appid: env.ASIAPAY_APP_ID, merch_code: env.ASIAPAY_MERCHANT_CODE, ...biz },
    method,
    nonce_str: crypto.randomUUID().replaceAll('-', ''),
    sign_type: 'JWTSecret',
    timestamp: String(Math.floor(Date.now() / 1000)),
    version: '1.0',
  };
  body.sign = await jwt(body, env.ASIAPAY_PRIVATE_KEY);
  return post(`${base}/merchant/${path}`, body, { ...key, Authorization: token });
}
const asiapay = {
  keys: ['ASIAPAY_URL', 'ASIAPAY_APP_KEY', 'ASIAPAY_APP_SECRET', 'ASIAPAY_PRIVATE_KEY', 'ASIAPAY_APP_ID', 'ASIAPAY_MERCHANT_CODE'],
  async start(env, order, urls) {
    const r = await asia(env, 'preOrder', 'payment.preorder', {
      business_type: 'BuyGoods', merch_order_id: order.id,
      redirect_url: 'callbackUrl=' + urls.back, // prefix required; copied from AsiaPay's WooCommerce plugin
      notify_url: urls.notify,
      timeout_express: '60m', title: 'King Of Tire order', total_amount: order.total.toFixed(2),
      trade_type: 'Checkout', trans_currency: 'IQD',
    });
    if (r.result !== 'SUCCESS') throw new Error(`AsiaPay refused: ${r.code} ${r.msg}`);
    return { ref: r.biz_content.prepay_id, pay: { url: https(r.biz_content.redirect_url) } };
  },
  async check(env, order) {
    const r = await asia(env, 'queryOrder', 'payment.queryorder', { merch_order_id: order.id });
    if (r.result !== 'SUCCESS') throw new Error(`AsiaPay refused: ${r.code} ${r.msg}`);
    const p = r.biz_content;
    // Their docs only name PAY_SUCCESS, so anything unfamiliar stays pending.
    return {
      status: p.order_status === 'PAY_SUCCESS' ? 'paid' : /FAIL|CLOSE|CANCEL|EXPIRE/i.test(p.order_status) ? 'failed' : 'pending',
      amount: p.total_amount, currency: p.trans_currency,
    };
  },
};

// ---- FastPay ----
const fastStore = env => ({ store_id: env.FASTPAY_STORE_ID, store_password: env.FASTPAY_STORE_PASSWORD });
const fastpay = {
  keys: ['FASTPAY_URL', 'FASTPAY_STORE_ID', 'FASTPAY_STORE_PASSWORD'],
  async start(env, order, urls) {
    const cart = order.items.map(i => ({ name: `${i.name} ${i.size}`, qty: i.qty, unit_price: i.price, sub_total: i.price * i.qty }));
    const rest = order.total - cart.reduce((s, c) => s + c.sub_total, 0);
    if (rest) cart.push({ name: 'Delivery', qty: 1, unit_price: rest, sub_total: rest });
    const r = await post(`${env.FASTPAY_URL}/api/v1/public/pgw/payment/initiation`, {
      ...fastStore(env), order_id: order.id, bill_amount: order.total, currency: 'IQD',
      success_url: urls.back, cancel_url: urls.back + '&cancelled=1', callback_url: urls.notify, cart,
    });
    if (r.code !== 200) throw new Error(`FastPay refused: ${r.code} ${r.messages}`);
    return { ref: order.id, pay: { url: https(r.data?.redirect_uri) } };
  },
  async check(env, order) {
    const r = await post(`${env.FASTPAY_URL}/api/v1/public/pgw/payment/validate`, { ...fastStore(env), order_id: order.id });
    if (r.code === 404) return { status: 'pending' }; // nothing paid yet
    if (r.code !== 200) throw new Error(`FastPay refused: ${r.code} ${r.messages}`);
    return { status: r.data?.status === 'Success' ? 'paid' : 'pending', amount: r.data?.received_amount, currency: r.data?.currency };
  },
};

export const PROVIDERS = { fib, qicard, asiapay, fastpay };
export const configured = (env, method) => PROVIDERS[method].keys.every(k => env[k]);
export const isTestServer = (env, method) => /stage|staging|sandbox|test|dev|localhost|127\.0\.0\.1/.test(env[PROVIDERS[method].keys[0]]);

// A payment only counts as paid if the full amount arrived in dinars.
export async function verify(env, order) {
  const r = await PROVIDERS[order.method].check(env, order);
  if (r.status === 'paid' && !(Number(r.amount) === order.total && r.currency === 'IQD')) return 'review';
  return r.status;
}
