# JanSetu – Project Specification

JanSetu (Citizen Survey & Digital Census Management System) replaces paper forms in door-to-door census surveys with one shared digital record.

## Roles

There are exactly two.

| Stored value | Shown as | Responsibility |
| --- | --- | --- |
| `ADMINISTRATOR` | Administrator | Sets up zones and wards, manages officers, assigns targets, verifies records |
| `USER` | Survey officer | Records households and citizens in assigned wards |

Administrators cannot register publicly. The first one is created by the environment-based seed.

## Accounts and access

| Status | Meaning | Can sign in |
| --- | --- | --- |
| `PENDING` | Registered, waiting for an administrator | No |
| `ACTIVE` | Approved | Yes |
| `REJECTED` | Not approved; can still be approved later | No |
| `INACTIVE` | Deactivated; can be activated again | No |

- **Separate sign-in pages:** `/admin/login` and `/user/login`. The wrong page gives the same answer as a wrong password.
- **Session:** a signed JWT in an HttpOnly, SameSite=Strict cookie. Each token belongs to a `LoginHistory` entry, so signing out ends it on the server too.
- **Every request** re-reads the account and session. Deactivation, sign-out and password changes apply to the next request.
- **Password change** signs out all other devices. Reactivation does not revive old sessions.
- **Passwords:** 12 or more characters with upper and lower case letters, a number and a symbol, at most 72 bytes; stored with bcrypt.
- **Limits:** 10 failed sign-ins per email and address in 15 minutes, 100 per address in 15 minutes, 30 registrations per address per hour, and 1,500 requests of any kind per address per minute. Counts are kept in memory by each server process.
- **Administrator accounts** cannot be viewed or changed through user management.
- **Cross-site protection:** writes from a browser origin outside `CLIENT_ORIGINS` are refused.
- **Content security policy:** in production, the website runs only its own scripts and calls only its own address. Inline scripts do not work; `client/public/theme.js` is a file for that reason.

### Areas

An officer can be assigned whole zones, which include wards added later, and single wards. Every query for area data must include the scope from `server/src/services/areaAccess.js`:

`Model.find({ $and: [areaScope(user), filter] })`

Records outside an officer's areas answer 404, as if they did not exist. Inactive areas cannot be newly assigned, but existing assignments stay.

A zone or ward cannot be deleted while wards, households or officers use it. A ward with households cannot move to another zone.

### History

- `LoginHistory`: every sign-in attempt that is checked, with its result. Attempts stopped by a rate limit are not recorded.
- `AuditLog`: registration, status changes, area assignments, profile and password changes, zone and ward changes, target changes, every household, citizen and verification change, restorations, announcements and report downloads.
- Passwords and tokens are never recorded. For profile, household and citizen changes, only the field names are. For a report download, the report, file type, number of rows and names of the filters are, not what was searched for.
- Administrators read both lists, with search, filters and dates. Nobody can change or delete an entry: there is no route for it, and the model refuses it.

## Surveys

### Permissions

| | Survey officer | Administrator |
| --- | --- | --- |
| See | Every record in assigned areas | Everything |
| Add | In assigned, active wards | Anywhere, for an active officer who covers the ward |
| Edit | Own surveys that are draft, correction required or approved | Every survey |
| Delete | Own drafts | Every survey |
| Remove one member | Wherever editing is allowed | Every survey |
| Review, restore, confirm separate families | No | Yes |

Responses carry `permissions`, so the client never works out rights itself.

### Verification

`Draft → Submitted → Under review → Approved`, or `Correction required → Resubmitted`, from which the administrator can approve, ask again or review.

- **Drafts** need only a zone, a ward and a name for each member. A survey under correction can also be saved unfinished.
- **Submission** needs every required field, exactly one family head, and a number of people equal to the members recorded. The household page lists what is missing.
- **Corrections** need remarks. The officer is notified of them and of approvals.
- **Editing an approved survey** returns it to Resubmitted, unless only the contact number or the officer changed.
- **History** keeps each step with its person, time and remarks.
- **Population** is verified when the household is approved, unverified in the other submitted states, and counted apart in drafts.
- **Simultaneous edits:** each household has a `revision`. A change based on an old one is refused with `STALE_RECORD`.

### Duplicates

- **Households** match on zone, ward, locality and house number, ignoring case, spaces and punctuation. A match only flags a draft but blocks submission, until the address is corrected or an administrator confirms, with a reason, that the families are separate. A unique index enforces this.
- **Citizens** match on name, in any word order, with the same date of birth, or with ages within a year in the same ward. This is only a warning. The record's officer or an administrator can dismiss it. Matches outside an officer's areas are not shown.

### Recycle bin

