# iNotebook

A full-stack notes app: sign up with an email OTP, log in, and keep your notes in one private place.

**Live:** https://inotebook.ravidevstudio.com

![Notes page](docs/notes.png)

<details>
<summary>Login page</summary>

![Login page](docs/login.png)

</details>

## Features

- Sign up with a 6-digit OTP sent by email
- Log in with JWT authentication
- Create, read, update and delete notes. Each user can reach only their own notes
- Clear messages when a session expires or the network fails

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, React Router 8, Vite 8, CSS |
| Backend | Node.js, Express 5, Mongoose 9, express-validator, Nodemailer |
| Database | MongoDB Atlas |
| Hosting | AWS EC2, NGINX, PM2, HTTPS with Let's Encrypt |

## Architecture

```mermaid
flowchart LR
  Browser -->|HTTPS| NGINX
  NGINX -->|static files| React[React build]
  NGINX -->|/api| Express[Express on PM2]
  Express --> MongoDB[(MongoDB Atlas)]
  Express -->|OTP emails| SMTP
```

## Performance

The first version of the app compared with the current one:

| API load test | Before | After |
|---|---|---|
| Fetch notes, 50 concurrent requests (median) | 1,725 ms | **116 ms** |
| Throughput | 25 req/s | **333 req/s** |
| Fetch notes while others log in (median) | 183 ms | **9 ms** |

Run locally with autocannon: 100,000 notes, 1,000 users, server limited to 1 CPU core and 900 MB of memory, median of 3 rounds. The gains come from a compound index on `{ user_id, _id }` and from hashing passwords without blocking the event loop.

| Live login page (Lighthouse, mobile) | Before | After |
|---|---|---|
| Performance score | 87 | **98** |
| Largest Contentful Paint | 3.1 s | **1.9 s** |
| JavaScript download | 256 KB | **80 KB** |

These gains come from gzip compression and long-term asset caching in NGINX.

## Security

- **OTP:** 5 wrong attempts per code, 3 emails per inbox and 10 requests per IP address in 15 minutes. Codes expire after 15 minutes
- **Login:** failed attempts are limited per IP address and per account. The answer never tells whether an email is registered
- **Rate limits for login and signup are counted in MongoDB**, so they hold when several servers run behind a load balancer
- **Tokens** expire after 24 hours
- **Passwords** are hashed with bcrypt
- **Requests** are validated, and security headers are set by Helmet and NGINX

## API

All paths start with `/api`. The notes endpoints need the JWT in a `token` header.

| Method | Path | Purpose |
|---|---|---|
| POST | `/user/send-otp-user` | Send a signup OTP |
| POST | `/user/create-new-user` | Create an account with the OTP |
| POST | `/user/login-user` | Log in and get a token |
| GET | `/notes/fetch-user-notes` | List your notes |
| POST | `/notes/create-new-note` | Create a note |
| PUT | `/notes/update-specific-note` | Update a note |
| DELETE | `/notes/delete-specific-note` | Delete a note |
| GET | `/health` | 200 when the database is connected, otherwise 503 |

## Run it locally

You need Node.js 22.22 or newer, a MongoDB database and an SMTP account for the OTP emails.

```bash
git clone https://github.com/yadavravi1610/iNotebook.git
cd iNotebook
```

**Backend:** create `Backend/.env`:

```env
PORT=8500
MONGO_DB_URL=your-mongodb-connection-string
SECRET_KEY=a-long-random-string
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email
SMTP_PASS=your-app-password
CORS_ORIGINS=http://localhost:5173
```

```bash
cd Backend
npm install
npm run dev
```

**Frontend:** create `Frontend/.env`:

```env
VITE_API_URL=http://localhost:8500/api
```

In a second terminal:

```bash
cd Frontend
npm install
npm run dev
```

Open http://localhost:5173.

Behind a load balancer as well as NGINX, also set `TRUST_PROXY` in `Backend/.env`, for example `TRUST_PROXY="loopback, uniquelocal"`, so that rate limits see the real client address.

## Project structure

```text
Backend/
  controller/   request handlers
  db/           database connection
  middleware/   token check, rate limits, error handler
  models/       Mongoose models
  routes/       endpoints and validation
  scripts/      maintenance scripts
  services/     OTP email, rate limit store, helpers
Frontend/
  src/Components/   shared components
  src/Pages/        login, signup and notes pages
```
