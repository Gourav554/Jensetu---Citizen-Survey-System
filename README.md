# JanSetu – Citizen Survey & Digital Census Management System

JanSetu replaces paper forms in door-to-door census surveys. Survey officers record households and the people in them; administrators check the records, manage areas and officers, and follow progress.

- [Features](#features)
- [Technology](#technology)
- [Folder structure](#folder-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Database](#database)
- [API](#api)
- [Testing](#testing)
- [Deployment](#deployment)
- [Privacy](#privacy)
- [Known limitations](#known-limitations)

[PROJECT_SPEC.md](PROJECT_SPEC.md) explains the rules behind each feature. [PROGRESS.md](PROGRESS.md) records what was built and tested in each phase.

## Features

There are two roles, each with its own sign-in page: **administrator** and **survey officer** (stored as `USER`).

- **Accounts:** officers register and wait for approval. Administrators approve, reject, activate and deactivate them. Deactivation ends open sessions at the next request.
- **Areas:** zones and wards, assigned to officers, who see only records in their own areas.
- **Surveys:** households with any number of members, saved as drafts or submitted. The number of people must equal the members recorded.
- **Verification:** review, approval, correction requests and resubmission, with a full history.
- **Duplicates:** a second household at the same address is blocked, and similar people are pointed out.
- **Search:** filters, sorting and pages on households and citizens.
- **Dashboards:** population, employment, gender, age, areas, trends, daily targets and officer performance, all counted from live records.
- **Reports:** eight reports as PDF, Excel or CSV, in English or Hindi.
- **Notifications:** decisions, corrections, targets and announcements, with an unread count.
- **Recycle bin:** administrators can restore deleted households and people.
- **History:** audit log and login history that nobody can edit.
- **Interface:** English and Hindi, light and dark themes, usable from 320 px wide screens upwards.

## Technology

| Part | Built with |
| --- | --- |
| Client | React 19, Vite, Tailwind CSS, React Router, Axios, Recharts, i18next, Lucide React |
| Server | Node.js, Express 5, Mongoose 9, Zod, PDFKit, write-excel-file |
| Database | MongoDB |
| Security | JWT in an HttpOnly cookie, bcrypt, Helmet, CORS allowlist, rate limits |

Everything is JavaScript (ES modules).

## Folder structure

```
client/                 React application
  public/               favicon and the script that applies the saved theme
  src/components/       buttons, forms, tables, charts and survey parts
  src/context, hooks/   session, theme, toasts; data loading and forms
  src/i18n/locales/     en.json and hi.json
  src/layouts, pages, routes/
  src/services/         Axios client and one file per API resource
  tests/                language file tests
  vercel.json           production headers, and passing /api on to the server
server/                 Express API
  src/config/           environment, database, CORS
  src/constants/        roles and every stored value
  src/controllers, routes/v1, validation/
  src/middleware/       sign-in, permissions, limits, errors
  src/models/           Mongoose schemas
  src/services/         business rules and queries
  src/reports, i18n/    PDF, Excel and CSV files
  src/scripts/          administrator, demo data, indexes, migration
  tests/                API and database tests
render.yaml             Render settings for the API
```

## Getting started

### 1. Prerequisites

- Node.js 22 or 24, with npm
- MongoDB 7 or newer (tested with 8.3) on this computer, or a [MongoDB Atlas](#mongodb-atlas) cluster

### 2. Install

```sh
npm run install:all
```

### 3. Configure

Copy `server/.env.example` to `server/.env` and fill in at least:

- `MONGODB_URI`: for a local MongoDB, keep `mongodb://127.0.0.1:27017/jansetu`
- `JWT_SECRET`: a random value, made with

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The client needs no settings for local use.

### 4. Create the administrator

There is no public registration for administrators. The first one comes from `server/.env`:

1. Set `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. The password needs at least 12 characters, with upper and lower case letters, a number and a symbol.
2. Run `npm run seed:admin`.
3. Remove `SEED_ADMIN_PASSWORD` from `server/.env`.

If an administrator already exists, the command changes nothing.

### 5. Start

In two terminals:

```sh
npm run dev:server    # API on http://localhost:5000
npm run dev:client    # website on http://localhost:5173
```

Open http://localhost:5173. Administrators sign in at `/admin/login`, survey officers at `/user/login`.

### 6. Demo data (optional)

```sh
npm run seed:demo
```

This adds two zones, four wards, two officers with targets, one officer waiting for approval and 36 households in different states. Everything is invented: names end in "Demo", emails use `example.test`, and there are no phone numbers. The officers' password is random and shown once.

It needs an administrator, refuses a database that already has households, and refuses to run with `NODE_ENV=production`. Use a separate database, such as `jansetu_demo` in `MONGODB_URI`, and drop that database when you are done.

### Commands

| Command | Does |
| --- | --- |
| `npm run install:all` | Installs both packages |
| `npm run dev:server`, `npm run dev:client` | Starts each part for development |
| `npm run seed:admin` | Creates the first administrator |
| `npm --prefix server run reset:admin` | Development only: resets an existing administrator's password from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` |
| `npm run seed:demo` | Adds invented records |
| `npm run db:indexes` | Creates database indexes and drops replaced ones |
| `npm run lint`, `npm test` | Checks both packages |
| `npm run build` | Builds the website into `client/dist` |
| `npm --prefix server start` | Starts the API without watching for changes |

## Environment variables

The server checks its settings at startup and stops with an explanation if one is wrong. Real `.env` files are ignored by Git. Variables set in the shell win over `server/.env`.

### Server: `server/.env`, or Render in production

| Name | Default | Meaning |
| --- | --- | --- |
| `NODE_ENV` | `development` | `production` turns on secure cookies and https-only origins |
| `PORT` | `5000` | Render sets it by itself |
| `MONGODB_URI` | required | Connection string with the database name |
| `JWT_SECRET` | required | Signs sessions; 32 characters or more |
| `JWT_EXPIRES_IN` | `8h` | Length of a sign-in, at most `7d` |
| `CLIENT_ORIGINS` | `http://localhost:5173` | Website addresses that may use the API, separated by commas. Required in production |
| `ORIGIN_SECRET` | empty | Shared with Vercel; the API then refuses requests that bypass the website |
| `TRUST_PROXY` | `0` | Number of proxies in front of the API |
| `BCRYPT_ROUNDS` | `12` | Cost of password hashing, 10 to 15 |
| `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | empty | Used only by `seed:admin` and `reset:admin` |

### Client: `client/.env`, optional

| Name | Default | Meaning |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` | API address; keep it in production too |
| `VITE_DEV_API_TARGET` | `http://localhost:5000` | Where the development server sends `/api` |

Everything that starts with `VITE_` ends up in the public website. Never put a secret there.

### Vercel project settings

| Name | Meaning |
| --- | --- |
| `BACKEND_URL` | Address of the API, such as `https://jansetu-api.onrender.com`, without a slash at the end |
| `ORIGIN_SECRET` | The same value as on Render |

## Database

### Models

| Model | Public ID | Belongs to | Unique |
| --- | --- | --- | --- |
| User | `USR-000001` | assigned zones and wards | email |
| Zone | code | – | code and name |
| Ward | number | one zone | number within the zone |
| Household | `HH-000001` | zone, ward, survey officer | address, once submitted |
| Citizen | `CTZ-000001` | one household | one family head per household |
| SurveyTarget | `TGT-000001` | survey officer | no overlapping dates per officer |
| Notification | – | the officer who receives it | – |
| Announcement | – | its author | – |
| AuditLog | – | the person who acted | – |
| LoginHistory | – | the account | – |

```
Zone 1 ── * Ward 1 ── * Household 1 ── * Citizen
User (officer) * ── * Zone, Ward        assigned areas
User (officer) 1 ── * Household         surveys
User (officer) 1 ── * SurveyTarget, Notification
User 1 ── * AuditLog, LoginHistory
```

- Deleted records stay in the database, marked as deleted, and are left out of lists, counts and reports. Audit log and login history cannot be deleted.
- A citizen carries copies of the household's zone, ward, officer, survey date and status, so that counting is fast. One service keeps them in step.
- Indexes are created automatically in development. **In production they are created only by `npm run db:indexes`.** Without them, duplicates are not blocked.
- On a replica set, such as Atlas, changes to several records succeed or fail together. A single local MongoDB has no transactions.

### Local MongoDB

Install MongoDB Community Server, start it, and keep the default `MONGODB_URI`. The database is created on first use.

### MongoDB Atlas

1. Create a project and a cluster, in the region closest to where the API will run.
2. Under **Database Access**, add a user with the role `readWrite` on the database `jansetu` only, and a long generated password.
3. Under **Network Access**, add your own IP address, and the API server's addresses (see [Deployment](#deployment)). Avoid `0.0.0.0/0`, which lets the whole internet try to connect.
4. Under **Connect → Drivers**, copy the connection string. Put the database name before the question mark:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/jansetu?retryWrites=true&w=majority`
5. Characters such as `@`, `/` and `:` in the password must be URL-encoded.

## API

Base path: `/api/v1`. Requests and answers are JSON, except report files.

| Method | Path | Access | Result |
| --- | --- | --- | --- |
| GET | `/health` | Public | 200 when the database is connected, otherwise 503 |
| POST | `/auth/register` | Public | Creates a pending survey officer |
| POST | `/auth/admin/login`, `/auth/user/login` | Public | Starts a session |
| POST | `/auth/logout` | Public | Ends the session, if any |
| GET, PATCH | `/auth/me` | Signed in | Own profile: name, phone, language |
| POST | `/auth/me/password` | Signed in | Changes the password |
| GET | `/zones`, `/zones/:id`, `/wards`, `/wards/:id` | Signed in | Officers see only their areas |
| POST, PATCH, DELETE | `/zones`, `/wards` (and `/:id`) | Administrator | Manages areas |
| GET | `/admin/summary` | Administrator | Account and area counts |
| GET | `/admin/users`, `/admin/users/:id` | Administrator | Lists and shows survey officers |
| PATCH | `/admin/users/:id/status` | Administrator | `APPROVE`, `REJECT`, `ACTIVATE` or `DEACTIVATE` |
| PUT | `/admin/users/:id/areas` | Administrator | Replaces assigned zones and wards |
| GET, POST | `/households` | Signed in | Lists with filters; creates with members |
| GET, PUT, DELETE | `/households/:id` | Signed in | PUT replaces the details and member list |
| POST | `/households/:id/members` | Signed in | Adds one member |
| POST | `/households/:id/verification` | Signed in | `SUBMIT`; administrators also `START_REVIEW`, `APPROVE`, `REQUEST_CORRECTION` |
| POST | `/households/:id/confirm-separate` | Administrator | Accepts a shared address |
| GET | `/citizens` | Signed in | Lists with filters |
| GET, PUT, DELETE | `/citizens/:id` | Signed in | One person |
| POST | `/citizens/:id/confirm-distinct` | Signed in | Dismisses a similar-person warning |
| GET | `/surveys/officers` | Administrator | Active officers who cover a ward; without one, all officers for filters |
| GET | `/analytics/overview` | Signed in | Population and household counts by date, zone and ward |
| GET | `/analytics/trend` | Signed in | Submitted and verified surveys per day or month |
| GET | `/analytics/report` | Signed in | Target and achievement per day or month; officers get their own |
| GET | `/analytics/performance` | Administrator | Every officer's results in a period |
| GET | `/analytics/zones` | Administrator | Zone completion |
| GET | `/targets` | Signed in | Daily targets; officers get their own |
| POST, PUT, DELETE | `/targets`, `/targets/:id` | Administrator | Manages daily targets |
| GET | `/recycle-bin/households`, `/recycle-bin/citizens` | Administrator | Deleted records |
| POST | `/recycle-bin/households/:id/restore`, `/recycle-bin/citizens/:id/restore` | Administrator | Restores a record |
| GET, POST | `/notifications`, `/notifications/read`, `/notifications/:id/read` | Signed in | Own notifications; `status` is `unread` or `read` |
| GET | `/reports/:type` | Signed in | Preview with the first rows |
| GET | `/reports/:type/file` | Signed in | The file; `format` is `pdf`, `xlsx` or `csv` |
| GET, POST | `/admin/announcements` | Administrator | Lists and sends announcements |
| DELETE | `/admin/announcements/:id` | Administrator | Withdraws an announcement |
| GET | `/admin/audit-log` | Administrator | Audit log |
| GET | `/admin/login-history` | Administrator | Sign-in attempts |

**Sign-in:** the two sign-in routes set the cookie `jansetu_session`. Send it with every later request. Browsers must call from an address in `CLIENT_ORIGINS`.

**Answers**

```
{ "success": true, "data": …, "meta": { "page", "limit", "total", "pages" } }
{ "success": false, "error": { "code", "message", "details", "requestId" } }
```

`meta` comes only with lists. `details` names the fields that need correction, with a code for each.

**Filters**

| Route | Query |
| --- | --- |
| All lists | `page`, `limit`, `search` |
| `/households` | `zone`, `ward`, `officer`, `from`, `to`, `status`, `queue`, `duplicates`, `mine`; `sort`: `recent`, `newest`, `oldest`, `name` |
| `/citizens` | `zone`, `ward`, `officer`, `from`, `to`, `verificationStatus`, `gender`, `employmentCategory`, `ageMin`, `ageMax`, `mine`; `sort`: `name`, `nameDescending`, `youngest`, `eldest`, `newest` |
| `/analytics/*` | `zone`, `ward`, `from`, `to`, and `interval` (`day` or `month`) where there is a trend |
| `/reports/:type` | The filters of the matching screen, `language` (`en` or `hi`) and `title`; `/file` also needs `format` (`pdf`, `xlsx` or `csv`) |

Report types: `households`, `citizens`, `population`, `employment`, `areas`, `verification`, `targets`, and `performance` (administrators only). Dates look like `2026-01-31`.

**Changing a survey:** send the `revision` you last read. If somebody changed the record since, the answer is `STALE_RECORD`.

**Common errors**

| Status | Codes |
| --- | --- |
| 400 | `VALIDATION_ERROR`, `BAD_REQUEST` |
| 401 | `UNAUTHORIZED`, `INVALID_CREDENTIALS`, `SESSION_ENDED`, `ACCOUNT_INACTIVE` during a session |
| 403 | `FORBIDDEN`; `ACCOUNT_PENDING`, `ACCOUNT_REJECTED` and `ACCOUNT_INACTIVE` at sign-in |
| 404 | `NOT_FOUND`, also for records outside the officer's areas |
| 409 | `CONFLICT`, `STALE_RECORD`, `DUPLICATE_HOUSEHOLD`, `VERIFICATION_CONFLICT`, `STATUS_CONFLICT`, `HAS_DEPENDENTS` |
| 413 | `PAYLOAD_TOO_LARGE`, `REPORT_TOO_LARGE` |
| 429 | `RATE_LIMITED` |

## Testing

```sh
npm run lint
npm test
npm run build
```

Server tests need a running MongoDB. They create a database named `jansetu_test_…` and drop it afterwards; they never use the one in `server/.env`. To use another server, set `TEST_MONGODB_URI` without a database name. Point it at a replica set to test transactions as well:

```sh
TEST_MONGODB_URI="mongodb+srv://<user>:<password>@<test cluster>.mongodb.net" npm --prefix server test
```

In PowerShell, set `$env:TEST_MONGODB_URI = "…"` first. The database user must be allowed to create databases, so use a separate test cluster, never production.

## Deployment

The website runs on Vercel, the API on Render and the database on MongoDB Atlas. Visitors only ever talk to the website; Vercel passes `/api` on to Render.

```
browser ──> Vercel (website) ──/api + secret header──> Render (API) ──> Atlas
```

This keeps the session cookie on one site, and lets the API refuse anyone who tries to go around the website. The settings are in [client/vercel.json](client/vercel.json) and [render.yaml](render.yaml). They follow the documentation of both services, but have not been used on a real account yet.

You need a Git repository that both services can read. Check that it contains no `.env` file before you push.

### 1. Prepare

Make an `ORIGIN_SECRET` with the same command as `JWT_SECRET`. Choose a name for the Vercel project, which decides its address: `https://<project>.vercel.app`.

### 2. MongoDB Atlas

Follow [MongoDB Atlas](#mongodb-atlas). Use Singapore or Mumbai if the API stays in Singapore, as `render.yaml` sets it.

### 3. Render

1. Choose **New → Blueprint** and connect the repository. Render reads `render.yaml`.
2. Enter the values it asks for:
   - `MONGODB_URI`: the Atlas connection string
   - `CLIENT_ORIGINS`: `https://<project>.vercel.app`
   - `ORIGIN_SECRET`: the value from step 1
3. The first build fails if Atlas does not know Render yet. Open the service, choose **Connect → Outbound**, add the address ranges shown there to **Network Access** in Atlas, and start the deployment again.
4. Open `https://<service>.onrender.com/api/v1/health`. It should report success.

`JWT_SECRET` is generated by Render. Each build installs packages and runs `db:indexes`. Deployments start only when somebody asks for one.

### 4. Create the administrator

Render's free plan has no shell, so run the command on your own computer, whose address must be allowed in Atlas. These values win over `server/.env` and are gone when you close the terminal.

PowerShell:

```powershell
$env:MONGODB_URI = "<Atlas connection string>"
$env:SEED_ADMIN_NAME = "<name>"
$env:SEED_ADMIN_EMAIL = "<email>"
$env:SEED_ADMIN_PASSWORD = "<password>"
npm run seed:admin
```

macOS or Linux: use `export NAME="value"` instead of `$env:NAME = "value"`.

Close the terminal afterwards. Do not run `seed:demo` against the production database.

### 5. Vercel

1. Choose **Add New → Project**, import the repository, and set **Root Directory** to `client`.
2. Add `BACKEND_URL` and `ORIGIN_SECRET` as environment variables. Do not set `VITE_API_BASE_URL`.
3. Deploy. If the final address differs from the one in step 1, or you add your own domain, change `CLIENT_ORIGINS` on Render and deploy the API again.

Changed Vercel variables only apply to the next deployment.

### 6. Check

- The website opens, and its home page shows that the service is available.
- The administrator can sign in, and still is after reloading the page.
- `https://<service>.onrender.com/api/v1/zones` answers 403: the API cannot be used directly.
- **Login history** shows your own public IP address.
- Registering, approving and signing in as an officer works.

### Running it elsewhere

Any host works that serves `client/dist` and passes `/api` to the API **on the same site over HTTPS**. Send unknown paths to `index.html`, copy the headers from `vercel.json`, set `TRUST_PROXY` to the exact number of proxies, and leave `ORIGIN_SECRET` empty unless the proxy adds the header `x-origin-secret`. Run `npm --prefix server run db:indexes` with each release, then `npm --prefix server start`.

### Looking after it

- **Backups:** the free Atlas plan has none. Use a paid plan for real surveys and try a restore.
- **Changing `JWT_SECRET`** signs everybody out.
- **Changing `ORIGIN_SECRET`** interrupts the service until Vercel and Render have both been deployed with the new value.
- **Sleeping:** Render's free plan sleeps after 15 minutes without visitors. The first request then takes about a minute and the website may show an error until it wakes. Use a paid plan for real work.

## Privacy

The system holds personal information about real households. Before using it for a real survey, find out which data protection rules apply, tell people why their data is collected, and decide how long to keep it.

What the system does:

- It has no field for Aadhaar or any other identity number. Phone numbers and occupation are optional.
- Officers see only their areas. Records elsewhere answer "not found".
- Reports show the last four digits of phone numbers, and leave out dates of birth and full addresses.
- Passwords are hashed with bcrypt. Passwords and tokens are never logged.
- The audit log keeps which fields changed, not their values, and records every report download.

What you must decide or do:

- **Free text** can hold anything. Tell officers not to write identity numbers or health details in remarks.
- **Deleted records** stay in the database. There is no function for erasing somebody for good; that has to be done in MongoDB, backups included.
- **Login history** stores IP addresses and browser names. Neither it nor the audit log is removed automatically.
- **Downloaded reports** are outside the system's control.
- **Hosting:** Vercel, Render and Atlas all handle the data. Check their locations and terms.

## Known limitations

- **Passwords:** there is no "forgot password" function, and an administrator cannot reset one for somebody else. It needs an email or SMS service.
- **Registration** says when an email is already in use, which reveals that the account exists. Limits slow down guessing.
- **One API process:** rate limits are counted in memory. Running several needs a shared store.
- **Offline:** surveys cannot be recorded without a connection, and leaving the form without saving loses what was typed.
- **Reports** hold up to 2,000 records in a PDF and 10,000 in Excel or CSV. A large PDF keeps the server busy for about a second.
- **Targets** count every calendar day, including Sundays and holidays.
- **Notifications** appear within a minute, only inside the application. Administrators receive none; waiting work is on their dashboard.
- **Hindi** text has not been reviewed by a native speaker.
- **Transactions:** the last full test run was on a single MongoDB without transactions. Run the tests on a replica set before going live (see [Testing](#testing)).
