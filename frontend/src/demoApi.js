// In-browser stand-in for the Express + MongoDB API, used for the static
// GitHub Pages demo (VITE_DEMO=true). It mirrors backend/routes/* — including
// server-side pricing from the catalogue, owner checks, admin guards and the
// labelled demo payment — and keeps data in localStorage, so every visitor gets
// a private sandbox. The real backend is unchanged.
import axios from 'axios';
import { catalog, sampleUsers } from '@shared/catalog.js';
import { calcPrices, PAYMENT_METHODS } from '@shared/pricing.js';

export const isDemo = import.meta.env.VITE_DEMO === 'true';

const DB_KEY = 'loomline-demo-db-v1';
const DEMO_PASSWORD = '123456';
const SEARCH_PAGE_SIZE = 8;
const ADMIN_PAGE_SIZE = 10;

const now = () => new Date().toISOString();
const newId = () =>
  (Date.now().toString(16) + Math.random().toString(16).slice(2) + '000000000000000000000000').slice(0, 24);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sampleOrders(products, shopperId) {
  const orders = [];
  let n = 0;
  for (let daysAgo = 13; daysAgo >= 1; daysAgo -= 1) {
    const count = 1 + ((daysAgo * 7) % 3);
    for (let k = 0; k < count; k += 1) {
      const p = products[(daysAgo + k) % products.length];
      const quantity = 1 + ((daysAgo + k) % 2);
      const items = [{ _id: newId(), product: p._id, name: p.name, slug: p.slug, image: p.image, price: p.price, quantity }];
      const date = new Date(Date.now() - daysAgo * 86400000 + k * 3600000).toISOString();
      n += 1;
      orders.push({
        _id: `sample${String(n).padStart(18, '0')}`,
        orderItems: items,
        shippingAddress: { fullName: 'Sample Customer', address: '1 Sample Street', city: 'Chennai', postalCode: '600001', country: 'India' },
        paymentMethod: 'PayPal',
        paymentResult: { id: `SAMPLE-${daysAgo}-${k}`, status: 'DEMO_SANDBOX', provider: 'demo' },
        ...calcPrices(items),
        user: shopperId,
        isPaid: true,
        paidAt: date,
        isDelivered: daysAgo > 3,
        deliveredAt: daysAgo > 3 ? date : undefined,
        createdAt: date,
      });
    }
  }
  return orders;
}

export function seed() {
  const createdAt = now();
  const users = sampleUsers.map((u, i) => ({ ...u, _id: `user${String(i + 1).padStart(20, '0')}`, password: DEMO_PASSWORD, createdAt }));
  const products = catalog.map((p, i) => ({
    ...p,
    _id: `prod${String(i + 1).padStart(20, '0')}`,
    reviews: p.reviews.map((r, j) => ({ ...r, _id: `rev${i}${j}`, createdAt })),
    createdAt,
    updatedAt: createdAt,
  }));
  const shopper = users.find((u) => !u.isAdmin);
  return { users, products, orders: sampleOrders(products, shopper._id) };
}

function load() {
  try {
    const db = JSON.parse(localStorage.getItem(DB_KEY));
    if (db && db.users && db.products && db.orders) return db;
  } catch {
    /* fall through to a fresh seed */
  }
  const db = seed();
  save(db);
  return db;
}

function save(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* ignore quota errors */
  }
}

export const resetDemo = () => localStorage.removeItem(DB_KEY);

const publicUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  isAdmin: u.isAdmin,
  token: btoa(JSON.stringify({ _id: u._id })),
});
const withoutPassword = ({ password: _password, ...u }) => u;

function authUser(db, headers = {}) {
  const raw = (headers.get ? headers.get('authorization') : headers.authorization || headers.Authorization) || '';
  try {
    const { _id } = JSON.parse(atob(raw.replace(/^Bearer /i, '')));
    const user = db.users.find((u) => u._id === _id);
    if (user) return user;
  } catch {
    /* invalid token */
  }
  throw new HttpError(401, 'Authentication required');
}

function adminUser(db, headers) {
  const user = authUser(db, headers);
  if (!user.isAdmin) throw new HttpError(403, 'Admin access required');
  return user;
}

