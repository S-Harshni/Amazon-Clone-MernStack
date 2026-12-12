import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { startDb, stopDb, freshApp, signin, bearer } from './helpers.js';
import Product from '../models/productModel.js';
import Order from '../models/orderModel.js';

let app;
let userToken;
let adminToken;
before(startDb);
after(stopDb);
beforeEach(async () => {
  app = await freshApp();
  userToken = await signin(app, 'user@example.com');
  adminToken = await signin(app, 'admin@example.com');
});

test('seed route is not reachable anonymously or by GET, and is admin-only', async () => {
  assert.equal((await request(app).get('/api/seed')).status, 404);
  assert.equal((await request(app).post('/api/seed')).status, 401);
  assert.equal((await request(app).post('/api/seed').set(bearer(userToken))).status, 403);
  const ok = await request(app).post('/api/seed').set(bearer(adminToken));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.products, 4);
});

test('marking an order delivered requires admin', async () => {
  const order = await Order.findOne({ isPaid: true, isDelivered: false });
  assert.equal((await request(app).put(`/api/orders/${order._id}/deliver`).set(bearer(userToken))).status, 403);
  const ok = await request(app).put(`/api/orders/${order._id}/deliver`).set(bearer(adminToken));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.order.isDelivered, true);
});

const adminOnly = [
  ['get', '/api/orders'],
  ['get', '/api/orders/summary'],
  ['get', '/api/users'],
  ['get', '/api/products/admin'],
  ['post', '/api/products'],
  ['post', '/api/upload'],
];
for (const [method, url] of adminOnly) {
  test(`${method.toUpperCase()} ${url} is admin-only`, async () => {
    assert.equal((await request(app)[method](url)).status, 401);
    assert.equal((await request(app)[method](url).set(bearer(userToken))).status, 403);
  });
}

test('admin can list orders and read the dashboard summary', async () => {
  const orders = await request(app).get('/api/orders').set(bearer(adminToken));
  assert.equal(orders.status, 200);
  assert.ok(orders.body.length > 0);
  const summary = await request(app).get('/api/orders/summary').set(bearer(adminToken));
  assert.equal(summary.status, 200);
  assert.equal(summary.body.users[0].numUsers, 2);
});

test('product updates are validated', async () => {
  const product = await Product.findOne();
  const bad = await request(app)
    .put(`/api/products/${product._id}`)
    .set(bearer(adminToken))
    .send({ name: 'x', slug: 'Bad Slug!', price: -5 });
  assert.equal(bad.status, 400);
  const good = await request(app)
    .put(`/api/products/${product._id}`)
    .set(bearer(adminToken))
    .send({ ...product.toObject(), _id: undefined, price: '99.5', slug: 'renamed-shirt' });
  assert.equal(good.status, 200);
  assert.equal(good.body.product.price, 99.5);
});

test('the admin user cannot be deleted', async () => {
  const users = await request(app).get('/api/users').set(bearer(adminToken));
  const admin = users.body.find((u) => u.isAdmin);
  assert.equal(admin.password, undefined);
  assert.equal((await request(app).delete(`/api/users/${admin._id}`).set(bearer(adminToken))).status, 400);
});

test('search escapes regex input and paginates', async () => {
  const res = await request(app).get('/api/products/search?query=(.*&page=1');
  assert.equal(res.status, 200);
  assert.equal(res.body.countProducts, 0);
  const all = await request(app).get('/api/products/search?query=all&category=Shirts');
  assert.equal(all.body.countProducts, 2);
});

test('reviews: one per user, rating 1-5', async () => {
  const product = await Product.findOne();
  const bad = await request(app).post(`/api/products/${product._id}/reviews`).set(bearer(userToken)).send({ rating: 9, comment: 'x' });
  assert.equal(bad.status, 400);
  const ok = await request(app).post(`/api/products/${product._id}/reviews`).set(bearer(userToken)).send({ rating: 5, comment: 'Great' });
  assert.equal(ok.status, 201);
  const dup = await request(app).post(`/api/products/${product._id}/reviews`).set(bearer(userToken)).send({ rating: 4, comment: 'Again' });
  assert.equal(dup.status, 400);
});
