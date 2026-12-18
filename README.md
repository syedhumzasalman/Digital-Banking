# Digital Banking Complaints & Fraud Reporting System

A MERN web app where bank customers submit complaints and fraud reports, bank officers process them,
and the SBP admin monitors and analyses complaint data across all banks.

| Folder | What it is |
|---|---|
| `Digital_Bankind_Backend` | Node.js + Express + MongoDB (Mongoose) REST API with JWT auth |
| `Digital_Bankind_Frontend/Digital Banking Complaints Repoting System` | React (Vite) + Tailwind CSS + Redux Toolkit + Axios + React Router |

## Features

**Customer:** sign up (email OTP verification), log in, submit a complaint or fraud report with category,
priority, description and up to 5 supporting files (JPG / PNG / WEBP / PDF, 5 MB each), track status, see
the officer's remarks in a timeline, dashboard with status breakdown.

**Bank Officer:** sees complaints assigned to them (new complaints are auto-assigned to the officer of the
customer's bank with the fewest open cases), updates status (Pending → In Progress → Resolved, a resolution
note is required to resolve), adds remarks, dashboard with pending vs resolved.

**SBP Admin (read only):** all complaints from all banks with filters (bank, type, category, status, priority,
date range, search), analytics dashboard: totals, fraud vs general per month, category-wise chart, bank-wise
chart and table, fraud by channel, average resolution time. There are no update or delete routes for this role.

**AI complaint categorization (bonus):** on the New Complaint page, "Suggest category & priority" reads the
free-text description and suggests type, category and priority. With a `GEMINI_API_KEY` it uses Google Gemini;
without one it falls back to a keyword-based suggestion so the demo always works.

**Security:** bcrypt password hashing, JWT with expiry, role-based authorization on every API route and on the
frontend routes, public signup can only create customers, backend validation of every field, proper HTTP status
codes, upload type / size / count limits with random server-side file names, audit log of every complaint change.

## Running locally

### 1. Backend

```bash
cd Digital_Bankind_Backend
npm install
cp .env.example .env      # then fill in MONGODB_KEY and JWT_KEY at least
npm run seed:demo         # banks, staff accounts, demo customers and 60 sample complaints
npm run dev               # http://localhost:5000
```

Optional settings in `.env`:
- `EMAIL` / `APP_PASS`: Gmail account for OTP emails. If empty, the OTP is printed in the backend console.
- `CLOUDINARY_*`: store evidence on Cloudinary. If empty, files are saved in `./uploads` and served by the API.
- `GEMINI_API_KEY`: real AI suggestions.

Use `npm run seed` instead of `seed:demo` for a clean database with only banks and staff accounts.

### 2. Frontend

```bash
cd "Digital_Bankind_Frontend/Digital Banking Complaints Repoting System"
npm install
cp .env.example .env      # VITE_BASE_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
```

### Accounts created by the seed script

Password for all of them: `Password@123` (change it with `SEED_PASSWORD` in `.env` before seeding).

| Role | Email |
|---|---|
| SBP Admin | `admin@sbp.gov.pk` |
| Bank Officer | `officer.hbl@bank.pk`, `officer.ubl@bank.pk`, `officer.mcb@bank.pk`, `officer.meezan@bank.pk`, `officer.abl@bank.pk`, `officer.bafl@bank.pk` |
| Demo Customer (`seed:demo` only) | `customer.hbl@demo.pk`, `customer.mcb@demo.pk`, ... one per bank |

New customers can also sign up from the app.

## API overview

All routes are under `/api`. Protected routes need `Authorization: Bearer <token>`.

| Method | Route | Role |
|---|---|---|
| POST | `/auth/signup`, `/auth/login`, `/auth/verify-otp`, `/auth/reset-otp` | public |
| GET | `/auth/me` | any |
| GET | `/bank` | public |
| POST | `/bank/create` | SBP admin |
| POST | `/complaint/create` (multipart, files in `uploadedEvidence`) | customer |
| GET | `/complaint/my-complaint` | customer |
| POST | `/complaint/ai-suggest` | customer |
| GET | `/complaint/officer/assigned` | bank officer |
| PATCH | `/complaint/:id/status` | bank officer |
| POST | `/complaint/:id/remarks` | bank officer |
| GET | `/complaint/admin/all` | SBP admin |
| GET | `/complaint/:id` (with timeline) | owner / bank's officer / admin |
| GET | `/analytics/customer`, `/analytics/officer`, `/analytics/admin` | matching role |

List routes accept `status`, `complaintType`, `category`, `priority`, `bankId` (admin), `search`, `from`, `to`,
`page` and `limit` query parameters.

## Database collections

`users`, `banks`, `complaints`, `complaintlogs` (remarks / audit log), `otps`, `counters` (for complaint IDs
such as `CMP-000123` and `FRD-000124`).

## Deployment

- Database: MongoDB Atlas, put the connection string in `MONGODB_KEY`.
- Backend: Render or Railway, start command `npm start`, set the `.env` values as environment variables and
  `CLIENT_URL` to the frontend URL. Use Cloudinary there, because the server disk is not permanent.
- Frontend: Vercel or Netlify, set `VITE_BASE_URL` to `https://<backend>/api`. Add a rewrite of all paths to
  `/index.html` so page refreshes work with React Router (already included: `vercel.json` and `public/_redirects`).
