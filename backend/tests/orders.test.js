import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { startDb, stopDb, freshApp, signin, bearer } from './helpers.js';
import Product from '../models/productModel.js';
import { calcPrices } from '../../shared/pricing.js';

let app;
let userToken;
let products;
before(startDb);
after(stopDb);
beforeEach(async () => {
  app = await freshApp();
  userToken = await signin(app, 'user@example.com');
  products = await Product.find().sort({ createdAt: 1 });
});

const address = { fullName: 'Test', address: '1 St', city: 'Chennai', postalCode: '600001', country: 'India' };
const inStock = () => products.filter((p) => p.countInStock > 0);

test('shared pricing: free shipping above the threshold, 15% tax', () => {
  assert.deepEqual(calcPrices([{ price: 25, quantity: 2 }]), { itemsPrice: 50, shippingPrice: 10, taxPrice: 7.5, totalPrice: 67.5 });
  assert.deepEqual(calcPrices([{ price: 120, quantity: 1 }]), { itemsPrice: 120, shippingPrice: 0, taxPrice: 18, totalPrice: 138 });
  assert.equal(calcPrices([{ price: 0.1, quantity: 3 }]).itemsPrice, 0.3);
});

test('order totals are recomputed from catalogue prices, ignoring client prices', async () => {
  const [a, b] = inStock();
  const res = await request(app)
    .post('/api/orders')
    .set(bearer(userToken))
    .send({
      orderItems: [
        { _id: a._id.toString(), quantity: 2, price: 0.01, name: 'hacked' },
        { _id: b._id.toString(), quantity: 1, price: 0.01 },
      ],
      shippingAddress: address,
      paymentMethod: 'PayPal',
      itemsPrice: 0.01,
      shippingPrice: 0,
      taxPrice: 0,
      totalPrice: 0.01,
    });
  assert.equal(res.status, 201);
  const expected = calcPrices([
    { price: a.price, quantity: 2 },
    { price: b.price, quantity: 1 },
  ]);
  const { order } = res.body;
  assert.equal(order.itemsPrice, expected.itemsPrice);
  assert.equal(order.totalPrice, expected.totalPrice);
  assert.equal(order.orderItems[0].name, a.name);
  assert.equal(order.orderItems[0].price, a.price);
});

test('orders reject out-of-stock quantities, unknown products and empty carts', async () => {
  const soldOut = products.find((p) => p.countInStock === 0);
  const out = await request(app)
    .post('/api/orders')
    .set(bearer(userToken))
    .send({ orderItems: [{ _id: soldOut._id.toString(), quantity: 1 }], shippingAddress: address, paymentMethod: 'PayPal' });
  assert.equal(out.status, 400);
  const missing = await request(app)
    .post('/api/orders')
    .set(bearer(userToken))
    .send({ orderItems: [{ _id: '0123456789abcdef01234567', quantity: 1 }], shippingAddress: address, paymentMethod: 'PayPal' });
  assert.equal(missing.status, 400);
  const empty = await request(app)
    .post('/api/orders')
    .set(bearer(userToken))
    .send({ orderItems: [], shippingAddress: address, paymentMethod: 'PayPal' });
  assert.equal(empty.status, 400);
});

async function placeOrder(token = userToken) {
  const res = await request(app)
    .post('/api/orders')
    .set(bearer(token))
    .send({ orderItems: [{ _id: inStock()[0]._id.toString(), quantity: 1 }], shippingAddress: address, paymentMethod: 'PayPal' });
  return res.body.order;
}

test('demo payment (no PayPal credentials) is labelled and cannot be repeated', async () => {
  const order = await placeOrder();
  const paid = await request(app).put(`/api/orders/${order._id}/pay`).set(bearer(userToken)).send({ id: 'whatever' });
  assert.equal(paid.status, 200);
  assert.equal(paid.body.order.isPaid, true);
  assert.equal(paid.body.order.paymentResult.provider, 'demo');
  assert.equal(paid.body.order.paymentResult.status, 'DEMO_SANDBOX');
  const again = await request(app).put(`/api/orders/${order._id}/pay`).set(bearer(userToken)).send({});
  assert.equal(again.status, 400);
});

test('users cannot read or pay other users orders', async () => {
  const order = await placeOrder();
  const other = await request(app).post('/api/users/signup').send({ name: 'Mallory', email: 'm@example.com', password: 'secret1' });
  const otherToken = other.body.token;
  assert.equal((await request(app).get(`/api/orders/${order._id}`).set(bearer(otherToken))).status, 404);
  assert.equal((await request(app).put(`/api/orders/${order._id}/pay`).set(bearer(otherToken)).send({})).status, 404);
  assert.equal((await request(app).get(`/api/orders/${order._id}`).set(bearer(userToken))).status, 200);
});

test('invalid object ids return 404 instead of a server error', async () => {
  const res = await request(app).get('/api/orders/not-an-id').set(bearer(userToken));
  assert.equal(res.status, 404);
});
