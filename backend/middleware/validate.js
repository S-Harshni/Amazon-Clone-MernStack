import { z } from 'zod';

// Validates req[source] against a zod schema and replaces it with the parsed
// (typed, stripped) value. Unknown keys are dropped.
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    return res.status(400).send({
      message: field ? `${field}: ${issue.message}` : issue.message,
      errors: result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  if (source === 'body') req.body = result.data;
  else req.validated = result.data;
  return next();
};

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'must be a valid id');
const email = z.string().trim().toLowerCase().email('must be a valid email').max(254);
const password = z.string().min(6, 'must be at least 6 characters').max(128);
const name = z.string().trim().min(1, 'is required').max(80);

export const schemas = {
  signin: z.object({ email, password: z.string().min(1, 'is required').max(128) }),
  signup: z.object({ name, email, password }),
  profile: z.object({
    name: name.optional(),
    email: email.optional(),
    password: z.union([password, z.literal('')]).optional(),
  }),
  forgetPassword: z.object({ email }),
  resetPassword: z.object({ token: z.string().min(10).max(200), password }),
  adminUserUpdate: z.object({ name, email, isAdmin: z.boolean() }),
  product: z.object({
    name: z.string().trim().min(1).max(120),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'use lowercase letters, numbers and dashes'),
    price: z.coerce.number().min(0).max(100000),
    image: z.string().trim().min(1).max(500),
    images: z.array(z.string().trim().min(1).max(500)).max(10).default([]),
    category: z.string().trim().min(1).max(60),
    brand: z.string().trim().min(1).max(60),
    countInStock: z.coerce.number().int().min(0).max(100000),
    description: z.string().trim().min(1).max(2000),
  }),
  review: z.object({
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().min(1, 'is required').max(1000),
  }),
  createOrder: z.object({
    orderItems: z
      .array(
        z.object({
          _id: objectId,
          quantity: z.coerce.number().int().min(1).max(99),
        })
      )
      .min(1, 'cart is empty')
      .max(50),
    shippingAddress: z.object({
      fullName: z.string().trim().min(1).max(100),
      address: z.string().trim().min(1).max(200),
      city: z.string().trim().min(1).max(100),
      postalCode: z.string().trim().min(1).max(20),
      country: z.string().trim().min(1).max(60),
      location: z
        .object({
          lat: z.number().optional(),
          lng: z.number().optional(),
          address: z.string().max(300).optional(),
          name: z.string().max(200).optional(),
          vicinity: z.string().max(300).optional(),
          googleAddressId: z.string().max(200).optional(),
        })
        .partial()
        .optional(),
    }),
    paymentMethod: z.enum(['PayPal']),
  }),
  payOrder: z.object({
    // PayPal order id from the client-side capture. Ignored in demo mode.
    id: z.string().trim().max(64).optional(),
  }),
};
