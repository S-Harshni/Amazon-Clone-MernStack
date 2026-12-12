import express from 'express';
import expressAsyncHandler from 'express-async-handler';
import config from '../config.js';
import { isAuth, isAdmin } from '../lib/auth.js';
import { seedDatabase } from '../seed.js';

const seedRouter = express.Router();

// Resets the catalogue, users and sample orders. Admin only, and disabled in
// production unless ALLOW_SEED_ROUTE=true. For a fresh database use
// `npm run seed` instead (there is no admin to sign in with yet).
seedRouter.post(
  '/',
  isAuth,
  isAdmin,
  expressAsyncHandler(async (req, res) => {
    if (!config.allowSeedRoute) {
      return res.status(403).send({ message: 'Seeding is disabled on this server' });
    }
    const result = await seedDatabase();
    return res.send({ message: 'Database reseeded', ...result });
  })
);

export default seedRouter;
