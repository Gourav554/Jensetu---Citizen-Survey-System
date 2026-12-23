# Progress

## Phase 1 – Project foundation and database: complete (2026-12-16)

**Server**
- Environment validation, MongoDB connection, versioned API, CORS allowlist, Helmet, central error handling, request ids and logging
- Nine models plus the internal ID counter, with relationships, validation, indexes, timestamps and soft delete
- Token, password and role middleware
- Administrator seed, index script and health endpoint

**Client**
- Public and dashboard layouts, shared components, router, error and not-found pages
- Axios client with consistent errors, and a live service status on the home page
- English and Hindi text, light and dark themes

**Checks**
- Server: lint clean, 39 tests passing
- Client: lint clean, 2 tests passing, production build succeeds
- Browser: home page in English/light at desktop width and Hindi/dark at mobile width, not-found, error and API-offline states

## Phase 2 – Authentication and administration: complete (2026-12-16)

**Server**
- Registration with approval, separate administrator and survey officer sign-in, sign-out, profile and password change
- Cookie sessions that can be revoked, request validation, rate limits and cross-site request protection
- User management: list, search, filter, details, approve, reject, activate, deactivate, assign areas
- Zone and ward management with dependency checks, and area-limited reads
- Sign-in history and audit log for every account, assignment and area change

**Client**
- Sign-in, registration, administrator panel and survey officer panel, with role-protected routes
- Breadcrumbs, forms, tables, toasts, confirmation dialogs, and loading and error states
- All new text in English and Hindi

**Changed from Phase 1**
- `User.isActive` became `User.status`. `npm --prefix server run db:migrate` updates older databases; the local one is done.
- The token is now read from the session cookie instead of an `Authorization` header.

**Checks**
- Server: lint clean, 66 tests passing
- Client: lint clean, 4 tests passing, production build succeeds
- Browser: 65 checks through the full journey, from registration to deactivation while signed in, at desktop and mobile widths

**Known limits**
- There is no "forgot password" flow. It needs an email or SMS service.
- Registration says when an email is already in use, which reveals that the account exists. Rate limiting slows down guessing.
- Rate limits are counted per server process. Running several needs a shared store.
- A change and its audit entry are two separate writes, because transactions need a MongoDB replica set.

**For later phases**
- Use `areaScope(user)` in every household, citizen, target and report query.
- Check that a survey officer is `ACTIVE` when assigning targets.
- Recharts and the PDF/Excel libraries are not installed until a phase needs them.

## Phase 3 – Citizen and household surveys: complete (2026-12-16)

**Server**
- Household and citizen create, read, update and delete, limited to each officer's areas and own surveys
- Drafts, submission checks, review, correction, resubmission and approval, with history and officer notifications
- Duplicate household blocking with administrator override, and similar-citizen warnings
- Recycle bin with restore and conflict handling, for administrators
- Verified, unverified and draft population counts

**Client**
- Household list, form with members added and removed in place, and detail page; citizen list and detail page
- Administrator verification queue and recycle bin; officer notifications with an unread count
- Survey counts on both dashboards
- All new text in English and Hindi

**Changed from earlier phases**
- Verification statuses `PENDING`, `VERIFIED` and `REJECTED` were replaced by the six in the specification. No household existed yet, so nothing needed migrating.
- `Notification` stores a code and values instead of a title and message.
- New indexes: run `npm --prefix server run db:indexes`. The local database is done.

**Checks**
- Server: lint clean, 93 tests passing on a standalone MongoDB. They also passed on a replica set with transactions, before two small fixes to response fields.
- Client: lint clean, 4 tests passing, production build succeeds
- Browser: the full journey from draft to approval, duplicates, recycle bin, notifications, Hindi and dark theme, at desktop, 375 px and 320 px widths. The Phase 2 journey still passes.

**Known limits**
- On a standalone MongoDB, a crash in the middle of saving a household can leave it partly saved. Use a replica set in production.
- Leaving the household form without saving loses what was typed, and surveys cannot be recorded offline.
- Officers see new notifications within a minute, not instantly. Administrators get no notifications; they use the verification queue.
- The client's main script is about 500 kB (160 kB compressed), partly because both languages are loaded at once.

**For later phases**
- Count population from `Citizen.verificationStatus`; do not join to households.
- Survey targets can count households by officer, ward and status.

## Phase 4 – Dashboard, search and analytics: complete (2026-12-16)

**Server**
- Aggregated statistics for population, employment, gender, age, areas and survey status, with date, zone and ward filters
- Daily and monthly trends, officer performance, target reports and zone completion
- Daily targets per officer, with overlap checks, notifications and audit entries
- Indexed search on both lists, with new officer, date, age and "only mine" filters and sorting

**Client**
- Both dashboards rebuilt with statistic cards, charts, filters, targets, corrections and recent activity
- Performance page for both roles; daily targets page and household target per zone for administrators
- Household and citizen search with filters kept in the address, result count and "Clear filters"
- All new text in English and Hindi

