import { pathToFileURL } from 'url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import config from './config.js';
import Product from './models/productModel.js';
import User from './models/userModel.js';
import Order from './models/orderModel.js';
import { catalog, sampleUsers } from '../shared/catalog.js';
import { calcPrices } from '../shared/pricing.js';

const DEFAULT_PASSWORD = '123456';

// Deterministic sample orders spread over the last two weeks so the admin
// dashboard has something to chart. Mirrors sampleOrders() in the demo API.
function sampleOrders(products, shopper) {
  const orders = [];
  for (let daysAgo = 13; daysAgo >= 1; daysAgo -= 1) {
    const count = 1 + ((daysAgo * 7) % 3);
    for (let k = 0; k < count; k += 1) {
      const p = products[(daysAgo + k) % products.length];
      const quantity = 1 + ((daysAgo + k) % 2);
      const items = [{ product: p._id, name: p.name, slug: p.slug, image: p.image, price: p.price, quantity }];
      const date = new Date(Date.now() - daysAgo * 86400000 + k * 3600000);
      orders.push({
        orderItems: items,
        shippingAddress: { fullName: 'Sample Customer', address: '1 Sample Street', city: 'Chennai', postalCode: '600001', country: 'India' },
        paymentMethod: 'PayPal',
        paymentResult: { id: `SAMPLE-${daysAgo}-${k}`, status: 'DEMO_SANDBOX', provider: 'demo' },
        ...calcPrices(items),
        user: shopper._id,
        isPaid: true,
        paidAt: date,
        isDelivered: daysAgo > 3,
        deliveredAt: daysAgo > 3 ? date : undefined,
        createdAt: date,
        updatedAt: date,
      });
    }
  }
  return orders;
}

export async function seedDatabase({ password = process.env.SEED_PASSWORD || DEFAULT_PASSWORD } = {}) {
  await Promise.all([Product.deleteMany({}), User.deleteMany({}), Order.deleteMany({})]);
  const users = await User.insertMany(
    sampleUsers.map((u) => ({ ...u, password: bcrypt.hashSync(password, 10) }))
  );
  const products = await Product.insertMany(catalog);
  const shopper = users.find((u) => !u.isAdmin);
  const orders = await Order.insertMany(sampleOrders(products, shopper), { timestamps: false });
  return { products: products.length, users: users.length, orders: orders.length };
}

// CLI: `npm run seed`
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (config.isProduction && process.env.ALLOW_SEED !== 'true') {
    console.error('Refusing to seed in production. Set ALLOW_SEED=true and SEED_PASSWORD to override.');
    process.exit(1);
  }
  if (!config.mongoUri) {
    console.error('Set MONGODB_URI first (the in-memory dev database seeds itself).');
    process.exit(1);
  }
  await mongoose.connect(config.mongoUri);
  console.log(await seedDatabase());
  await mongoose.disconnect();
}
