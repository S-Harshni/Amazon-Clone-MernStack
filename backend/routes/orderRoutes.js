import express from 'express';
import expressAsyncHandler from 'express-async-handler';
import Order from '../models/orderModel.js';
import User from '../models/userModel.js';
import Product from '../models/productModel.js';
import config from '../config.js';
import { calcPrices } from '../../shared/pricing.js';
import { isAuth, isAdmin } from '../lib/auth.js';
import { sendMail, payOrderEmail } from '../lib/mailer.js';
import { verifyPaypalCapture } from '../lib/paypal.js';
import { validate, schemas } from '../middleware/validate.js';

const orderRouter = express.Router();

const canAccess = (order, user) =>
  user.isAdmin || String(order.user?._id || order.user) === user._id;

orderRouter.get(
  '/',
  isAuth,
  isAdmin,
  expressAsyncHandler(async (req, res) => {
    const orders = await Order.find().populate('user', 'name').sort({ createdAt: -1 });
    res.send(orders);
  })
);

// Prices, names and images come from the product catalogue, never from the
// request. The client only sends product ids and quantities.
orderRouter.post(
  '/',
  isAuth,
  validate(schemas.createOrder),
  expressAsyncHandler(async (req, res) => {
    const { orderItems, shippingAddress, paymentMethod } = req.body;
    const ids = [...new Set(orderItems.map((i) => i._id))];
    const products = await Product.find({ _id: { $in: ids } });
    const byId = new Map(products.map((p) => [p._id.toString(), p]));

    const quantities = new Map();
    for (const item of orderItems) {
      quantities.set(item._id, (quantities.get(item._id) || 0) + item.quantity);
    }
    const items = [];
    for (const [id, quantity] of quantities) {
      const product = byId.get(id);
      if (!product) return res.status(400).send({ message: `Product ${id} no longer exists` });
      if (product.countInStock < quantity) {
        return res.status(400).send({ message: `Only ${product.countInStock} left of ${product.name}` });
      }
      items.push({
        product: product._id,
        name: product.name,
        slug: product.slug,
        image: product.image,
        price: product.price,
        quantity,
      });
    }

    const order = await new Order({
      orderItems: items,
      shippingAddress,
      paymentMethod,
      ...calcPrices(items),
      user: req.user._id,
    }).save();
    return res.status(201).send({ message: 'New Order Created', order });
  })
);

orderRouter.get(
  '/summary',
  isAuth,
  isAdmin,
  expressAsyncHandler(async (req, res) => {
    const [orders, users, dailyOrders, productCategories] = await Promise.all([
      Order.aggregate([{ $group: { _id: null, numOrders: { $sum: 1 }, totalSales: { $sum: '$totalPrice' } } }]),
      User.aggregate([{ $group: { _id: null, numUsers: { $sum: 1 } } }]),
      Order.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            orders: { $sum: 1 },
            sales: { $sum: '$totalPrice' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    ]);
    res.send({ users, orders, dailyOrders, productCategories });
  })
);

orderRouter.get(
  '/mine',
  isAuth,
  expressAsyncHandler(async (req, res) => {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.send(orders);
  })
);

orderRouter.get(
  '/:id',
  isAuth,
  expressAsyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order || !canAccess(order, req.user)) {
      return res.status(404).send({ message: 'Order Not Found' });
    }
    return res.send(order);
  })
);

orderRouter.put(
  '/:id/deliver',
  isAuth,
  isAdmin,
  expressAsyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: 'Order Not Found' });
    if (!order.isPaid) return res.status(400).send({ message: 'Order must be paid before delivery' });
    order.isDelivered = true;
    order.deliveredAt = Date.now();
    await order.save();
    return res.send({ message: 'Order Delivered', order });
  })
);

orderRouter.put(
  '/:id/pay',
  isAuth,
  validate(schemas.payOrder),
  expressAsyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate('user', 'email name');
    if (!order || String(order.user?._id) !== req.user._id) {
      return res.status(404).send({ message: 'Order Not Found' });
    }
    if (order.isPaid) return res.status(400).send({ message: 'Order is already paid' });

    let paymentResult;
    if (config.paypal.enabled) {
      if (await Order.exists({ 'paymentResult.id': req.body.id || '', isPaid: true })) {
        return res.status(400).send({ message: 'This PayPal payment was already used' });
      }
      const verification = await verifyPaypalCapture(req.body.id, order.totalPrice);
      if (!verification.ok) return res.status(402).send({ message: verification.reason });
      paymentResult = verification.result;
    } else if (config.allowDemoPayments) {
      paymentResult = {
        id: `DEMO-${order._id}`,
        status: 'DEMO_SANDBOX',
        update_time: new Date().toISOString(),
        email_address: order.user.email,
        provider: 'demo',
      };
    } else {
      return res.status(503).send({ message: 'Payments are not configured on this server' });
    }

    order.isPaid = true;
    order.paidAt = Date.now();
    order.paymentResult = paymentResult;
    const updatedOrder = await order.save();
    sendMail(payOrderEmail(updatedOrder, order.user));
    return res.send({ message: 'Order Paid', order: updatedOrder });
  })
);

orderRouter.delete(
  '/:id',
  isAuth,
  isAdmin,
  expressAsyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: 'Order Not Found' });
    await order.deleteOne();
    return res.send({ message: 'Order Deleted' });
  })
);

export default orderRouter;
