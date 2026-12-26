// Fake provider servers that answer the way each provider's docs say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { PROVIDERS, verify, configured, isTestServer } from '../src/payments.js';

const env = {
  FIB_URL: 'https://fib.test', FIB_CLIENT_ID: 'c', FIB_CLIENT_SECRET: 's',
  QICARD_URL: 'https://qi.test/api/v1', QICARD_USERNAME: 'u', QICARD_PASSWORD: 'p', QICARD_TERMINAL_ID: 't',
  ASIAPAY_URL: 'https://asia.test:5443/apiaccess', ASIAPAY_APP_KEY: 'k', ASIAPAY_APP_SECRET: 's', ASIAPAY_PRIVATE_KEY: 'pk', ASIAPAY_APP_ID: 'app', ASIAPAY_MERCHANT_CODE: 'm',
  FASTPAY_URL: 'https://fast.test', FASTPAY_STORE_ID: 'id', FASTPAY_STORE_PASSWORD: 'pw',
};
const order = { id: 'a'.repeat(32), total: 160000, ref: 'ref1', items: [{ name: 'City', size: '195/65R15', qty: 2, price: 75000 }] };
const urls = { back: 'https://shop.iq/order?id=1', notify: 'https://shop.iq/api/notify/1' };

function fake(routes) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, ...init, json: typeof init.body === 'string' ? JSON.parse(init.body) : null });
    const hit = Object.entries(routes).find(([p]) => url.endsWith(p));
    assert.ok(hit, 'unexpected call ' + url);
    return Response.json(hit[1]);
  };
  return calls;
}
const status = (method, routes) => { fake(routes); return verify(env, { ...order, method }); };

test('FIB', async () => {
  const token = { '/openid-connect/token': { access_token: 'T' } };
  const calls = fake({ ...token, '/protected/v1/payments': { paymentId: 'P', readableCode: 'ABC', qrCode: 'data:image/png;base64,x', personalAppLink: 'https://a', businessAppLink: 'javascript:x' } });
  const r = await PROVIDERS.fib.start(env, order, urls);
  assert.equal(r.ref, 'P');
  assert.deepEqual(r.pay.links, [['Personal', 'https://a']]);
  assert.equal(calls[1].headers.Authorization, 'Bearer T');
  assert.deepEqual(calls[1].json.monetaryValue, { amount: 160000, currency: 'IQD' });
  const s = (st, amount = 160000) => status('fib', { ...token, '/ref1/status': { status: st, amount: { amount, currency: 'IQD' } } });
  assert.equal(await s('PAID'), 'paid');
  assert.equal(await s('PAID', 1000), 'review');
  assert.equal(await s('UNPAID'), 'pending');
  assert.equal(await s('DECLINED'), 'failed');
  assert.equal(await s('REFUNDED'), 'review');
});

test('QiCard', async () => {
  const calls = fake({ '/payment': { paymentId: 'P', formUrl: 'https://qi/form' } });
  assert.deepEqual(await PROVIDERS.qicard.start(env, order, urls), { ref: 'P', pay: { url: 'https://qi/form' } });
  assert.equal(calls[0].headers.Authorization, 'Basic ' + btoa('u:p'));
  assert.equal(calls[0].headers['X-Terminal-Id'], 't');
  const s = (st, canceled = false, amount = 160000) => status('qicard', { '/payment/ref1/status': { status: st, canceled, amount, currency: 'IQD' } });
  assert.equal(await s('SUCCESS'), 'paid');
  assert.equal(await s('SUCCESS', true), 'review');
  assert.equal(await s('SUCCESS', false, 1), 'review');
  assert.equal(await s('CREATED'), 'pending');
  assert.equal(await s('CREATED', true), 'failed');
  assert.equal(await s('AUTHENTICATION_FAILED'), 'failed');
});

test('AsiaPay', async () => {
  const token = { '/v1/token': { token: 'Bearer T' } };
  const calls = fake({ ...token, '/merchant/preOrder': { result: 'SUCCESS', biz_content: { prepay_id: 'P', redirect_url: 'https://asia/pay' } } });
  assert.deepEqual(await PROVIDERS.asiapay.start(env, order, urls), { ref: 'P', pay: { url: 'https://asia/pay' } });
  assert.equal(calls[1].headers.Authorization, 'Bearer T');
  const { sign, ...signed } = calls[1].json;
  const [h, p, sig] = sign.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(p, 'base64url')), signed);
  assert.equal(sig, createHmac('sha256', 'pk').update(`${h}.${p}`).digest('base64url'));
  assert.equal(signed.biz_content.total_amount, '160000.00');
  assert.equal(signed.biz_content.redirect_url, 'callbackUrl=' + urls.back);
  const s = (st, amt = '160000.000') => status('asiapay', { ...token, '/merchant/queryOrder': { result: 'SUCCESS', biz_content: { order_status: st, total_amount: amt, trans_currency: 'IQD' } } });
  assert.equal(await s('PAY_SUCCESS'), 'paid');
  assert.equal(await s('PAY_SUCCESS', '1.000'), 'review');
  assert.equal(await s('WAIT_PAY'), 'pending');
  assert.equal(await s('PAY_FAILED'), 'failed');
});

test('FastPay', async () => {
  const calls = fake({ '/payment/initiation': { code: 200, data: { redirect_uri: 'https://fast/pay' } } });
  await PROVIDERS.fastpay.start(env, order, urls);
  const { cart, bill_amount, order_id } = calls[0].json;
  assert.equal(cart.reduce((s, c) => s + c.sub_total, 0), bill_amount); // delivery included
  assert.match(order_id, /^[a-z0-9]{8,32}$/);
  fake({ '/payment/initiation': { code: 422, messages: ['wrong'], data: null } });
  await assert.rejects(PROVIDERS.fastpay.start(env, order, urls), /422/);
  const s = r => status('fastpay', { '/payment/validate': r });
  assert.equal(await s({ code: 200, data: { status: 'Success', received_amount: '160000.00', currency: 'IQD' } }), 'paid');
  assert.equal(await s({ code: 200, data: { status: 'Success', received_amount: '250.00', currency: 'IQD' } }), 'review');
  assert.equal(await s({ code: 404, data: null }), 'pending');
});

test('missing keys and test servers', () => {
  assert.equal(configured({ ...env, FIB_CLIENT_ID: '' }, 'fib'), false);
  assert.equal(isTestServer({ FASTPAY_URL: 'https://staging-apigw-merchant.fast-pay.iq' }, 'fastpay'), true);
  assert.equal(isTestServer({ QICARD_URL: 'https://3ds-api.qi.iq/api/v1' }, 'qicard'), false);
});
