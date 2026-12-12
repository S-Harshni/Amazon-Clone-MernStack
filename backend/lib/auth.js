import jwt from 'jsonwebtoken';
import config from '../config.js';
import User from '../models/userModel.js';

export const generateToken = (user) =>
  jwt.sign({ _id: user._id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

export const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  isAdmin: user.isAdmin,
  token: generateToken(user),
});

// Verifies the bearer token and loads the current user from the database, so
// deleted users and revoked admin rights take effect immediately.
export const isAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (!/^bearer$/i.test(scheme || '') || !token) {
    return res.status(401).send({ message: 'Authentication required' });
  }
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    return res.status(401).send({ message: 'Invalid or expired token' });
  }
  try {
    const user = await User.findById(payload._id).select('name email isAdmin');
    if (!user) return res.status(401).send({ message: 'Invalid or expired token' });
    req.user = { _id: user._id.toString(), name: user.name, email: user.email, isAdmin: user.isAdmin };
    return next();
  } catch (err) {
    return next(err);
  }
};

export const isAdmin = (req, res, next) => {
  if (req.user && req.user.isAdmin) return next();
  return res.status(403).send({ message: 'Admin access required' });
};