- Deleted records leave every list, count and duplicate check. Only administrators can see and restore them.
- A household takes its members with it and brings the same members back. Members deleted earlier stay deleted.
- Restoring a household whose address is now taken needs a reason. Restoring a person similar to another needs confirmation.
- A person cannot return to a deleted household, or as a second family head. Returning to an approved household means it must be verified again.

## Search

- Typing finds households and citizens by name, citizen or household ID, family head, house number and locality. Zone and ward are chosen from lists.
- Every typed word must be the beginning of a word in the record: `ram` finds "Ramesh", `mesh` does not. This lets MongoDB use an index.
- The words are stored in `searchTerms`. `surveyCommit.js` updates them with the record.
- Filters, sorting and pages work on the server, always within the person's areas. The client keeps the filters in the page address.

## Statistics and targets

- **Scope:** administrators see everything. Officers see their areas, with their own surveys and citizens shown separately.
- **People** are counted from `Citizen`, one record each. Deleted records are never counted.
- **Date filters** on counts and lists use the survey date.
- **Submitted:** a survey counts once, on the day it was first submitted (`Household.completedAt`), for its officer. Corrections and resubmissions do not count again.
- **Verified:** how many of those same surveys are approved now. It is never added to submitted.
- **Daily target:** a number of household surveys per day for one officer, between two dates. An officer's targets cannot overlap.
- **Achievement:** surveys submitted on days that had a target, divided by the target for those days. Future days are left out. Without a target there is no percentage.
- **Zone completion:** surveys submitted so far, divided by the zone's household target. Without that target there is no percentage.
- Days follow `TIME_ZONE` in `server/.env` (default `Asia/Kolkata`).

## Reports

| Report | Contents |
| --- | --- |
| Households, Citizens | One row per record, with the same filters as the lists |
| Population, Employment | Counts and shares by ward, gender, age and employment |
| Zone and ward, Verification | Surveys and people per area and status |
| Daily and monthly targets | Target and achievement; officers get only their own |
| Officer performance | Every officer in a period; administrators only |

- Files: PDF (A4, repeated headings, page numbers), Excel and CSV, in English or Hindi. Each has a title, generation date, filters, date range and totals.
- Figures come from the same services as the screens, so they agree and follow the same area rules. Deleted records are left out.
- Contact numbers show only the last four digits. Dates of birth and full addresses are left out.
- Text that a spreadsheet could run as a formula is made harmless.
- Limits: 2,000 records in a PDF, 10,000 in Excel or CSV, and 30 downloads in 10 minutes per person.
- Every download is in the audit log before the file is sent. The preview on the page is not a download.

## Notifications

Officers are notified of account approval or rejection, area changes, survey approval, correction requests, daily targets and announcements. The bell shows how many are unread. The notifications page keeps the history and marks one or all as read.

Announcements go to every officer who is active when they are sent. They are shown as written, not translated. Withdrawing one removes it from everybody's notifications.

## Technology

- **Client:** React, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React, i18next
- **Server:** Node.js 22+, Express, MongoDB, Mongoose
- **Security:** JWT, bcrypt, role-based access, Helmet, CORS allowlist, Zod request validation, rate limiting
- **Reports:** PDFKit (PDF), write-excel-file (Excel), own CSV writer, Mukta font for Hindi
- **Language:** JavaScript (ES modules)

`write-excel-file` is fixed at 4.1.1, because newer versions bring in a package with known vulnerabilities.

## Structure

```
client/src/
  components/ui       generic building blocks
  components/forms    form, field, password and checkbox controls
  components/feedback alerts, loading, empty and error states
  components/common   shared, app-specific components
  components/survey   household, member, verification and duplicate components
  components/charts, components/dashboard, components/performance
                      charts, dashboard panels, targets and achievement
  components/reports  report choice and preview
  context, hooks      session, theme and toast state; useQuery, useForm, useFilterParams
  i18n/locales        en.json, hi.json
  layouts             PublicLayout, DashboardLayout, AdminLayout, UserLayout
  pages, routes       screens and the router
  services            Axios client and one file per API resource
server/src/
  config              environment, database, CORS
  constants           roles and all stored enum values
  controllers, routes/v1, services
  reports             report contents and the PDF, Excel and CSV writers
  i18n                words used in report files
  middleware          request id and logging, auth, validation, limits, errors
  validation          Zod schemas for request bodies and queries
  models, models/plugins
  scripts             administrator seed, demo data, index creation, migration
server/tests, client/tests
```

## Data model

