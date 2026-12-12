import dotenv from 'dotenv';

dotenv.config();

const env = process.env.NODE_ENV || 'development';
const isProduction = env === 'production';
const isTest = env === 'test';

const DEV_JWT_SECRET = 'dev-only-insecure-jwt-secret-change-me';

function resolveJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (isProduction) {
    throw new Error(
      'JWT_SECRET must be set to a random string of at least 32 characters in production.'
    );
  }
  if (secret) return secret;
  if (!isTest) {
    console.warn('[config] JWT_SECRET not set: using an insecure development secret.');
  }
  return DEV_JWT_SECRET;
}

const bool = (value, fallback) =>
  value === undefined || value === '' ? fallback : ['1', 'true', 'yes'].includes(String(value).toLowerCase());

const paypalClientId = process.env.PAYPAL_CLIENT_ID || '';
const paypalClientSecret = process.env.PAYPAL_CLIENT_SECRET || '';

const config = {
  env,
  isProduction,
  isTest,
  port: Number(process.env.PORT) || 8102,
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  baseUrl:
    process.env.BASE_URL || (isProduction ? '' : 'http://localhost:5102'),
  paypal: {
    clientId: paypalClientId,
    clientSecret: paypalClientSecret,
    apiBase: process.env.PAYPAL_API_BASE || 'https://api-m.sandbox.paypal.com',
    enabled: Boolean(paypalClientId && paypalClientSecret),
  },
  // Demo payments mark an order paid without a payment provider. They are
  // allowed by default outside production and must be opted into explicitly
  // in production (e.g. for a public portfolio demo).
  allowDemoPayments: bool(process.env.ALLOW_DEMO_PAYMENTS, !isProduction),
  // POST /api/seed (admin only) resets the catalogue. Disabled in production
  // unless explicitly enabled.
  allowSeedRoute: bool(process.env.ALLOW_SEED_ROUTE, !isProduction),
  googleApiKey: process.env.GOOGLE_API_KEY || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  mail: {
    provider: process.env.MAIL_PROVIDER || '',
    from: process.env.MAIL_FROM || '',
    mailgunApiKey: process.env.MAILGUN_API_KEY || '',
    mailgunDomain: process.env.MAILGUN_DOMAIN || process.env.MAILGUN_DOMIAN || '',
    mailgunApiBase: process.env.MAILGUN_API_BASE || 'https://api.mailgun.net',
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000,
    api: Number(process.env.RATE_LIMIT_API) || 600,
    auth: Number(process.env.RATE_LIMIT_AUTH) || 20,
  },
  trustProxy: process.env.TRUST_PROXY || (isProduction ? '1' : ''),
};

export default config;
