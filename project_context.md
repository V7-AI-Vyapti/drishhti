# Vridhi (labour app) — project context

This file is for another model working in `vridhi/`. Read it before changing routes, auth, or API calls. The UI brand string is **Vriddhi**. The folder, cookies, and env vars use **vridhi**. The deploy container is named **drishhti**. Do not rename these to match.

## What this app is

A mobile-first Next.js app for labourers. A worker signs in with a phone number, sees a skill passport, takes a short psychometric test, picks NSQF job roles, and gets a career pathway. The same worker can add family dependents, who take their own test and get education, employment, or self-employment pathways. A counsellor list can mark a pathway final, which creates job or scheme opportunities.

This repo does not own the database. All worker data lives in the Vulcan API on **vriddhi-backend** (`https://vriddhi-backend.v7ai.org` by default). A sibling app, `vridhi-admin`, edits the same API. Do not treat the admin README’s old `localStorage` note as current; the labour app never stores records there except two client-side pins (see below).

## Stack and layout

- Next.js **16.4.6** App Router, React 19, TypeScript, Tailwind CSS 4.
- `next.config.ts` turns on `cacheComponents` and `partialPrefetching`. Before using Next APIs from memory, check `node_modules/next/dist/docs/` (see `AGENTS.md`). This is not the Next.js from older training data.
- Almost every screen is a **client component** that fetches in `useEffect`. Route files under `src/app` are thin wrappers. Do not move fetches to Server Components unless you also stop sending `NEXT_PUBLIC_VRIDHI_API_TOKEN` from the browser on purpose.
- Path alias: `@/` → `src/`.
- No `middleware.ts`. Auth is enforced inside each work page, not at the edge.
- Locales: Hindi (default), English, Telugu. Copy lives only in `src/lib/i18n/dictionaries.ts`. Add a key to every locale object or TypeScript fails.
- Theme: `light` | `dark` in `localStorage` key `vridhi-theme`. A blocking script in `src/app/layout.tsx` applies it before paint.

### Run

```bash
pnpm dev          # http://localhost:3000
pnpm build && pnpm start
```

Optional env (public, inlined at build time):

| Variable | Default | Used for |
| --- | --- | --- |
| `NEXT_PUBLIC_VRIDHI_API_URL` | `https://vriddhi-backend.v7ai.org/` | Vulcan base URL |
| `NEXT_PUBLIC_VRIDHI_API_TOKEN` | unset | `Authorization: Bearer …` on every Vulcan call |

Docker (`Dockerfile`) and `.github/workflows/deploy-drishhti.yml` bake those two values in as build args, push `ghcr.io/<owner>/drishhti-app`, and run it on the VM as container `drishhti-app`, host port **30009** → container **3000**.

## How a request is shaped

```
Browser
  ├─ cookies + /api/auth/*     this Next app (phone session only)
  └─ fetch NEXT_PUBLIC_VRIDHI_API_URL/api/v1/vulcan/<entity>
        Authorization: Bearer NEXT_PUBLIC_VRIDHI_API_TOKEN   (if set)
```

All Vulcan traffic goes through `src/lib/vridhi-api.ts`:

- `vulcan()` — GET. Expects `{ data, meta? }`. List `meta` is `{ page, limit, total, totalPages }`.
- `vulcanWrite()` — POST or PATCH. Same envelope. Throws `VridhiApiError` with `status`.
- Rows are loosely parsed (`toWorker`, `toPassport`, …). Missing ids drop the row. Empty strings become `null`.

List query shape used everywhere: `?worker_id=&limit=&sortBy=&sortOrder=&search=`.

**Phone lookup** is `GET /worker-by-phone?phone=`. The labour app sends the last 10 digits (`phoneKey` in `src/lib/phone.ts`). `+91` and a bare 10-digit number are the same person. `data[0].worker_id` is the session worker. An empty `data` array means that phone is not in the extract. These career routes are public. Do not send a bearer token requirement of your own, and do not page `GET /worker` to find a phone.

## Auth

Demo OTP. No SMS.

