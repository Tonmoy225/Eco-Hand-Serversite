# 🌱 EcoHand — Backend API

Express + MongoDB REST API for **EcoHand**, a second-hand electronics marketplace.
The frontend lives in the [`Eco-hand-website`](https://github.com/Tonmoy225/Eco-hand-website)
repository.

**Live API:** https://eco-hand-serversite.vercel.app/

---

## ✨ Features

- 🔐 JWT authentication with httpOnly cookies **and** Bearer tokens, bcrypt password hashing
- 👤 Profiles with avatars, social links, cart, saved posts and eco-score
- 📦 Listings with categories, conditions, images (Cloudinary), likes, comments and views
- 💬 Buyer ↔ seller chat with read receipts, unread counts and notifications
- 🔔 Notifications for likes, comments, shares and messages
- 🛡️ Admin API — statistics, user roles, listing moderation, reports and feedback
- 📤 Multi-image upload via Cloudinary
- 🩺 `/` health-check endpoint for uptime monitoring

---

## 🛠 Tech stack

Node.js · Express 4 · MongoDB Atlas / Mongoose 8 · JWT · bcryptjs · Cloudinary · Multer · CORS · cookie-parser

---

## 🚀 Run locally

```bash
npm install
cp .env.example .env
# edit .env with your MongoDB URI, JWT secret and Cloudinary keys
npm run dev      # nodemon (development)
npm start        # node (production-style)
```

The server listens on `PORT` (default `5000`). Confirm it works:

```bash
curl http://localhost:5000/
# {"message":"🌱 EcoHand API is running"}
```

### Environment variables

| Variable | Required | Notes |
|---|---|---|
| `PORT` | no | Defaults to `5000` |
| `NODE_ENV` | yes in prod | `production` enables secure cookies |
| `MONGO_URI` | yes | `mongodb+srv://user:pass@cluster....mongodb.net/ecohand` |
| `MONGO_DB_NAME` | no | Defaults to `ecohand` — the app forces this DB name even if the URI omits it |
| `JWT_SECRET` | yes | Long random string; login tokens cannot be signed without it |
| `CLIENT_URL` | yes in prod | Frontend origin for direct cross-origin calls; `*.vercel.app` origins are allowed automatically |
| `CLOUDINARY_CLOUD_NAME` | yes | For image uploads |
| `CLOUDINARY_API_KEY` | yes | For image uploads |
| `CLOUDINARY_API_SECRET` | yes | For image uploads |

> MongoDB Atlas **Network Access** must allow `0.0.0.0/0` for cloud deployments.
> Never override DNS servers in `server.js` — that breaks `mongodb+srv` lookups.

---

## 🧰 Useful scripts

| Command | Purpose |
|---|---|
| `npm run seed` | (Re)create demo users, 14 listings, likes, comments and notifications |
| `npm run seed -- --clear` | Remove only demo records |
| `npm run migrate` | Copy EcoHand collections from MongoDB's default `test` DB into `ecohand` (idempotent) |
| `npm run set-admin -- you@example.com` | Promote an existing account to admin |

Demo logins after seeding: `demo@ecohand.app` / `demo1234` and `admin@ecohand.app` / `admin1234`.

---

## 🗺 API routes

All `/api/...` routes are prefixed with the base URL.

| Base | Endpoints |
|---|---|
| `/api/auth` | `POST /register`, `POST /login`, `POST /logout`, `GET /me` |
| `/api/users` | `GET /:id`, `PUT /profile`, `GET /me/posts`, `GET /me/saved`, `GET /me/cart`, `POST /cart/:postId` |
| `/api/posts` | `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/status`, `POST /:id/like`, `POST /:id/save`, `POST /:id/share`, `GET /:id/comments`, `POST /:id/comments` |
| `/api/chat` | `POST /`, `GET /`, `GET /unread`, `GET /:id/messages`, `POST /:id/messages` |
| `/api/notifications` | `GET /`, `PATCH /:id/read`, `PATCH /read-all` |
| `/api/upload` | `POST /`, `POST /multiple` |
| `/api` | `POST /reports`, `POST /feedback`, `DELETE /comments/:id` |
| `/api/admin` | `GET /stats`, `GET /users`, `PATCH /users/:id/role`, `GET /posts`, `DELETE /posts/:id`, `GET /reports`, `PATCH /reports/:id`, `GET /feedback` — **admin only** |

`GET /` is public and returns a health message. Private routes require either a
`Authorization: Bearer <token>` header or the httpOnly `token` cookie.

---

## 🌍 Deploy

Works on Vercel, Render or any Node host.

- **Build command:** `npm install` — **Start command:** `npm start`
- Set every environment variable from the table above in the hosting dashboard.
- `NODE_ENV=production` — cookies become `Secure; SameSite=None`, so both proxied and direct
  cross-origin frontend requests work.
- Configure `CLIENT_URL` to the deployed frontend URL.
- After deploying, open `https://<your-api>/` — you must see the health JSON. If login fails on
  the live site, check the API logs first.

The app always connects to the `ecohand` database (via `dbName` in `config/db.js`), so a URI
without `/ecohand` will not silently use MongoDB's `test` database.

---

## 📁 Structure

```
config/        # MongoDB connection + Cloudinary config
controllers/   # route handlers (auth, users, posts, chat, admin, misc, notifications)
middleware/    # protect, optionalAuth, admin, error handling
models/        # User, Post, Comment, Notification, Report, Feedback, Conversation, Message
routes/        # Express routers
scripts/       # seedDemo, migrateToEcohand, setAdmin
utils/         # JWT token + cookie options + demo data
server.js      # app entry point
```

---

## 🔒 Security notes

- Passwords are hashed with bcrypt and never serialized to JSON.
- Admin endpoints are guarded by `protect` + `admin` middleware.
- Chat endpoints verify the requester is a participant of the conversation.
- Keep `.env` out of git (it is listed in `.gitignore`) and rotate any leaked secrets.
