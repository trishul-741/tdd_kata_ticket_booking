# Seatline: Event Ticket Booking System

A full-stack ticket booking app built test-first for the Incubyte TDD kata. People can sign up, browse and search upcoming concerts, conferences, sports and theatre, book tickets, and cancel bookings. Administrators can add, edit and delete events and release more seats.

- **Backend:** Node.js + Express 5, PostgreSQL (`pg`), JWT auth, bcrypt, Jest + Supertest against a real PostgreSQL database
- **Frontend:** React 19 single-page app (Vite), Tailwind CSS v4, React Router, Vitest + Testing Library

![Events page](docs/screenshots/02-events.png)

---

## Contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [API reference](#api-reference)
4. [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
5. [Running locally](#running-locally)
6. [Tests and test report](#tests-and-test-report)
7. [Screenshots](#screenshots)
8. [Development process (TDD)](#development-process-tdd)
9. [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (after logging in)**
- Register and log in (JWT stored in the browser, sent as a `Bearer` token)
- Browse all upcoming events, soonest first, drawn as tickets with a category-coloured date stub
- Search and filter by name, venue, category, date range and price range
- Book 1–10 tickets per booking with a live total; the **Book** button is disabled and labelled *Sold out* or *Already started* when booking isn't possible
- **My bookings**: every booking, newest first, with what was paid; **Cancel booking** appears only while cancellation is allowed

**Admins**
- Add, edit and delete events (duplicate event codes are rejected with a clear message)
- Add seats to an event

---

## Architecture

```
.
├── backend/                  Express API
│   ├── src/
│   │   ├── app.js            app factory + composition root (dependency injection)
│   │   ├── server.js         entry point: connect, migrate, listen
│   │   ├── config/           environment configuration
│   │   ├── db/               pool, schema.sql, migrate, withTransaction, error codes
│   │   ├── errors/           domain error hierarchy (400/401/403/404/409)
│   │   ├── middleware/       authenticate, requireAdmin, error handler
│   │   ├── validation/       pure validators (auth, events, bookings, search)
│   │   ├── repositories/     SQL only; map rows <-> domain objects
│   │   ├── services/         business rules (auth, events, bookings, tokens)
│   │   └── routes/           thin HTTP adapters
│   ├── scripts/              localDb (embedded PostgreSQL), migrate, seed
│   └── tests/                unit/ + integration/ (real PostgreSQL)
├── frontend/                 React SPA
│   └── src/
│       ├── api/              fetch client (one function per endpoint)
│       ├── context/          AuthContext (session), ApiContext (token-aware client)
│       ├── lib/              pure helpers: booking rules, formatting, dates
│       ├── components/       EventTicket, BookingDialog, BookingStub, dialogs, form fields
│       └── pages/            Login, Register, Events, My bookings
├── docs/                     screenshots + test reports
└── .github/workflows/ci.yml  CI: backend tests on PostgreSQL, frontend tests + build
```

**Backend layering.** Routes → services → repositories. Services hold every business rule and throw domain errors (`ValidationError`, `ConflictError`…). One error-handling middleware turns those errors into JSON responses, so no business code knows about HTTP. Repositories and services are factory functions that receive their dependencies. `app.js` wires them together, which lets tests build the whole app against a test database.

**Database schema** (`backend/src/db/schema.sql`): `users`, `events` (unique `code`, `CHECK` constraints on category, price ≥ 0 and seats ≥ 0) and `bookings` (user, event, tickets, total price, status, `booked_at`, `cancelled_at`).

---

## API reference

Every endpoint except `/api/auth/*` needs `Authorization: Bearer <token>`. Errors look like `{ "error": "message", "details"?: { field: "message" } }`.

| Method | Path | Who | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Query: `name`, `venue` (partial, case-insensitive), `category`, `from`, `to` (ISO dates, inclusive), `minPrice`, `maxPrice` |
| POST | `/api/events` | admin | Create `{ code, name, venue, category, dateTime, ticketPrice, seatsAvailable }` |
| PUT | `/api/events/:id` | admin | Update any subset of the fields above |
| DELETE | `/api/events/:id` | admin | `204` (the event's bookings are removed with it) |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` → `201` booking with event summary |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` → updated event |
| GET | `/api/bookings/me` | user | The caller's bookings, newest first, each with `canCancel` |
| POST | `/api/bookings/:id/cancel` | owner | Cancels and returns the tickets to the event |

Categories are `concert`, `conference`, `sports` and `theatre`.

---

## Business rules and how they are enforced

| Rule | Enforcement |
| --- | --- |
| Unique event code | `UNIQUE` column. Codes are normalised to upper case, so `rock-1` and `ROCK-1` clash. A violation on create or update returns `409 "An event with code X already exists"`. |
| Ticket count is a whole number ≥ 1 and ≤ seats available | Validated before any database work (`400`). The seat check happens inside a transaction after `SELECT … FOR UPDATE` on the event row, so seats never change on a rejected request. A test fires five concurrent requests for 3 seats each at an event with 10 seats: exactly 3 succeed and 1 seat remains. |
| No booking of past events | `400 "This event has already started and can no longer be booked"` |
| Booking record | Stores user, event, tickets, `total_price` (the locked event's price × tickets, computed in paise to avoid float drift), `booked_at` and `status`. A later price change does not alter old bookings (tested). |
| Cancellation | In one transaction: owner only (`403`), not twice (`409`), only before the event starts (`400`). Then the status becomes `cancelled`, `cancelled_at` is set and the tickets go back to the event. |
| Roles | Registration always creates a `user`; a `role` sent in the body is ignored. Admins come from the seed script. |

---

## Running locally

### Prerequisites
- Node.js 20+
- PostgreSQL. **You don't need to install it**: `npm run db:start` runs real PostgreSQL binaries through the [`embedded-postgres`](https://www.npmjs.com/package/embedded-postgres) package. To use your own server instead, point `DATABASE_URL` at it.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env          # adjust if needed

# Terminal 1: local PostgreSQL on port 5433 (data in backend/.pgdata)
npm run db:start

# Terminal 2
npm run db:seed               # creates the admin account + 8 sample events
npm run dev                   # API on http://localhost:4000
```

Seeded admin (change it in `.env` before seeding): **admin@example.com / Admin@12345**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxies /api to :4000)
```

Open http://localhost:5173, register a normal account or log in as the admin.

For a production build, set `VITE_API_URL` to the API's URL, run `npm run build` and serve `frontend/dist`. On the API, set `CORS_ORIGIN` to the site's origin.

---

## Tests and test report

```bash
cd backend  && npm test            # or: npm run test:coverage
cd frontend && npm test            # or: npm run test:coverage
```

Backend tests start a throw-away PostgreSQL server automatically (Jest global setup). In CI they use a PostgreSQL service through `TEST_DATABASE_URL`.

| Suite | Result | Line coverage |
| --- | --- | --- |
| Backend (Jest + Supertest, real PostgreSQL), 12 files | **136 passed** | 97.6 % |
| Frontend (Vitest + Testing Library), 13 files | **80 passed** | 94.0 % |

The full verbose output with per-file coverage is in [`docs/test-report/backend.txt`](docs/test-report/backend.txt) and [`docs/test-report/frontend.txt`](docs/test-report/frontend.txt).

What the tests cover:
- **Unit:** validators (auth, events, search, bookings), JWT service, auth middleware
- **Integration:** every endpoint through HTTP against PostgreSQL, including authorisation (401/403), each business rule above, LIKE-wildcard escaping in search, and the concurrency test
- **Frontend:** API client, booking-rule helpers, every component and page with a fake API (booking flow, admin flows, cancellation, error and empty states, route guard)

---

## Screenshots

| | |
| --- | --- |
| ![Login](docs/screenshots/08-login.png) Login | ![Register](docs/screenshots/01-register.png) Register |
| ![Search](docs/screenshots/03-search.png) Search by category | ![Booking](docs/screenshots/04-booking-dialog.png) Choosing tickets |
| ![Booked](docs/screenshots/05-booked.png) Booking confirmed | ![Cancel](docs/screenshots/06-cancel-confirm.png) Cancelling a booking |
| ![My bookings](docs/screenshots/07-my-bookings.png) My bookings (cancelled one marked void) | ![Admin](docs/screenshots/09-admin-events.png) Admin view |
| ![Duplicate code](docs/screenshots/10-admin-duplicate-code.png) Duplicate event code rejected | ![Add seats](docs/screenshots/11-admin-add-seats.png) Adding seats |

<img src="docs/screenshots/12-mobile.png" alt="Mobile view" width="300" />

---

## Development process (TDD)

The commit history follows Red → Green → Refactor for each feature:

1. `test: … (red)`: failing tests that specify the behaviour (confirmed failing before committing)
2. `feat: … (green)`: the smallest implementation that makes them pass
3. `refactor: …`: clean-up with the suite still green (for example, extracting shared validation helpers and DB error codes)

The same pattern was used for the frontend (`test(web)` / `feat(web)`). Run `git log --oneline` to follow the story.

---

## My AI Usage

### Tools used
- **Claude Code** (Anthropic's agentic coding CLI, running the Claude Opus 5.5 model inside VS Code)

### How I used it
I gave Claude Code the full kata brief. It did most of the hands-on implementation work while I directed and reviewed it:

- **Planning:** proposed the layered backend design (routes → services → repositories with dependency injection), the database schema and the frontend component structure.
- **Tests:** wrote the failing test suites for each feature before the implementation, and ran them to confirm they failed (the red commits).
- **Implementation:** wrote the backend (validation, services, SQL, transactions with row locking) and the React frontend (components, pages, styling).
- **Debugging:** diagnosed problems as they came up. A Jest run left an orphaned PostgreSQL 18 I/O worker; a test fixture had a race when users were created in parallel; Tailwind v4 needed `@utility` for `@apply`; lint warnings about reading refs during render.
- **Design and visual QA:** chose the ticket-stub visual direction, drove the running app with Playwright to take the screenshots, and fixed issues seen in them (a disabled button that still looked clickable, a crowded mobile filter bar).
- **Documentation:** drafted this README and the commit messages.

**Transparency:** AI was involved in essentially every commit of this repository, including tests, implementation, configuration and docs. So **every commit carries a `Co-authored-by: Claude` trailer**, not just the boilerplate ones. The complete, unedited chat history is in the [`prompts/`](prompts/) folder.

### Reflection
- **TDD and AI work well together.** Writing the tests first gave a precise, checkable definition of "done" for each step. Generated code was accepted only once the tests passed against a real database. The tests caught real problems, including a race in the test fixtures that the concurrency test exposed.
- **Verification still matters.** Several issues only showed up by actually running things: a production build failure the unit tests didn't catch, and visual problems that were only visible in screenshots. AI speeds up writing code, but the confidence comes from running it.
- **Speed vs. ownership.** The AI produced a complete, well-tested system far faster than writing it by hand. The trade-off is that I have to read and understand everything it wrote so I can explain and maintain it, which is what the interview discussion is for.