| Model | Public ID | Belongs to | Uniqueness |
| --- | --- | --- | --- |
| User | `USR-000001` | assigned zones and wards | email, including deleted accounts |
| Zone | `code` | – | code and name, among live records |
| Ward | `wardNumber` | zone | number within its zone, among live records |
| Household | `HH-000001` | zone, ward, survey officer | normalized address, once submitted |
| Citizen | `CTZ-000001` | household | one `HEAD` per household |
| SurveyTarget | `TGT-000001` | officer | no overlapping dates for one officer |
| Notification | – | recipient | – |
| Announcement | – | author | – |
| AuditLog | – | actor | – |
| LoginHistory | – | user | – |

An internal `Counter` collection supplies the numbers in public IDs.

**Household:** family head name, house number, zone, ward, locality, address, number of people, ownership (Owned/Rented/Other), optional contact number, survey officer, survey date, verification status and history.

**Zone:** code, name and an optional household target.

**SurveyTarget:** officer, surveys per day, first and last day, remarks and who assigned it. Upcoming, Current or Ended follows from the dates.

**Citizen:** household, full name, date of birth or age, gender, relationship to family head, marital status, education, employment category (Private, Business, Government, Unemployed, Student, Retired, Other/Not applicable), optional occupation, residential status.

### Rules

- **Soft delete:** every model has it except AuditLog and LoginHistory, which are permanent records. Deleted records are hidden from queries, aggregations and `populate()` unless `{ withDeleted: true }` is passed. `$lookup` is not filtered: match `isDeleted: false` inside it.
- **Editing:** load the document and call `save()`. Query updates such as `findByIdAndUpdate` skip the checks between records and the age calculation. Password changes made that way are refused.
- **Ward and zone:** a household's ward must belong to its zone.
- **Age:** calculated from date of birth when there is one. Otherwise the entered age is kept with the date it was recorded, and `currentAge` brings it up to date.
- **Copied fields:** a citizen's zone, ward, verification status, survey officer and survey date are copied from the household for filtering and counting. Change them only through `server/src/services/surveyCommit.js`, which keeps them in step.
- **Writes to several records** go through `inTransaction`. On a replica set they succeed or fail together. A standalone MongoDB has no transactions, so everything is validated before the first write.
- **Notifications** store a code and values, not text, so they appear in the reader's language.
- **Statistics and target progress:** counted when asked for, never stored.
- **Indexes:** built automatically in development, and only by `npm run db:indexes` in production. Uniqueness depends on them. An index that is replaced goes into the list in `scripts/createIndexes.js`.
- **Sorting:** lists ask for language-aware order only when they sort text, because it would keep date indexes from being used.
- **Audit log:** entries can only be added, with an action and record type listed in `constants/enums.js`.

## API

Base path: `/api/v1`

The routes, filters and common errors are listed in the [README](README.md#api).

Lists accept `page`, `limit` and `search`, and return `meta` with `page`, `limit`, `total` and `pages`.

Success: `{ "success": true, "data": …, "meta": … }`

Failure: `{ "success": false, "error": { "code", "message", "details", "requestId" } }`

The client translates `error.code` through `errors.<code>` and each field's code through `fieldErrors.<code>`. Tests check that every code has a translation.

Protected routes use `authenticate`, then `authorize(ROLES.…)`, then `validate({ body, query, params })`. Handlers read only `req.valid`. Schemas refuse unknown body fields, so a request cannot set `role` or `status`.

## Language and theme

All interface text lives in the locale files; a test checks that English and Hindi match and that every stored value has a label. Colours are named tokens in `client/src/index.css`. The theme follows the device until the person chooses one. Printing always uses the light colours.

Names, remarks and announcements are shown as they were typed. Report files have their own words in `server/src/i18n`; a test keeps them the same as the client's.

The header and menu are navy in both themes: the `shell` class changes the colour tokens inside them. Tables become labelled cards when their own space is too narrow.

## Setup and deployment

The [README](README.md) has the installation, settings, commands, tests and deployment steps.

**Production design:** the website is on Vercel, the API on Render and the database on Atlas.

- Vercel passes `/api` on to Render, so the browser sees one site. The strict session cookie needs that.
- Vercel adds the header `x-origin-secret`. With `ORIGIN_SECRET` set, the API refuses requests without it, except the health check.
- `TRUST_PROXY=10` takes the first forwarded address as the visitor's. Vercel replaces that header, and nobody can reach the API around Vercel, so it cannot be forged. Without `ORIGIN_SECRET` it could be.
- Nothing is deployed automatically.

**Demo data** is made by `services/demoSeedService.js` through the same services as real records. It refuses production and any database that has households.

## Working rules

- No invented statistics, fake APIs or real personal data.
- No secrets in the repository or in `VITE_` variables.
- Personal details stay out of logs.
- Update `PROGRESS.md` after each phase.
