import express from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';
import config from '../config.js';
import { isAdmin, isAuth } from '../lib/auth.js';

const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    cb(null, ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.mimetype)),
});

const uploadRouter = express.Router();

uploadRouter.post('/', isAuth, isAdmin, upload.single('file'), async (req, res, next) => {
  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(503).send({ message: 'Image upload is not configured (set the CLOUDINARY_* variables)' });
  }
  if (!req.file) return res.status(400).send({ message: 'Choose a JPEG, PNG, WebP or AVIF image up to 5 MB' });
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  try {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder: 'loomline' }, (error, out) =>
        out ? resolve(out) : reject(error)
      );
      streamifier.createReadStream(req.file.buffer).pipe(stream);
    });
    return res.send({ secure_url: result.secure_url });
  } catch (err) {
    return next(err);
  }
});

export default uploadRouter;