1. `POST /api/auth/login` `{ phone }` — validates a 10-digit Indian mobile (`isMobileNumber`: last 10 digits, at most 12 digits total). Sets httpOnly cookie `vridhi_pending_phone` (10 minutes) and clears the session cookie.
2. The login page (`src/components/LoginPage.tsx`) stays on `/login` and shows a 6-digit OTP step. Fixed code is `DUMMY_OTP` = **`123456`** in `src/lib/session.ts`. The UI tells the user this.
3. `POST /api/auth/verify` `{ otp }` — requires the pending cookie. On success sets httpOnly `vridhi_session_phone` (7 days) and clears pending.
4. `GET /api/auth/session` — `{ authenticated, pending, phone }`. `useSession(refreshKey)` in `src/lib/use-session.ts` reads it. Pass a stable key (usually the path) so navigation refetches.
5. `POST /api/auth/logout` — clears both cookies.

Work pages redirect to `/login` when status is `out` or `pending`. A signed-in phone that matches no worker still stays signed in; dashboard and passport show a “not found” state. Logout is in the work sidebar and on that empty dashboard.

`/verify` redirects to `/login`. OTP is not a separate route anymore.

## Routes

Route groups do not appear in the URL. `(public)` has no sidebar. `(work)` wraps children in `WorkerShell` (sidebar + logout).

| URL | Component | What it does |
| --- | --- | --- |
| `/` | `LandingPage` | Marketing. Login button. |
| `/login` | `LoginPage` | Phone then OTP. Success → `/dashboard`. |
| `/verify` | redirect | → `/login`. |
| `/roles` | redirect | → `/pathway`. |
| `/dashboard` | `WorkerDashboard` | Worker profile, goal, gaps, pathways, dependents, whether the worker test is done. |
| `/passport` | `SkillPassportPage` | Triggers passport build if needed. Shows passport, experience, qualifications. |
| `/vacancies` | `IndustryVacancyPage` | Worker psychometric gate, then NSQF role catalog. “Add pathway” starts the worker pipeline. |
| `/gap` | `GapAnalysisPage` | Skill gaps and pathways already stored. Nav highlights Vacancies for this URL. |
| `/dependents` | `DependentsPage` | List and create a dependent. Create goes straight to the test. |
| `/dependents/[id]` | `DependentDetailPage` | One dependent: scores, pathways, steps, opportunities. |
| `/dependents/[id]/test` | `DependentTestPage` | 3-question test, score, pick a pathway kind. |
| `/pathway?id=` | `PathwayPage` | Worker pathways. `id` selects one. Add form posts a career goal and runs transforms. |
| `/dependent-pathways?id=` | `DependentPathwaysPage` | Family pathways. Negative `id` is a local pin, not a server row. |
| `/counsellors` | `CounsellorListPage` | Searchable counsellor directory. |
| `/counsellors/[id]` | `CounsellorDetailPage` | Caseload. “Mark final” builds opportunities. |
| `/progress` | `ProgressPage` | Milestone summary. **Not in the sidebar.** Nothing else links here yet. |

Sidebar order is fixed in `src/components/WorkerShell.tsx`: Dashboard, Passport, Vacancies, Dependents, Worker pathway, Dependent pathways, Counsellors.

## Domain model (entities this app calls)

All paths are under `/api/v1/vulcan`.