const required = (value, field) => {
  if (value === undefined || value === null || String(value).trim() === '') throw new HttpError(400, `${field}: is required`);
  return String(value).trim();
};
const emailOf = (value) => {
  const email = required(value, 'email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'email: must be a valid email');
  return email;
};
const passwordOf = (value) => {
  if (typeof value !== 'string' || value.length < 6) throw new HttpError(400, 'password: must be at least 6 characters');
  return value;
};

function paginate(list, query, fallback) {
  const page = Math.max(1, Number(query.get('page')) || 1);
  const pageSize = Math.max(1, Math.min(48, Number(query.get('pageSize')) || fallback));
  return {
    products: list.slice(pageSize * (page - 1), pageSize * page),
    countProducts: list.length,
    page,
    pages: Math.ceil(list.length / pageSize),
  };
}

function searchProducts(db, q) {
  const text = (q.get('query') || '').slice(0, 100);
  const category = q.get('category') || '';
  const price = q.get('price') || '';
  const rating = q.get('rating') || '';
  const order = q.get('order') || '';
  const [min, max] = price.split('-').map(Number);
  let list = db.products.filter(
    (p) =>
      (!text || text === 'all' || p.name.toLowerCase().includes(text.toLowerCase())) &&
      (!category || category === 'all' || p.category === category) &&
      (!rating || rating === 'all' || p.rating >= Number(rating)) &&
      (!price || price === 'all' || Number.isNaN(min) || (p.price >= min && p.price <= max))
  );
  const sorters = {
    lowest: (a, b) => a.price - b.price,
    highest: (a, b) => b.price - a.price,
    toprated: (a, b) => b.rating - a.rating,
    newest: (a, b) => (b.createdAt > a.createdAt ? 1 : -1),
  };
  list = [...list].sort(sorters[order] || ((a, b) => (a._id < b._id ? 1 : -1)));
  return paginate(list, q, SEARCH_PAGE_SIZE);
}

function summary(db) {
  const daily = {};
  db.orders.forEach((o) => {
    const day = o.createdAt.slice(0, 10);
    daily[day] = daily[day] || { _id: day, orders: 0, sales: 0 };
    daily[day].orders += 1;
    daily[day].sales += o.totalPrice;
  });
  const cats = {};
  db.products.forEach((p) => {
    cats[p.category] = (cats[p.category] || 0) + 1;
  });
  return {
    users: [{ _id: null, numUsers: db.users.length }],
    orders: db.orders.length
      ? [{ _id: null, numOrders: db.orders.length, totalSales: db.orders.reduce((a, o) => a + o.totalPrice, 0) }]
      : [],
    dailyOrders: Object.values(daily).sort((a, b) => (a._id > b._id ? 1 : -1)),
    productCategories: Object.entries(cats).map(([_id, count]) => ({ _id, count })),
  };
}

// Same rules as POST /api/orders: prices come from the catalogue.
function createOrder(db, user, body) {
  const items = Array.isArray(body.orderItems) ? body.orderItems : [];
  if (!items.length) throw new HttpError(400, 'orderItems: cart is empty');
  if (!PAYMENT_METHODS.includes(body.paymentMethod)) throw new HttpError(400, 'paymentMethod: invalid');
  const a = body.shippingAddress || {};
  const shippingAddress = {
    fullName: required(a.fullName, 'shippingAddress.fullName'),
    address: required(a.address, 'shippingAddress.address'),
    city: required(a.city, 'shippingAddress.city'),
    postalCode: required(a.postalCode, 'shippingAddress.postalCode'),
    country: required(a.country, 'shippingAddress.country'),
    location: a.location,
  };
  const quantities = new Map();
  items.forEach((i) => {
    const quantity = Math.floor(Number(i.quantity));
    if (!(quantity >= 1 && quantity <= 99)) throw new HttpError(400, 'orderItems.quantity: invalid');
    quantities.set(i._id, (quantities.get(i._id) || 0) + quantity);
  });
  const orderItems = [...quantities].map(([id, quantity]) => {
    const p = db.products.find((x) => x._id === id);
    if (!p) throw new HttpError(400, `Product ${id} no longer exists`);
    if (p.countInStock < quantity) throw new HttpError(400, `Only ${p.countInStock} left of ${p.name}`);
    return { _id: newId(), product: p._id, name: p.name, slug: p.slug, image: p.image, price: p.price, quantity };
  });
  const order = {
    _id: newId(),
    orderItems,
    shippingAddress,
    paymentMethod: body.paymentMethod,
    ...calcPrices(orderItems),
    user: user._id,
    isPaid: false,
    isDelivered: false,
    createdAt: now(),
  };
  db.orders.push(order);
  return order;
}

export function route(db, method, path, query, body, headers) {
  const find = (list, id, what) => {
    const item = list.find((x) => x._id === id);
    if (!item) throw new HttpError(404, `${what} Not Found`);
    return item;
  };
  let m;

  if (path === '/api/keys/paypal') return { clientId: '', mode: 'demo' };
  if (path === '/api/keys/google') return { key: '' };
  if (path === '/api/upload') throw new HttpError(503, 'Image upload is disabled in the live demo');
  if (path === '/api/seed' && method === 'post') {
    adminUser(db, headers);
    const fresh = seed();
    Object.assign(db, fresh);
    return { message: 'Database reseeded', products: fresh.products.length, users: fresh.users.length, orders: fresh.orders.length };
  }

  // products
  if (path === '/api/products') {
    if (method === 'get') return db.products;
    if (method === 'post') {
      adminUser(db, headers);
      const t = Date.now();
      const product = {
        _id: newId(), name: `New product ${t}`, slug: `new-product-${t}`, image: '/images/p1.jpg', images: [],
        price: 0, category: 'Uncategorised', brand: 'Loomline', countInStock: 0, rating: 0, numReviews: 0,
        reviews: [], description: 'Describe this product.', createdAt: now(), updatedAt: now(),
      };
      db.products.push(product);
      return { message: 'Product Created', product };
    }
  }
  if (path === '/api/products/categories') return [...new Set(db.products.map((p) => p.category))];
  if (path === '/api/products/search') return searchProducts(db, query);
  if (path === '/api/products/admin') {
    adminUser(db, headers);
    return paginate(db.products, query, ADMIN_PAGE_SIZE);
  }
  if ((m = path.match(/^\/api\/products\/slug\/(.+)$/))) {
    const product = db.products.find((p) => p.slug === decodeURIComponent(m[1]));
    if (!product) throw new HttpError(404, 'Product Not Found');
    return product;
  }
  if ((m = path.match(/^\/api\/products\/([^/]+)\/reviews$/)) && method === 'post') {
    const user = authUser(db, headers);
    const product = find(db.products, m[1], 'Product');
    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'rating: must be 1-5');
    const comment = required(body.comment, 'comment');
    if (product.reviews.find((r) => r.user === user._id || (!r.user && r.name === user.name))) {
      throw new HttpError(400, 'You already submitted a review');
    }
    const review = { _id: newId(), user: user._id, name: user.name, rating, comment, createdAt: now() };
    product.reviews.push(review);
    product.numReviews = product.reviews.length;
    product.rating = product.reviews.reduce((a, r) => a + r.rating, 0) / product.reviews.length;
    return { message: 'Review Created', review, numReviews: product.numReviews, rating: product.rating };
  }
  if ((m = path.match(/^\/api\/products\/([^/]+)$/))) {
    const product = find(db.products, m[1], 'Product');
    if (method === 'get') return product;
    adminUser(db, headers);
    if (method === 'put') {
      const slug = required(body.slug, 'slug').toLowerCase();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new HttpError(400, 'slug: use lowercase letters, numbers and dashes');
      const price = Number(body.price);
      const countInStock = Number(body.countInStock);
      if (!(price >= 0)) throw new HttpError(400, 'price: must be 0 or more');
      if (!Number.isInteger(countInStock) || countInStock < 0) throw new HttpError(400, 'countInStock: must be a whole number');
      if (db.products.some((p) => p !== product && (p.slug === slug || p.name === body.name))) {
        throw new HttpError(400, 'Another product already uses that name or slug');
      }
      Object.assign(product, {
        name: required(body.name, 'name'),
        slug,
        price,
        countInStock,
        image: required(body.image, 'image'),
        images: Array.isArray(body.images) ? body.images : [],
        category: required(body.category, 'category'),
        brand: required(body.brand, 'brand'),
        description: required(body.description, 'description'),
        updatedAt: now(),
      });
      return { message: 'Product Updated', product };
    }
    if (method === 'delete') {
      db.products = db.products.filter((p) => p !== product);
      return { message: 'Product Deleted' };
    }
  }

  // users
  if (path === '/api/users/signin') {
    const email = String(body.email || '').toLowerCase();
    const user = db.users.find((u) => u.email === email && u.password === body.password);
    if (!user) throw new HttpError(401, 'Invalid email or password');
    return publicUser(user);
  }
  if (path === '/api/users/signup') {
    const email = emailOf(body.email);
    const name = required(body.name, 'name');
    const password = passwordOf(body.password);
    if (db.users.find((u) => u.email === email)) throw new HttpError(400, 'Email is already registered');
    const user = { _id: newId(), name, email, password, isAdmin: false, createdAt: now() };
    db.users.push(user);
    return publicUser(user);
  }
  if (path === '/api/users/forget-password') {
    emailOf(body.email);
    return { message: 'Demo mode: no email is sent. Sign in with the demo password instead.' };
  }
  if (path === '/api/users/reset-password') throw new HttpError(400, 'Password reset emails are disabled in the live demo');
  if (path === '/api/users/profile' && method === 'put') {
    const user = authUser(db, headers);
    if (body.email) {
      const email = emailOf(body.email);
      if (email !== user.email && db.users.some((u) => u.email === email)) throw new HttpError(400, 'Email is already registered');
      user.email = email;
    }
    if (body.name) user.name = String(body.name).trim();
    if (body.password) user.password = passwordOf(body.password);
    return publicUser(user);
  }
  if (path === '/api/users') {
    adminUser(db, headers);
    return db.users.map(withoutPassword);
  }
  if ((m = path.match(/^\/api\/users\/([^/]+)$/))) {
    const admin = adminUser(db, headers);
    const user = find(db.users, m[1], 'User');
    if (method === 'get') return withoutPassword(user);
    if (method === 'put') {
      const email = emailOf(body.email);
      if (email !== user.email && db.users.some((u) => u.email === email)) throw new HttpError(400, 'Email is already registered');
      if (user._id === admin._id && !body.isAdmin) throw new HttpError(400, 'You cannot remove your own admin role');
      user.name = required(body.name, 'name');
      user.email = email;
      user.isAdmin = Boolean(body.isAdmin);
      return { message: 'User Updated', user: withoutPassword(user) };
    }
    if (method === 'delete') {
      if (user.isAdmin) throw new HttpError(400, 'Admin users cannot be deleted');
      db.users = db.users.filter((u) => u !== user);
      return { message: 'User Deleted' };
    }
  }

  // orders
  if (path === '/api/orders') {
    if (method === 'get') {
      adminUser(db, headers);
      return db.orders
        .map((o) => {
          const u = db.users.find((x) => x._id === o.user);
          return { ...o, user: u ? { _id: u._id, name: u.name } : null };
        })
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    }
    if (method === 'post') {
      const user = authUser(db, headers);
      return { message: 'New Order Created', order: createOrder(db, user, body) };
    }
  }
  if (path === '/api/orders/summary') {
    adminUser(db, headers);
    return summary(db);
  }
  if (path === '/api/orders/mine') {
    const user = authUser(db, headers);
    return db.orders.filter((o) => o.user === user._id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }
  if ((m = path.match(/^\/api\/orders\/([^/]+)(\/pay|\/deliver)?$/))) {
    const user = authUser(db, headers);
    const order = db.orders.find((o) => o._id === m[1]);
    if (!order || (!user.isAdmin && order.user !== user._id)) throw new HttpError(404, 'Order Not Found');
    if (!m[2] && method === 'get') return order;
    if (!m[2] && method === 'delete') {
      adminUser(db, headers);
      db.orders = db.orders.filter((o) => o !== order);
      return { message: 'Order Deleted' };
    }
    if (m[2] === '/pay') {
      if (order.user !== user._id) throw new HttpError(404, 'Order Not Found');
      if (order.isPaid) throw new HttpError(400, 'Order is already paid');
      order.isPaid = true;
      order.paidAt = now();
      order.paymentResult = { id: `DEMO-${order._id}`, status: 'DEMO_SANDBOX', update_time: now(), email_address: user.email, provider: 'demo' };
      return { message: 'Order Paid', order };
    }
    if (m[2] === '/deliver') {
      adminUser(db, headers);
      if (!order.isPaid) throw new HttpError(400, 'Order must be paid before delivery');
      order.isDelivered = true;
      order.deliveredAt = now();
      return { message: 'Order Delivered', order };
    }
  }

  throw new HttpError(404, 'Not found');
}

export function installDemoApi() {
  axios.defaults.adapter = async (config) => {
    const url = new URL(String(config.url).trim(), window.location.origin);
    const method = (config.method || 'get').toLowerCase();
    let body = config.data;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        /* keep raw */
      }
    }
    await new Promise((r) => setTimeout(r, 120)); // feel like a network call
    const db = load();
    try {
      const data = route(db, method, url.pathname.replace(/\/$/, ''), url.searchParams, body || {}, config.headers || {});
      save(db);
      return { data: JSON.parse(JSON.stringify(data)), status: 200, statusText: 'OK', headers: {}, config, request: {} };
    } catch (err) {
      const status = err.status || 500;
      const error = new Error(err.message);
      error.config = config;
      error.response = { data: { message: err.message }, status, statusText: 'Error', headers: {}, config };
      throw error;
    }
  };
}
