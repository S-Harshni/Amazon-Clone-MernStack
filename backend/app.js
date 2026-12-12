import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import config from './config.js';
import seedRouter from './routes/seedRoutes.js';
import productRouter from './routes/productRoutes.js';
import userRoutes from './routes/userRoutes.js';
import orderRouter from './routes/orderRoutes.js';
import uploadRouter from './routes/uploadRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');

export function createApp(options = {}) {
  const limits = { ...config.rateLimit, ...options.rateLimit };
  const app = express();

  app.disable('x-powered-by');
  // Plain querystring parsing: query values are strings, never nested objects
  // (blocks ?email[$ne]= style operator injection).
  app.set('query parser', 'simple');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'script-src': ["'self'", 'https://www.paypal.com', 'https://*.paypal.com', 'https://maps.googleapis.com'],
          'img-src': ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com', 'https://*.paypal.com', 'https://*.paypalobjects.com', 'https://maps.gstatic.com', 'https://*.googleapis.com'],
          'connect-src': ["'self'", 'https://*.paypal.com', 'https://maps.googleapis.com'],
          'frame-src': ["'self'", 'https://*.paypal.com'],
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  const apiLimiter = rateLimit({ windowMs: limits.windowMs, limit: limits.api, standardHeaders: 'draft-7', legacyHeaders: false });
  const authLimiter = rateLimit({
    windowMs: limits.windowMs,
    limit: limits.auth,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in a few minutes.' },
  });
  app.use('/api', apiLimiter);

  app.get('/api/health', (req, res) => res.send({ ok: true }));
  app.get('/api/keys/paypal', (req, res) => {
    res.send({
      clientId: config.paypal.enabled ? config.paypal.clientId : '',
      mode: config.paypal.enabled ? 'paypal' : config.allowDemoPayments ? 'demo' : 'disabled',
    });
  });
  app.get('/api/keys/google', (req, res) => res.send({ key: config.googleApiKey }));

  app.use('/api/upload', uploadRouter);
  app.use('/api/seed', seedRouter);
  app.use('/api/products', productRouter);
  app.use('/api/users', userRoutes({ authLimiter }));
  app.use('/api/orders', orderRouter);
  app.use('/api', (req, res) => res.status(404).send({ message: 'Not found' }));

  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist, { index: false, maxAge: '1h' }));
    // SPA fallback for client routes; missing assets (paths with an extension) get a real 404.
    app.get('*', (req, res) => {
      if (path.extname(req.path)) return res.status(404).send('Not found');
      return res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.name === 'CastError') return res.status(404).send({ message: 'Not found' });
    if (err.type === 'entity.parse.failed') return res.status(400).send({ message: 'Malformed JSON body' });
    if (err.type === 'entity.too.large') return res.status(413).send({ message: 'Request body too large' });
    if (err.code === 11000) return res.status(400).send({ message: 'That value is already in use' });
    if (err.name === 'MulterError') return res.status(400).send({ message: err.message });
    if (!config.isTest) console.error(err);
    return res.status(500).send({ message: config.isProduction ? 'Something went wrong' : err.message });
  });

  return app;
}