| Entity | Id field | Written by this app |
| --- | --- | --- |
| `worker` | `worker_id` | read |
| `skill_passport` | `skill_passport_id` | read from `GET /worker-career` |
| `experience` | `experience_id` | read. Raw table. |
| `qualification` | `qualification_id` | read. Raw table. |
| `nsqf_qualification` | `nsqf_qualification_id` | worker catalog is `GET /worker-nsqf-roles?worker_id=` |
| `career_goal` | `career_goal_id` | read from `GET /worker-career`. Not posted by this app. |
| `skill_gap` | `skill_gap_id` | read from `GET /worker-career` |
| `worker_pathway` | `worker_pathway_id` | `POST /worker-pathway`. Id comes from that response. |
| `worker_pathway_step` | `worker_pathway_step_id` | returned with the pathway and on `GET /worker-career` |
| `worker_opportunity` | `worker_opportunity_id` | `POST /worker-opportunity` with `{ worker_pathway_id }` |
| `worker_assessment` | `worker_assessment_id` | `POST /worker-assessment-score` with `{ worker_id, answers }` |
| `dependent` | `dependent_id` | POST name, gender, age, district, relationship, education, `worker_id` |
| `assessment` | `assessment_id` | replaced by `POST /dependent-assessment` |
| `assessment_result` | `assessment_result_id` | read. Created by the dependent assessment route. |
| `dependent_pathway` | `dependent_pathway_id` | created by `POST /dependent-assessment`. A different kind is `POST /dependent-pathway/choose`. |
| `dependent_pathway_step` | `dependent_pathway_step_id` | returned on the dependent assessment |
| `dependent_opportunity` | `dependent_opportunity_id` | `POST /dependent-opportunity` with `{ dependent_pathway_id }` |
| `counsellor` | `counsellor_id` | read. Caseload is `GET /counsellor-caseload?counsellor_id=`. |

Career goal values: `career_growth` | `better_job` | `career_change`.

Worker pathway kinds from those goals: `upskilling` | `direct_employment` | `transition`.

Dependent pathway kinds: `higher_education` | `employment` | `self_employment`.

Gap levels: `significant` | `moderate` | `zero`. On a catalog role, `pathway_use` maps to them in `ROLE_PATHWAY_USE`: significant → `transition`, moderate → `upskilling`, zero → `direct_employment` (also treated as `employment` when picking a career goal). `skillGapForRole` uses the role’s `pathway_use`, not a comparison against the worker’s current NSQF level.

Pathway status: `initial` → `final`. Opportunities are only built for `final`.

Labels for goals, kinds, levels, and status go through `src/lib/career-copy.ts`. Do not hardcode English in a screen.

### No invented pathway ids

The labour app does not mint a negative `worker_pathway_id` or `dependent_pathway_id`, and it does not pin a draft pathway in `localStorage`. Use the id returned by `POST /worker-pathway`, or the dependent pathway row with `chosen: true`.

## Per-person career routes

Do not call `POST /entities/transform/...` from this app. Those jobs rebuild every person. Each route below takes one id and returns that person's rows. List endpoints stay for the counsellor directory, experience, qualifications, and other raw tables.

| Screen | Call |
| --- | --- |
| Sign in | `GET /worker-by-phone?phone=` |
| Worker test | `POST /worker-assessment-score` `{ worker_id, answers }` |
| Role catalog | `GET /worker-nsqf-roles?worker_id=` |
| Add a pathway | `POST /worker-pathway` `{ worker_id, goal, nsqf_qualification_id? }` |
| Home, passport, gap, pathway | `GET /worker-career?worker_id=` |
| Dependent test | `POST /dependent-assessment` `{ dependent_id, answers }` |
| Keep a different dependent pathway | `POST /dependent-pathway/choose` `{ dependent_id, pathway_kind }` |
| Counsellor caseload | `GET /counsellor-caseload?counsellor_id=` |
| Mark final | `POST /worker-opportunity` or `POST /dependent-opportunity` |

`answers` is three option indexes joined by `|`. The third answer chooses the recommendation: `2` higher education, `0` self employment, anything else employment. `data[0]` of the worker score is the result row (`recommended_pathway`, `creative`, `analytical`, `enterprise`, `worker_assessment_result_id`). Call it before building a pathway.

`goal` is `career_growth`, `better_job`, or `career_change`. Copy `nsqf_qualification_id` from the roles response for the card the worker tapped. Omit it only when the worker picked a goal and not a role. `data[0]` is the new pathway plus a `steps` array.

`GET /worker-career` `data[0]` contains `worker`, `passport`, `goals`, `gaps`, `pathways`, `steps`, and `assessment_result`.

`GET /worker-nsqf-roles` returns packs whose `related_skill` equals the worker's skill. `matches_recommendation` is true when `pathway_use` equals the test's `recommended_pathway`. Direct-employment packs come first. Dependent packs are not returned for a worker.

