import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import expressAsyncHandler from 'express-async-handler';
import User from '../models/userModel.js';
import config from '../config.js';
import { isAuth, isAdmin, publicUser } from '../lib/auth.js';
import { sendMail, resetPasswordEmail } from '../lib/mailer.js';
import { validate, schemas } from '../middleware/validate.js';

const RESET_TTL_MS = 60 * 60 * 1000;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export default function userRoutes({ authLimiter }) {
  const userRouter = express.Router();

  userRouter.get(
    '/',
    isAuth,
    isAdmin,
    expressAsyncHandler(async (req, res) => {
      const users = await User.find({}).sort({ createdAt: -1 });
      res.send(users);
    })
  );

  userRouter.put(
    '/profile',
    isAuth,
    validate(schemas.profile),
    expressAsyncHandler(async (req, res) => {
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).send({ message: 'User not found' });
      if (req.body.email && req.body.email !== user.email) {
        const taken = await User.exists({ email: req.body.email });
        if (taken) return res.status(400).send({ message: 'Email is already registered' });
        user.email = req.body.email;
      }
      if (req.body.name) user.name = req.body.name;
      if (req.body.password) user.password = bcrypt.hashSync(req.body.password, 10);
      const updatedUser = await user.save();
      return res.send(publicUser(updatedUser));
    })
  );

  userRouter.post(
    '/signin',
    authLimiter,
    validate(schemas.signin),
    expressAsyncHandler(async (req, res) => {
      const user = await User.findOne({ email: req.body.email });
      if (user && bcrypt.compareSync(req.body.password, user.password)) {
        return res.send(publicUser(user));
      }
      return res.status(401).send({ message: 'Invalid email or password' });
    })
  );

  userRouter.post(
    '/signup',
    authLimiter,
    validate(schemas.signup),
    expressAsyncHandler(async (req, res) => {
      if (await User.exists({ email: req.body.email })) {
        return res.status(400).send({ message: 'Email is already registered' });
      }
      const user = await new User({
        name: req.body.name,
        email: req.body.email,
        password: bcrypt.hashSync(req.body.password, 10),
      }).save();
      return res.status(201).send(publicUser(user));
    })
  );

  // Always answers the same way so the endpoint cannot be used to discover
  // which emails have accounts.
  userRouter.post(
    '/forget-password',
    authLimiter,
    validate(schemas.forgetPassword),
    expressAsyncHandler(async (req, res) => {
      const user = await User.findOne({ email: req.body.email });
      if (user) {
        const token = crypto.randomBytes(32).toString('hex');
        user.resetTokenHash = hashToken(token);
        user.resetTokenExpires = new Date(Date.now() + RESET_TTL_MS);
        await user.save();
        const base = config.baseUrl || `${req.protocol}://${req.get('host')}`;
        await sendMail(resetPasswordEmail(user, `${base}/reset-password/${token}`));
      }
      res.send({ message: 'If an account exists for that email, a reset link has been sent.' });
    })
  );

  userRouter.post(
    '/reset-password',
    authLimiter,
    validate(schemas.resetPassword),
    expressAsyncHandler(async (req, res) => {
      const user = await User.findOne({
        resetTokenHash: hashToken(req.body.token),
        resetTokenExpires: { $gt: new Date() },
      });
      if (!user) return res.status(400).send({ message: 'Reset link is invalid or has expired' });
      user.password = bcrypt.hashSync(req.body.password, 10);
      user.resetTokenHash = undefined;
      user.resetTokenExpires = undefined;
      await user.save();
      return res.send({ message: 'Password updated. You can sign in now.' });
    })
  );

  userRouter.get(
    '/:id',
    isAuth,
    isAdmin,
    expressAsyncHandler(async (req, res) => {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).send({ message: 'User Not Found' });
      return res.send(user);
    })
  );

  userRouter.put(
    '/:id',
    isAuth,
    isAdmin,
    validate(schemas.adminUserUpdate),
    expressAsyncHandler(async (req, res) => {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).send({ message: 'User Not Found' });
      if (req.body.email !== user.email && (await User.exists({ email: req.body.email }))) {
        return res.status(400).send({ message: 'Email is already registered' });
      }
      if (user._id.toString() === req.user._id && !req.body.isAdmin) {
        return res.status(400).send({ message: 'You cannot remove your own admin role' });
      }
      user.name = req.body.name;
      user.email = req.body.email;
      user.isAdmin = req.body.isAdmin;
      const updatedUser = await user.save();
      return res.send({ message: 'User Updated', user: updatedUser });
    })
  );

  userRouter.delete(
    '/:id',
    isAuth,
    isAdmin,
    expressAsyncHandler(async (req, res) => {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).send({ message: 'User Not Found' });
      if (user.isAdmin) return res.status(400).send({ message: 'Admin users cannot be deleted' });
      await user.deleteOne();
      return res.send({ message: 'User Deleted' });
    })
  );

  return userRouter;
}
