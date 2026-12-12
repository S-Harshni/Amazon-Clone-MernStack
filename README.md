# Loomline — a full-stack MERN storefront

[![CI](https://github.com/S-Harshni/Amazon-Clone-MernStack/actions/workflows/ci.yml/badge.svg)](https://github.com/S-Harshni/Amazon-Clone-MernStack/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/demo-GitHub%20Pages-e0a84e)](https://s-harshni.github.io/Amazon-Clone-MernStack/)
![React 18 + Vite](https://img.shields.io/badge/React%2018-Vite-61dafb)
![Express + MongoDB](https://img.shields.io/badge/Express-MongoDB-47a248)

Loomline is an e-commerce app built on the MERN stack (MongoDB, Express, React, Node.js). Shoppers browse and filter a catalogue, keep a bag, check out in four steps and pay with PayPal. Admins manage products, orders and users from a dashboard. The server prices every order from its own catalogue, verifies PayPal captures, and is covered by API and browser tests.

**Live demo:** https://s-harshni.github.io/Amazon-Clone-MernStack/ (static build, see [how the demo works](#how-the-live-demo-works)).
Demo logins: `user@example.com` / `123456`, admin `admin@example.com` / `123456`.

![Loomline home page](docs/screenshots/home-desktop.png)

| Product | Bag | Admin dashboard |
|---|---|---|
| ![Product page](docs/screenshots/product.png) | ![Bag](docs/screenshots/cart.png) | ![Dashboard](docs/screenshots/admin-dashboard.png) |

| Search and filters | Admin orders | Mobile (375 px) |
|---|---|---|
| ![Search](docs/screenshots/search.png) | ![Orders](docs/screenshots/admin-orders.png) | ![Mobile](docs/screenshots/home-mobile.png) |

## Features

**Shopping**
- Catalogue with ratings computed from real review records, stock status and product pages with an image gallery
- Search with department, price and rating filters, sorting and pagination (regex input is escaped server-side)
- Persistent bag with live stock checks; four-step checkout (sign in, shipping with an optional Google Maps pin, payment, review)
- PayPal payments verified on the server; order history and order detail pages; one review per customer

**Accounts**
- JWT authentication with bcrypt hashing; the user is reloaded on every request, so deleted users and revoked admin rights take effect at once
- Profile editing; forgot/reset password with a single-use, hashed, one-hour token that does not reveal whether an email is registered

**Admin**
- Dashboard with customer, order and order-value totals, a daily sales chart and a category breakdown (MongoDB aggregation, SVG charts)
- Product management with validation and optional Cloudinary image upload; order management (mark delivered, delete); user roles

**Design**
- Original "Loomline" identity: dark-first warm charcoal with a brass accent, Fraunces display type with Inter, light theme toggle
- Responsive at 375, 768 and 1280 px; labelled form fields, visible focus states, skip link, accessible menus and drawer, `prefers-reduced-motion` respected
- Loading skeletons, empty states and error messages on every data view

## Security notes

| Area | What the API does |
|---|---|
| Pricing | `POST /api/orders` accepts only product ids and quantities. Names, images and prices come from the database and totals are computed with [`shared/pricing.js`](shared/pricing.js) (free shipping over $100, otherwise $10; 15% tax). |
| Payments | With `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` set, `PUT /api/orders/:id/pay` looks the PayPal order up with the server's own credentials and checks status `COMPLETED`, currency and amount, and refuses reused PayPal ids. Without credentials it records a `DEMO_SANDBOX` payment, which is allowed by default only outside production (`ALLOW_DEMO_PAYMENTS`). |
| Access control | Orders are readable and payable only by their owner (admins can read all). Marking delivery, listing orders/users, product edits, uploads and seeding are admin-only. |
| Seeding | The old unauthenticated `GET /api/seed` is gone. `POST /api/seed` is admin-only and disabled in production unless `ALLOW_SEED_ROUTE=true`; use `npm run seed` for a new database. |
| Hardening | helmet (CSP, nosniff and others), rate limiting (stricter on sign-in, sign-up and password reset), zod validation on every body, a plain query-string parser against operator injection, a 100 kB body limit and no stack traces in production. `JWT_SECRET` (32+ chars) and `MONGODB_URI` are required in production. |
| Email | Pluggable mailer: `console` (default, logs only), `mailgun` (HTTP API, no SDK) or `none`. Sender comes from `MAIL_FROM`; email failures never break a request. |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React 18 SPA<br/>Vite, React Router, Context store]
    Demo[demoApi.js<br/>axios adapter + localStorage<br/>Pages build only]
  end
  subgraph Server[Express API]
    MW[helmet, rate limit, zod validation, JWT auth]
    R[routes: products, users, orders, upload, seed]
    P[shared/pricing.js]
  end
  DB[(MongoDB<br/>Atlas or in-memory in dev)]
  PP[PayPal Orders API]
  CL[Cloudinary]
  MG[Mailgun]
  UI -- /api --> MW --> R
  R --> DB
  R --> P
  UI -. VITE_DEMO=true .-> Demo
  Demo --> P
  R -- verify capture --> PP
  R -- optional --> CL
  R -- optional --> MG
```

```
backend/   Express API (app.js, routes/, models/, lib/ auth, mailer, paypal), seed.js, tests/
frontend/  React + Vite app (src/screens, src/components, src/demoApi.js), e2e/ Playwright tests
shared/    pricing.js and the sample catalogue, imported by both sides
```

## Run locally

Requirements: Node.js 20+ (CI uses 22). MongoDB is optional in development: without `MONGODB_URI` the API starts an in-memory MongoDB (`mongodb-memory-server`, which downloads a MongoDB binary on first run) and seeds it with sample data. Data resets on restart.

```bash
git clone https://github.com/S-Harshni/Amazon-Clone-MernStack.git
cd Amazon-Clone-MernStack
npm run install:all

# terminal 1: API on http://localhost:8102
cd backend && npm run dev

# terminal 2: React app on http://localhost:5102 (proxies /api to 8102)
cd frontend && npm run dev
```

To use a real database, copy `backend/.env.example` to `backend/.env`, set `MONGODB_URI`, then run `npm run seed` in `backend/` once.

Production build served by Express from one process:

```bash
npm run build          # installs backend deps and builds frontend/dist
NODE_ENV=production JWT_SECRET=... MONGODB_URI=... npm start
```

## Environment variables

All variables are documented in [`backend/.env.example`](backend/.env.example).

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | production | MongoDB connection string. Empty in development uses the in-memory database. |
| `JWT_SECRET` | production | At least 32 random characters. A development fallback is used (with a warning) outside production. |
| `BASE_URL` | recommended | Public URL used in password-reset links. |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_API_BASE` | optional | Enables real PayPal with server-side verification (sandbox base URL by default). |
| `ALLOW_DEMO_PAYMENTS` | optional | Labelled demo payments when PayPal is not configured. Default: on in development, off in production. |
| `ALLOW_SEED_ROUTE` | optional | Admin-only `POST /api/seed`. Default: on in development, off in production. |
| `MAIL_PROVIDER`, `MAIL_FROM`, `MAILGUN_API_KEY`, `MAILGUN_DOMAIN` | optional | Email delivery. Defaults to logging to the console. |
| `GOOGLE_API_KEY` | optional | Map pin on the shipping step. Without it the map step explains it is unavailable. |
| `CLOUDINARY_*` | optional | Admin image uploads. Without it the upload endpoint returns 503 and image URLs can still be typed. |
| `RATE_LIMIT_API`, `RATE_LIMIT_AUTH` | optional | Requests per 15 minutes per IP (defaults 600 and 20). |

## Tests

| Command | What runs | Result on this branch |
|---|---|---|
| `cd backend && npm test` | 32 supertest API tests on an in-memory MongoDB: auth, validation, rate limiting, server-side pricing, stock checks, order ownership, admin guards, seed route, demo payments and PayPal verification (PayPal HTTP calls stubbed) | 32 passed |
| `cd frontend && npm test` | 15 Vitest tests: store reducer, demo API parity (pricing, guards, payments), components, redirect safety | 15 passed |
| `cd frontend && npx playwright test` | 4 browser journeys on the Pages demo build: checkout and demo payment, search filters, admin delivery, admin guard; fails on any console error | 4 passed |
| `cd frontend && E2E_FULLSTACK=1 npx playwright test shop` | The same journeys against the real Express API and in-memory MongoDB | 4 passed |
| `cd frontend && SCREENSHOTS=1 npx playwright test screenshots` | Regenerates the README screenshots at 375, 768 and 1280 px | — |

CI (`.github/workflows/ci.yml`) runs lint, both unit suites, the production build and both Playwright modes on every pull request.

## How the live demo works

GitHub Pages only hosts static files, so the Pages build (`VITE_DEMO=true`, base path `/Amazon-Clone-MernStack/`) installs an axios adapter ([`frontend/src/demoApi.js`](frontend/src/demoApi.js)) that answers the same `/api` routes in the browser with data in `localStorage`. It follows the server's rules: totals come from the shared pricing module and catalogue prices, orders are private to their owner, admin routes need the admin account, and payments are recorded as `DEMO_SANDBOX`. A banner on every page says it is a demo. Demo passwords are stored in plain text in your own browser's storage, which is acceptable only because nothing leaves the browser.

## Deployment

- **GitHub Pages** (`.github/workflows/deploy.yml`): builds the demo on every push to `master`.
- **Render** (`render.yaml`): a free web service that builds the frontend and serves it from Express. You need to add `MONGODB_URI` (for example a free MongoDB Atlas cluster) in the Render dashboard. This blueprint has not been deployed from this repository yet.

## Limitations

- The real PayPal flow is covered by tests with stubbed PayPal responses; it has not been exercised against a live PayPal sandbox account here.
- Mailgun, Cloudinary and Google Maps integrations need keys and were not run against the real services.
- The in-memory database is for development only; data is lost on restart.
- Sample products and their photos come from the course materials; sample reviews and two weeks of sample orders are generated so the dashboard has data, and are labelled as sample data.

## Credits

Built by S Harshni. The project started from Basir Jafarzadeh's MERN e-commerce course ("Amazona", [basir/mern-amazona](https://github.com/basir/mern-amazona)); the backend structure, the original screens and the product photos come from that course. The Loomline design, the security hardening, server-side pricing, payment verification, Vite migration, demo mode and tests were added afterwards. Loomline is a portfolio project and is not affiliated with any retailer or with the brands named in the sample catalogue.
