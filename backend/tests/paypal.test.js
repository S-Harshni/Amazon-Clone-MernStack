import { test, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { startDb, stopDb, freshApp, signin, bearer } from './helpers.js';
import config from '../config.js';
import { setPaypalFetch } from '../lib/paypal.js';
import Product from '../models/productModel.js';

let app;
let token;
let order;
before(startDb);
after(stopDb);
beforeEach(async () => {
  config.paypal = { ...config.paypal, clientId: 'cid', clientSecret: 'secret', enabled: true };
  app = await freshApp();
  token = await signin(app, 'user@example.com');
  const product = await Product.findOne({ countInStock: { $gt: 0 } });
  const res = await request(app)
    .post('/api/orders')
    .set(bearer(token))
    .send({
      orderItems: [{ _id: product._id.toString(), quantity: 1 }],
      shippingAddress: { fullName: 'T', address: 'A', city: 'C', postalCode: '1', country: 'IN' },
      paymentMethod: 'PayPal',
    });
  order = res.body.order;
});
afterEach(() => {
  config.paypal = { ...config.paypal, clientId: '', clientSecret: '', enabled: false };
  setPaypalFetch((...a) => fetch(...a));
});

const fakePaypal = (paypalOrder) => async (url) => {
  if (url.endsWith('/v1/oauth2/token')) return new Response(JSON.stringify({ access_token: 't' }));
  return new Response(JSON.stringify(paypalOrder));
};

test('with PayPal configured, a verified capture with the right amount marks the order paid', async () => {
  setPaypalFetch(
    fakePaypal({ id: 'PAYPAL123', status: 'COMPLETED', purchase_units: [{ amount: { currency_code: 'USD', value: order.totalPrice.toFixed(2) } }], payer: { email_address: 'buyer@example.com' } })
  );
  const res = await request(app).put(`/api/orders/${order._id}/pay`).set(bearer(token)).send({ id: 'PAYPAL123' });
  assert.equal(res.status, 200);
  assert.equal(res.body.order.paymentResult.provider, 'paypal');
});

test('with PayPal configured, an amount mismatch is rejected', async () => {
  setPaypalFetch(fakePaypal({ id: 'PAYPAL124', status: 'COMPLETED', purchase_units: [{ amount: { currency_code: 'USD', value: '0.01' } }] }));
  const res = await request(app).put(`/api/orders/${order._id}/pay`).set(bearer(token)).send({ id: 'PAYPAL124' });
  assert.equal(res.status, 402);
});

test('with PayPal configured, an uncaptured order or missing id is rejected', async () => {
  setPaypalFetch(fakePaypal({ id: 'PAYPAL125', status: 'APPROVED', purchase_units: [] }));
  assert.equal((await request(app).put(`/api/orders/${order._id}/pay`).set(bearer(token)).send({ id: 'PAYPAL125' })).status, 402);
  assert.equal((await request(app).put(`/api/orders/${order._id}/pay`).set(bearer(token)).send({})).status, 402);
});