**Changed from earlier phases**
- `SurveyTarget` is now a number per day for an officer between two dates, without zone or ward. No target existed yet.
- `/surveys/summary` was replaced by `/analytics/overview`.
- Search matches the beginning of words, so that it can use an index.
- Added `recharts` and `react-is`, which it requires.
- Older databases need `db:migrate` and `db:indexes`. The local one is done.

**Checks**
- Server: lint clean, 111 tests passing, including search, filters, pages, counts, role isolation and target calculations
- Client: lint clean, 4 tests passing, production build succeeds
- Browser: both dashboards, search, targets and reports with 24 households, at desktop, 375 px and 320 px widths, in Hindi and dark theme. The Phase 2 and 3 journeys still pass.

**Known limits**
- Targets count every calendar day, including Sundays and holidays.
- Changing the daily number of a target that has started also changes past achievement. The form says so.
- When a survey is given to another officer, its count moves too.
- Statistics are calculated on each request. They have not been measured with a large number of records.

**For later phases**
- Reports and exports can reuse `analyticsService.js` and the list filters, so that their figures agree with the dashboards.

## Phase 5 – Advanced features, reports and interface: complete (2026-12-16)

**Server**
- Eight reports as PDF, Excel and CSV, in English and Hindi, with filters, title, date, totals, masking, formula protection, limits and an audit entry per download
- Notifications for account decisions, area changes and announcements, next to the earlier ones for surveys and targets
- Audit log and login history for administrators, with search, filters, dates and pages

**Client**
- Reports page for both roles with a preview, and "Download report" on the household, citizen and performance pages
- Announcements, audit log and login history pages for administrators
- Notifications filtered by read or unread, marked one at a time or all at once
- Navy layout with a grouped menu that can be narrowed, a drawer on small screens, and a "Skip to content" link
- Loading shapes, empty states and print rules; all new text in English and Hindi

**Changed from earlier phases**
- The audit log accepts only known actions and record types.
- Tables become cards according to their own width, not the screen's.
- Added `pdfkit`, `write-excel-file` and `@expo-google-fonts/mukta`.
- Run `db:indexes` on existing databases. The local one is done.

**Checks**
- Server: lint clean, 130 tests passing, including report figures, permissions, masking, formula protection, notifications and history
- Client: lint clean, 5 tests passing, production build succeeds, text colours meet 4.5:1 contrast in both themes
- `npm audit`: no known vulnerabilities in either package
- Browser: reports and real downloads for both roles, announcements, notifications, both history pages, keyboard use, print view, both languages and themes, at 1280, 768, 375 and 320 px. The journeys of Phases 2 to 4 still pass.
- Reports on 1,000 made-up households: the slowest PDF took about 1.2 seconds

**Known limits**
- A large PDF keeps the server busy for about a second.
- A rejected officer cannot sign in, so they see that notification only if they are approved later. The sign-in page does tell them.
- Administrators receive no notifications; waiting work is on their dashboard.
- Officers approved later do not receive earlier announcements.
- The Hindi text has not been reviewed by a native speaker.

## Phase 6 – Security, testing and deployment: complete (2026-12-16)

**Security audit**
- Sign-in, sessions, permissions, area limits, validation, reports and error answers were read through route by route. No authorization or injection fault was found.
- Tightened: settings are refused when unsafe (sessions over 7 days, origins without https in production), a general limit of 1,500 requests per address per minute, and a content security policy for the website
- New `ORIGIN_SECRET`: the API can refuse requests that go around the website
- No secrets or real personal data are in the project files.

**Fixed**
- Age groups were worked out once when the server started, and became wrong when it ran for days. They now follow the current date.
- Lists sorted by date did not use their indexes.

**Faster** (50,000 made-up households, 175,000 people)
- Administrator dashboard: 1.3–2.1 s before, 0.6 s now
- Population report: 2.4 s before, 0.6 s now
- Citizens sorted by age: 2.3 s before, about 0.15 s now

**Added**
- `seed:demo` for invented records
- `README.md`, `client/vercel.json` and `render.yaml`

**Changed from earlier phases**
- Existing databases need `npm run db:indexes`. The local one is done.
- The route list moved from `PROJECT_SPEC.md` to `README.md`.

**Checks**
- Server: lint clean, 137 tests passing on a standalone MongoDB
- Client: lint clean, 5 tests passing, production build succeeds
- `npm audit`: no known vulnerabilities in either package
- Browser: 446 checks in five journeys, with the built website, the headers of `vercel.json`, a stand-in for Vercel's proxy and the API in production mode. No content security policy violations. The first journey also passes on the development setup.
- `vercel.json` is valid against Vercel's published schema.

**Not checked**
- Transactions were not tested again on a replica set. Windows now blocks the program that would start one here. The 93 tests of Phase 3 passed on one; the code added since did not run on one. Run the tests with `TEST_MONGODB_URI` on a replica set before going live.
- Nothing was deployed. The Vercel and Render settings have not been used on a real account.

**Known limits** are listed in the README.
