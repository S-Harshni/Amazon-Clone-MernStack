import express from 'express';
import expressAsyncHandler from 'express-async-handler';
import Product from '../models/productModel.js';
import { isAuth, isAdmin } from '../lib/auth.js';
import { validate, schemas } from '../middleware/validate.js';

const productRouter = express.Router();

export const SEARCH_PAGE_SIZE = 8;
export const ADMIN_PAGE_SIZE = 10;

const str = (v) => (typeof v === 'string' ? v : '');
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pageParams = (query, fallbackSize) => {
  const page = Math.max(1, Math.min(1000, parseInt(str(query.page), 10) || 1));
  const pageSize = Math.max(1, Math.min(48, parseInt(str(query.pageSize), 10) || fallbackSize));
  return { page, pageSize };
};

productRouter.get(
  '/',
  expressAsyncHandler(async (req, res) => {
    const products = await Product.find().sort({ createdAt: 1 });
    res.send(products);
  })
);

productRouter.post(
  '/',
  isAuth,
  isAdmin,
  expressAsyncHandler(async (req, res) => {
    const stamp = Date.now();
    const product = await new Product({
      name: `New product ${stamp}`,
      slug: `new-product-${stamp}`,
      image: '/images/p1.jpg',
      price: 0,
      category: 'Uncategorised',
      brand: 'Loomline',
      countInStock: 0,
      rating: 0,
      numReviews: 0,
      description: 'Describe this product.',
    }).save();
    res.status(201).send({ message: 'Product Created', product });
  })
);

productRouter.get(
  '/admin',
  isAuth,
  isAdmin,
  expressAsyncHandler(async (req, res) => {
    const { page, pageSize } = pageParams(req.query, ADMIN_PAGE_SIZE);
    const [products, countProducts] = await Promise.all([
      Product.find()
        .sort({ createdAt: 1 })
        .skip(pageSize * (page - 1))
        .limit(pageSize),
      Product.countDocuments(),
    ]);
    res.send({ products, countProducts, page, pages: Math.ceil(countProducts / pageSize) });
  })
);

productRouter.get(
  '/search',
  expressAsyncHandler(async (req, res) => {
    const { page, pageSize } = pageParams(req.query, SEARCH_PAGE_SIZE);
    const category = str(req.query.category);
    const price = str(req.query.price);
    const rating = str(req.query.rating);
    const order = str(req.query.order);
    const searchQuery = str(req.query.query).slice(0, 100);

    const filter = {};
    if (searchQuery && searchQuery !== 'all') {
      filter.name = { $regex: escapeRegex(searchQuery), $options: 'i' };
    }
    if (category && category !== 'all') filter.category = category;
    if (rating && rating !== 'all' && !Number.isNaN(Number(rating))) {
      filter.rating = { $gte: Number(rating) };
    }
    if (price && price !== 'all') {
      const [min, max] = price.split('-').map(Number);
      if (!Number.isNaN(min) && !Number.isNaN(max)) filter.price = { $gte: min, $lte: max };
    }
    const sortOrder =
      {
        lowest: { price: 1 },
        highest: { price: -1 },
        toprated: { rating: -1 },
        newest: { createdAt: -1 },
      }[order] || { _id: -1 };

    const [products, countProducts] = await Promise.all([
      Product.find(filter)
        .sort(sortOrder)
        .skip(pageSize * (page - 1))
        .limit(pageSize),
      Product.countDocuments(filter),
    ]);
    res.send({ products, countProducts, page, pages: Math.ceil(countProducts / pageSize) });
  })
);

productRouter.get(
  '/categories',
  expressAsyncHandler(async (req, res) => {
    const categories = await Product.find().distinct('category');
    res.send(categories);
  })
);

productRouter.get(
  '/slug/:slug',
  expressAsyncHandler(async (req, res) => {
    const product = await Product.findOne({ slug: String(req.params.slug) });
    if (!product) return res.status(404).send({ message: 'Product Not Found' });
    return res.send(product);
  })
);

productRouter.get(
  '/:id',
  expressAsyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).send({ message: 'Product Not Found' });
    return res.send(product);
  })
);

productRouter.put(
  '/:id',
  isAuth,
  isAdmin,
  validate(schemas.product),
  expressAsyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).send({ message: 'Product Not Found' });
    const clash = await Product.exists({
      _id: { $ne: product._id },
      $or: [{ slug: req.body.slug }, { name: req.body.name }],
    });
    if (clash) return res.status(400).send({ message: 'Another product already uses that name or slug' });
    Object.assign(product, req.body);
    await product.save();
    return res.send({ message: 'Product Updated', product });
  })
);

productRouter.delete(
  '/:id',
  isAuth,
  isAdmin,
  expressAsyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).send({ message: 'Product Not Found' });
    await product.deleteOne();
    return res.send({ message: 'Product Deleted' });
  })
);

productRouter.post(
  '/:id/reviews',
  isAuth,
  validate(schemas.review),
  expressAsyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).send({ message: 'Product Not Found' });
    if (product.reviews.find((x) => String(x.user) === req.user._id || (!x.user && x.name === req.user.name))) {
      return res.status(400).send({ message: 'You already submitted a review' });
    }
    product.reviews.push({
      user: req.user._id,
      name: req.user.name,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    product.numReviews = product.reviews.length;
    product.rating = product.reviews.reduce((a, c) => c.rating + a, 0) / product.reviews.length;
    const updated = await product.save();
    return res.status(201).send({
      message: 'Review Created',
      review: updated.reviews[updated.reviews.length - 1],
      numReviews: updated.numReviews,
      rating: updated.rating,
    });
  })
);

export default productRouter;