Enrol on a pathway is a local confirmation. It is not an API call. The counsellor finalise call creates the opportunity. Calling it again returns the same opportunity.

## User flows

### Sign in

```
/  →  /login phone  →  cookie pending  →  OTP 123456
   →  cookie session  →  /dashboard
   →  findWorkerByPhone(session phone)
```

### Worker career

```
/vacancies
  no stored answers and no assessment result?
    → 3 questions → POST /worker-assessment-score
  → GET /worker-nsqf-roles?worker_id=
  → Add pathway:
       POST /worker-pathway { worker_id, goal, nsqf_qualification_id }
       go to /pathway?id=<worker_pathway_id from data[0]>
```

`/pathway` can also add a goal from a `<select>` of the three career goals, without a role id. Home, gap, and pathway read `GET /worker-career`. Enrol is still a local confirmation modal.

### Dependents

```
/dependents  →  POST /dependent  →  /dependents/:id/test
  → POST /dependent-assessment { dependent_id, answers }
  → open /dependent-pathways?id=<row with chosen: true>
  → a different kind:
       POST /dependent-pathway/choose { dependent_id, pathway_kind }
       open /dependent-pathways?id=<returned dependent_pathway_id>
```

Screens list the newest three `dependent_pathway` rows for that dependent. A later test appends another set. `keptDependentPathway` prefers a `chosen` row, then the pathway whose `pathway_kind` equals `recommended_pathway`.

### Counsellor finalises

`/counsellors/:id` loads `GET /counsellor-caseload?counsellor_id=`. Each row has `person`: `worker` or `dependent`. Mark final:

- worker: `POST /worker-opportunity` `{ worker_pathway_id }`
- dependent: `POST /dependent-opportunity` `{ dependent_pathway_id }`

## Browser-only state

| localStorage key | What |
| --- | --- |
| `vridhi-locale` | `hi` \| `en` \| `te` |
| `vridhi-theme` | `light` \| `dark` |

Pathway choices are stored by the career routes, not in the browser.

## File map

```
src/app/layout.tsx                 fonts, theme boot script, AppProviders
src/app/(public)/                  /, /login, /roles, /verify
src/app/(work)/                    authenticated screens + WorkerShell
src/app/api/auth/                  login, verify, session, logout
src/components/*Page.tsx           screen logic (client)
src/components/WorkerShell.tsx     nav
src/components/SiteHeader.tsx      brand, theme, language, login on home
src/components/ui.tsx              PrimaryButton, SecondaryButton
src/lib/vridhi-api.ts              types and the per-person Vulcan client
src/lib/session.ts                 cookie names, dummy OTP, cookie options
src/lib/use-session.ts             client session hook
src/lib/phone.ts                   phoneKey / formatPhone
src/lib/career-copy.ts             enum → translated label
src/lib/i18n/                      dictionaries + LanguageProvider
src/lib/theme/                     ThemeProvider
```

## Conventions when changing this app

- New user-facing string: add the key to **all three** dictionaries in `dictionaries.ts`, then read it with `useLanguage().t`.
- New work screen: add a page under `src/app/(work)`, a client component, a `useSession` gate that `router.replace("/login")` unless `status === "in"`, and a `MODULES` entry in `WorkerShell` if it belongs in the nav. Resolve the worker with `findWorkerByPhone` — there is no worker id in the session.
- New Vulcan entity: add a type, a `toX` parser, and a list/write function in `vridhi-api.ts`. Keep parsing tolerant. Do not call `fetch` to Vulcan from a component.
- Do not call `POST /entities/transform/...`. Use the per-person career routes. Their `data[0]` is the row to show. Do not invent an id.
- Counsellor caseload comes from `GET /counsellor-caseload?counsellor_id=`, not from the first page of every pathway.
- The public API token is visible in the client bundle. Do not add a second secret the same way.
- Sibling repos (`vriddhi-backend`, `vridhi-admin`) are separate git repos next to this folder. Changing a Vulcan path here requires the backend to already expose it. Admin module keys (`pathway`, `pathway_step`, `opportunity`) are not the same paths this app uses (`worker_pathway`, `dependent_pathway`, `worker_opportunity`, …).
