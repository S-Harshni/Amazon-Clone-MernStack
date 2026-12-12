import { describe, expect, it, beforeEach } from 'vitest';
import { route, seed } from '../demoApi';
import { calcPrices } from '@shared/pricing.js';

const q = (s = '') => new URLSearchParams(s);
let db;
const signin = (email) => route(db, 'post', '/api/users/signin', q(), { email, password: '123456' }, {});
const auth = (user) => ({ authorization: `Bearer ${user.token}` });
const address = { fullName: 'T', address: 'A', city: 'C', postalCode: '1', country: 'IN' };

describe('demo API (mirrors the Express routes)', () => {
  beforeEach(() => {
    db = seed();
  });

  it('prices orders from the catalogue and ignores client prices', () => {
    const user = signin('user@example.com');
    const p = db.products.find((x) => x.countInStock > 1);
    const { order } = route(db, 'post', '/api/orders', q(), {
      orderItems: [{ _id: p._id, quantity: 2, price: 0.01 }],
      shippingAddress: address,
      paymentMethod: 'PayPal',
      totalPrice: 0.01,
    }, auth(user));
    expect(order.totalPrice).toBe(calcPrices([{ price: p.price, quantity: 2 }]).totalPrice);
    expect(order.orderItems[0].price).toBe(p.price);
  });

  it('rejects out-of-stock quantities', () => {
    const user = signin('user@example.com');
    const soldOut = db.products.find((x) => x.countInStock === 0);
    expect(() =>
      route(db, 'post', '/api/orders', q(), { orderItems: [{ _id: soldOut._id, quantity: 1 }], shippingAddress: address, paymentMethod: 'PayPal' }, auth(user))
    ).toThrow(/left of/);
  });

  it('labels demo payments and only lets admins mark delivery', () => {
    const user = signin('user@example.com');
    const admin = signin('admin@example.com');
    const p = db.products.find((x) => x.countInStock > 0);
    const { order } = route(db, 'post', '/api/orders', q(), { orderItems: [{ _id: p._id, quantity: 1 }], shippingAddress: address, paymentMethod: 'PayPal' }, auth(user));
    const paid = route(db, 'put', `/api/orders/${order._id}/pay`, q(), {}, auth(user));
    expect(paid.order.paymentResult).toMatchObject({ provider: 'demo', status: 'DEMO_SANDBOX' });
    expect(() => route(db, 'put', `/api/orders/${order._id}/pay`, q(), {}, auth(user))).toThrow(/already paid/);
    expect(() => route(db, 'put', `/api/orders/${order._id}/deliver`, q(), {}, auth(user))).toThrow(/Admin/);
    expect(route(db, 'put', `/api/orders/${order._id}/deliver`, q(), {}, auth(admin)).order.isDelivered).toBe(true);
  });

  it('hides other users orders and guards admin routes', () => {
    const user = signin('user@example.com');
    const other = route(db, 'post', '/api/users/signup', q(), { name: 'M', email: 'm@example.com', password: 'secret1' }, {});
    const mine = route(db, 'get', '/api/orders/mine', q(), {}, auth(user));
    expect(() => route(db, 'get', `/api/orders/${mine[0]._id}`, q(), {}, auth(other))).toThrow(/Not Found/);
    expect(() => route(db, 'get', '/api/users', q(), {}, auth(user))).toThrow(/Admin/);
    expect(() => route(db, 'get', '/api/orders', q(), {}, {})).toThrow(/Authentication/);
  });

  it('validates signup and never returns passwords', () => {
    expect(() => route(db, 'post', '/api/users/signup', q(), { name: 'x', email: 'bad', password: '123456' }, {})).toThrow(/email/);
    expect(() => route(db, 'post', '/api/users/signup', q(), { name: 'x', email: 'a@b.co', password: '1' }, {})).toThrow(/password/);
    const admin = signin('admin@example.com');
    const users = route(db, 'get', '/api/users', q(), {}, auth(admin));
    expect(users.every((u) => u.password === undefined)).toBe(true);
  });

  it('searches with filters and pagination', () => {
    const res = route(db, 'get', '/api/products/search', q('category=Shirts&query=all'), {}, {});
    expect(res.countProducts).toBe(2);
    expect(route(db, 'get', '/api/products/search', q('price=1-50'), {}, {}).products.every((p) => p.price <= 50)).toBe(true);
  });
});
