# MediBridge AI — Smart Healthcare & Appointment Platform

MediBridge AI is a security-hardened, full-stack digital healthcare web application rebuilt on **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, and Prisma 7**.

It provides dedicated, role-isolated workspaces for **Patients**, **Doctors**, and **Administrators**, alongside a **server-verified AI Symptom Triage Assistant** and conflict-free appointment booking.

---

## Key Features

### Patient Portal
- Secure registration and login with strong password policy enforcement
- Live searchable and specialty-filterable verified doctor directory
- Conflict-free appointment booking (Clinic visit, Online consultation, Follow-up) with Sri Lankan NIC validation (`9 digits + V/X` or `12 digits`)
- Automatic booking code generation (e.g. `MB-261215-4821`)
- Patient Dashboard (`/dashboard`) to track upcoming, pending, and completed visits and cancel active bookings (immediately releasing the time slot)
- Rate-limited clinic support contact form

### Server-Side AI Health Assistant (`/assistant`)
- Deterministic server-side clinical symptom triage engine (works out of the box with zero external API keys)
- Instant emergency red-flag detection (chest pain, breathing difficulty, stroke signs, severe bleeding, etc.) alerting patients to dial **1990 (Suwa Seriya)**
- Automatic specialist routing with 1-click booking links
- Optional LLM upgrade via **Vercel AI SDK** (`AI_GATEWAY_API_KEY` + `AI_TRIAGE_MODEL`), with strict safety guardrails and automatic fallback
- Server-generated conversation logs stored directly from the backend (clients cannot forge replies)

### Doctor Portal (`/doctor`)
- Dedicated doctor login (`/doctor/login`)
- View strictly assigned bookings via relational `doctorId` ownership
- Update appointment statuses (`Pending confirmation`, `Confirmed`, `Completed`, `Cancelled`)

### Admin Console (`/admin`)
- Protected one-time initial administrator setup (`/admin/setup`) with optional `ADMIN_SETUP_TOKEN` guard and transactional lock
- Overview KPIs and latest booking activity
- Manage and filter all appointments
- Create doctor accounts, activate/deactivate doctors, and reset doctor passwords (automatically revoking active doctor sessions via `tokenVersion`)
- View registered users, triage contact inbox messages, inspect AI assistant logs, and audit security events

---

## Security Architecture & Fixes

Every security vulnerability from the legacy PHP codebase has been eliminated:

| Area | Hardened Implementation |
| --- | --- |
| **Authentication & Sessions** | Signed `HS256` JWTs (`jose`) stored in `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies with live DB `tokenVersion` verification for instant session revocation |
| **Password Security** | `bcryptjs` (cost 12), mandatory complexity policy (8–72 chars, upper/lower/digit/symbol), constant-time dummy verification to prevent login timing enumeration |
| **CSRF Protection** | Fetch Metadata (`Sec-Fetch-Site`) + `Origin`/`Referer` verification on all mutating API routes; `POST`-only logout |
| **Rate Limiting** | Sliding-window rate limiting on login (per-IP + per-email), registration, admin setup, booking, contact, and AI assistant endpoints |
| **Double-Booking Prevention** | Atomic database-level unique `slotLockKey` (`<doctorId>:<date>:<time>`) released automatically on cancellation |
| **Relational Integrity** | Foreign keys (`userId`, `doctorId`) via Prisma ORM instead of brittle doctor name strings |
| **HTTP Security Headers** | Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HSTS` (prod), `no-store` on portals & APIs |
| **Admin Setup Hardening** | Atomic transaction check preventing race conditions, optional `ADMIN_SETUP_TOKEN` constant-time verification, never overwrites existing patient accounts |
| **Tamper-Proof AI Logs** | All triage responses are computed server-side; client-supplied replies are never trusted |
| **Audit Trail** | `AuditLog` records logins, failed attempts, registrations, bookings, status changes, doctor management, and admin setup with IP metadata |

---

## Getting Started

### Prerequisites
- **Node.js 22+** and **npm 10+**

### Installation & Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Set a 64+ character random SESSION_SECRET in .env

# 3. Generate Prisma Client, initialize SQLite database, and seed doctors
npm run db:setup

# 4. Run security & domain tests
npm test

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000):
- **Patient Site:** `/`
- **AI Assistant:** `/assistant`
- **Doctor Login:** `/doctor/login`
- **Admin Setup (first run):** `/admin/setup`
- **Admin Console:** `/admin`

---

## Scripts

- `npm run dev` — Start Next.js 16 dev server
- `npm run build` — Generate Prisma Client & build production bundle
- `npm run start` — Start production server
- `npm test` — Run Vitest security & validation test suite
- `npm run typecheck` — Run strict TypeScript typecheck
- `npm run lint` — Run ESLint
- `npm run db:setup` — Generate client, push schema, and seed sample doctors
