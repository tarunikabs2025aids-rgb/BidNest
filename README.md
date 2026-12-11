# BidNest — Reverse Auction Marketplace

> **Post once. Providers compete. You save.**

BidNest is a full-stack MERN reverse-auction service marketplace where customers post service requirements (home painting, wedding photography, web development, AC repair, construction, etc.), verified service providers compete by submitting lower quotations in real time, and customers compare offers side-by-side to award the best provider.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router v6, Tailwind CSS, Axios, React Hook Form + Zod, Zustand, Framer Motion, Lucide-react, Recharts, react-hot-toast, Socket.io-client, date-fns, `@fontsource/inter`, `@fontsource/plus-jakarta-sans`.
- **Backend:** Node.js, Express, Mongoose, Socket.io, JWT (Access Token + HttpOnly Refresh Cookie), bcryptjs, Zod, Helmet, CORS, Express Rate Limit, Express Mongo Sanitize, Morgan, Multer, node-cron.
- **Database:** MongoDB via `MONGODB_URI` with automatic zero-config fallback to **`mongodb-memory-server`** if local MongoDB is not running (plus automatic first-boot demo seeding in memory mode).
- **Testing:** Jest + Supertest.

---

## Quick Start

### 1. Install all dependencies
```bash
npm run install:all
```

### 2. Configure environment (optional)
Example files are provided at `server/.env.example` and `client/.env.example`. Default `.env` files are ready out-of-the-box. If `MONGODB_URI` is unreachable or omitted, BidNest automatically boots `mongodb-memory-server` and seeds demo data on startup.

### 3. Seed the database
```bash
npm run seed
```

### 4. Start both server & client
```bash
npm run dev
```
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000/api/v1

### 5. Run tests & production build
```bash
npm test
npm run build
```

---

## Demo Credentials

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin@bidnest.com` | `Admin@123` | Full moderation, verification queue, analytics, CSV export |
| **Customer** | `customer@bidnest.com` | `Customer@123` | Priya Nair (Coimbatore) — active & completed requirements |
| **Provider (Verified)** | `provider@bidnest.com` | `Provider@123` | Vikram Raj — Kovai Elite Painters & Decor |
| **Provider (Pending)** | `pending1@bidnest.com` | `Provider@123` | SwiftMove Packers (awaiting admin verification) |

---

## Core Features

- **Authentication & RBAC:** Register/Login/Logout, JWT access + httpOnly refresh rotation, simulated forgot/reset password token flow, Customer/Provider/Admin role guards, avatar & portfolio uploads.
- **Reverse Auctions:** Open & Sealed auction formats, budget ranges, attachments (up to 5 images/PDFs), edit/cancel before first bid, extend/clarify after bids, `node-cron` auto-closing, configurable anti-sniping (+5 mins if bid in final 3 mins, max 3 extensions), public Q&A thread.
- **Real-Time Bidding:** Verified-provider-only bidding, reverse-auction rule enforcing lower bids on revision with full `history[]`, live Socket.io lowest bid & countdown updates, anonymized bid ladder, side-by-side comparison badges (*Lowest price*, *Top rated*, *Fastest delivery*, *Best value*), shortlisting, and one-click Award.
- **After Award:** Order creation with unique order numbers, milestone tracking, simulated Escrow deposit & release with transaction ledger, printable invoice, 1–5 star reviews updating provider rating averages, and admin-reviewed disputes.
- **Communication & Discovery:** Real-time 1-to-1 chat with typing indicators & unread counts, persistent real-time Notification Center, Browse Auctions with multi-filter/sort/pagination, Watchlist, Provider Directory & Public Profiles.
- **Dashboards & Extras:** Role-specific dashboards with Recharts analytics, Dark/Light theme toggle, English/Tamil (`EN`/`தமிழ்`) i18n toggle, CSV exports, audit logs, and centralized error handling.

---

## API Reference (`/api/v1`)

| Module | Method & Path | Description |
| --- | --- | --- |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` | Authentication & JWT cookie refresh |
| **Auth** | `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me` | Simulated password reset & session profile |
| **Users** | `PUT /users/profile`, `POST /users/avatar` | Update user profile & avatar upload |
| **Providers** | `GET /providers`, `GET /providers/:id`, `GET /providers/me`, `PUT /providers/me`, `POST /providers/me/portfolio` | Directory, public profile, portfolio management |
| **Categories** | `GET /categories`, `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id` | Service categories & admin CRUD |
| **Requirements** | `GET /requirements`, `GET /requirements/my`, `GET /requirements/watchlist`, `POST /requirements`, `GET /requirements/:id`, `PUT /requirements/:id`, `DELETE /requirements/:id`, `POST /requirements/:id/watchlist` | Auction creation, discovery, edits, watchlist |
| **Bids** | `GET /bids/my`, `POST /bids/requirement/:requirementId`, `PATCH /bids/:bidId/shortlist`, `POST /bids/:bidId/award` | Place/lower bids, shortlist, award & create order |
| **Q&A** | `POST /questions/requirement/:requirementId`, `PATCH /questions/:questionId/answer` | Public clarification thread |
| **Orders & Escrow** | `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/milestones/:milestoneId`, `POST /orders/:id/escrow/pay`, `POST /orders/:id/escrow/release`, `GET /orders/transactions/my` | Milestones, simulated escrow & payouts |
| **Reviews & Disputes** | `POST /reviews/order/:orderId`, `GET /disputes`, `POST /disputes`, `PATCH /disputes/:id` | Ratings & admin dispute resolution |
| **Chat & Notifications** | `GET /chat/conversations`, `POST /chat/conversations`, `GET /chat/conversations/:id/messages`, `POST /chat/conversations/:id/messages`, `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` | Real-time messaging & notification bell |
| **Analytics & Admin** | `GET /analytics/public`, `GET /analytics/customer`, `GET /analytics/provider`, `GET /admin/analytics`, `GET /admin/users`, `PATCH /admin/users/:id/block`, `GET /admin/verifications`, `PATCH /admin/verifications/:id`, `GET /admin/auctions`, `PATCH /admin/auctions/:id/flag`, `GET /admin/audit-logs`, `GET /admin/settings`, `PUT /admin/settings`, `GET /admin/export` | Dashboards, moderation, settings, CSV exports |

A Postman/Thunder Client collection is included at [`bidnest-postman-collection.json`](./bidnest-postman-collection.json).

---

## UI Walkthrough

- **Landing Page (`/`):** Glassmorphic hero with live price-drop preview, platform counters, 12+ service categories, and featured countdown auctions.
- **Browse Auctions (`/browse`):** Filter by category, city, time left, budget, and auction type with real-time Socket.io bid updates.
- **Auction Detail (`/auctions/:id`):** Sticky live countdown, animated price drops, anonymized bid ladder, Q&A thread, and Customer Comparison & Award cards.
- **Dashboards (`/customer/dashboard`, `/provider/dashboard`, `/admin`):** Recharts savings/earnings/GMV analytics, verification queue, disputes, and CSV exports.
