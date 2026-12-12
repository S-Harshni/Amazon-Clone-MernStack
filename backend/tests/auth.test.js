import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { startDb, stopDb, freshApp, signin, bearer } from './helpers.js';
import { setMailTransport } from '../lib/mailer.js';
import User from '../models/userModel.js';

let app;
before(startDb);
after(stopDb);
beforeEach(async () => {
  app = await freshApp();
});

test('signin returns a token for valid credentials and never the password hash', async () => {
  const res = await request(app).post('/api/users/signin').send({ email: 'user@example.com', password: '123456' });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
  assert.equal(res.body.isAdmin, false);
  assert.equal(res.body.password, undefined);
});

test('signin rejects a wrong password', async () => {
  const res = await request(app).post('/api/users/signin').send({ email: 'user@example.com', password: 'nope00' });
  assert.equal(res.status, 401);
});

test('signin rejects operator injection in the body', async () => {
  const res = await request(app).post('/api/users/signin').send({ email: { $ne: null }, password: { $ne: null } });
  assert.equal(res.status, 400);
});

test('signup validates input and refuses duplicate emails', async () => {
  const bad = await request(app).post('/api/users/signup').send({ name: '', email: 'x', password: '1' });
  assert.equal(bad.status, 400);
  const dup = await request(app).post('/api/users/signup').send({ name: 'A', email: 'user@example.com', password: 'secret1' });
  assert.equal(dup.status, 400);
  const ok = await request(app).post('/api/users/signup').send({ name: 'New', email: 'New@Example.com', password: 'secret1' });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.email, 'new@example.com');
  assert.equal(ok.body.isAdmin, false);
});

test('signup cannot self-assign admin', async () => {
  const res = await request(app)
    .post('/api/users/signup')
    .send({ name: 'Eve', email: 'eve@example.com', password: 'secret1', isAdmin: true });
  assert.equal(res.status, 201);
  assert.equal(res.body.isAdmin, false);
});

test('protected routes require a valid bearer token', async () => {
  assert.equal((await request(app).get('/api/orders/mine')).status, 401);
  assert.equal((await request(app).get('/api/orders/mine').set(bearer('garbage'))).status, 401);
});

test('tokens of deleted users stop working', async () => {
  const token = await signin(app, 'user@example.com');
  await User.deleteOne({ email: 'user@example.com' });
  assert.equal((await request(app).get('/api/orders/mine').set(bearer(token))).status, 401);
});

test('password reset uses a single-use emailed token and does not reveal accounts', async () => {
  const sent = [];
  setMailTransport(async (m) => sent.push(m));
  try {
    const unknown = await request(app).post('/api/users/forget-password').send({ email: 'nobody@example.com' });
    assert.equal(unknown.status, 200);
    assert.equal(sent.length, 0);

    const known = await request(app).post('/api/users/forget-password').send({ email: 'user@example.com' });
    assert.equal(known.status, 200);
    assert.equal(known.body.message, unknown.body.message);
    assert.equal(sent.length, 1);
    const token = sent[0].text.match(/reset-password\/([a-f0-9]+)/)[1];

    const reset = await request(app).post('/api/users/reset-password').send({ token, password: 'newpass1' });
    assert.equal(reset.status, 200);
    const reuse = await request(app).post('/api/users/reset-password').send({ token, password: 'another1' });
    assert.equal(reuse.status, 400);
    assert.ok(await signin(app, 'user@example.com', 'newpass1'));
  } finally {
    setMailTransport(null);
  }
});

test('auth endpoints are rate limited', async () => {
  const limited = await freshApp({ rateLimit: { auth: 3 } });
  const statuses = [];
  for (let i = 0; i < 4; i += 1) {
    const res = await request(limited).post('/api/users/signin').send({ email: 'user@example.com', password: 'wrong1' });
    statuses.push(res.status);
  }
  assert.deepEqual(statuses, [401, 401, 401, 429]);
});

test('security headers are set', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.ok(res.headers['content-security-policy']);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
});
