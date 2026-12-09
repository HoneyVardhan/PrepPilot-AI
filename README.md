# PrepPilot AI

**AI-Driven Campus Placement Preparation Platform**

PrepPilot AI unifies resume review, mock interviewing, coding practice, structured study planning, career mentoring, and measurable readiness analytics inside one workspace—built for engineering students and early-career candidates preparing for technical placements.

**Live Application:** [https://preppilot-ai-amber.vercel.app](https://preppilot-ai-amber.vercel.app)  
**GitHub Repository:** [https://github.com/HoneyVardhan/PrepPilot-AI](https://github.com/HoneyVardhan/PrepPilot-AI)

---

## The Problem & Solution

Students preparing for campus placements typically juggle disconnected tools: static resume checkers, isolated coding problem sheets, ad-hoc notes, and generic chatbots that lack context on their progress. Because nothing shares state, candidates struggle to answer three practical questions: *How prepared am I? What progress have I made? What should I work on next?*

PrepPilot AI brings these workflows together under a single data-backed model:

- **Transparent Placement Readiness Score:** Computed strictly from recorded user activity using weighted signals (`25%` Resume Quality + `30%` Coding Performance + `25%` Interview Performance + `20%` Study Consistency). New accounts start at `0` with an onboarding baseline rather than inflated scores.
- **Closed-Loop Feedback:** Resume skill gaps, interview scores, solved problems, and study tasks persist in Supabase PostgreSQL and inform recommendations across the dashboard and AI Career Mentor.

---

## Implemented Features

### 1. AI Resume Analyzer (`/resume`)
- Upload text-based PDF resumes (validated client- and server-side for `%PDF-` magic bytes and `<= 5 MB` size) and extract content using `unpdf`.
- Stores uploaded PDFs in a private Supabase Storage bucket scoped to the authenticated user's folder (`user_id/`).
- Uses Google Gemini with Zod-validated structured JSON output to extract technical skills, soft skills, education, experience, and projects.
- Computes an **indicative ATS compatibility score** (`0–100`) across 5 sub-metrics (*Formatting, Skills Match, Impact, Clarity, Completeness*), highlights formatting issues and missing information, and generates prioritized recommendations and **role-specific skill-gap analysis**.

### 2. AI Mock Interviews (`/interviews`)
- Configure sessions by target company style, job role, interview category (`Technical`, `HR`, `Behavioral`, `Company-Specific`), difficulty (`Easy`, `Medium`, `Hard`), and question count (`2–6`).
- Combines curated bank questions with AI-generated practice questions (explicitly labeled as educational practice prompts, not official company questions).
- Evaluates written answers one question at a time across 5 rubric criteria (*Relevance, Technical Correctness, Clarity, Completeness, Problem Solving*), providing strengths, improvement areas, a model example response, and a full session summary.

### 3. Python Coding Practice (`/coding`)
- Includes 10 seeded Python DSA problems covering all 8 core topics (*Arrays, Strings, Searching, Sorting, Recursion, Linked Lists, Trees, Dynamic Programming*) with search, difficulty, and topic filters, starter templates, constraints, sample I/O, and submission history.
- Built around an isolated **Judge0 API** execution client (`src/lib/judge0/client.ts`) with resource/timeout limits so user code is never executed directly on the Next.js server.
- **Current status:** Judge0 API credentials are not configured yet in this deployment; the module displays a clear configuration state and `/api/coding/execute` returns HTTP `503` (`JUDGE0_NOT_CONFIGURED`) rather than simulating execution results.

### 4. Personalized AI Study Planner (`/planner`)
- Generates week-by-week preparation plans tailored to target company style, role, duration (`1–12` weeks), current skill level, and daily hours.
- Full task lifecycle management persisted in PostgreSQL: toggle completion, add custom tasks, edit task details/deadlines/estimated minutes, filter by week or category, and delete tasks with confirmation dialogs.

### 5. AI Career Mentor (`/mentor`)
- Persistent multi-thread conversational mentoring powered server-side by Google Gemini.
- Automatically incorporates the student's profile (`target_role`, `degree`, `branch`, `experience_level`, `preferred_companies`) and recent recorded metrics (resume score, skill gaps, coding count, interview average), returning structured action items and follow-up prompts.

### 6. Dashboard, Progress Analytics & Admin Console (`/dashboard`, `/analytics`, `/admin`, `/settings`)
- **Overview Dashboard:** Displays readiness breakdown, KPI summaries, 7-day recorded activity chart, prioritized next actions, upcoming study tasks, and recent activity feed.
- **Progress Analytics:** Recharts visualizations for resume score progression, mock interview scores, coding problems solved by difficulty and topic, study completion by category, and 7-day activity volume—with honest empty states when activity has not yet been recorded.
- **Profile & Settings:** Update academic metadata, target role, preferred companies, and dark/light theme preference without any client-accessible role fields.
- **Admin Console:** Server-authorized console (`profiles.role === 'admin'`) for managing users, company profiles, interview question bank items, coding problems, and viewing `admin_audit_logs`.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Framework** | Next.js `16.5.1` (App Router, Cache Components, Partial Prefetching, `src/proxy.ts`), React `19.3.1`, TypeScript `5` |
| **Styling & UI** | Tailwind CSS `4.3.3`, Radix UI (`Dialog`, `Tabs`, `Slot`), Lucide Icons, Sonner, Recharts `3.11.3` |
| **Database & Auth** | Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`), Supabase Storage, Row Level Security (RLS) |
| **AI & Validation** | Google Gemini API (`@google/genai`), Zod `4.6.7`, `unpdf` `3.0.0` |
| **Code Execution** | Judge0 API client (Python 3 — awaiting provider credentials) |
| **Deployment** | GitHub & Vercel |

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["Browser Client (Next.js App Router + React 19)"]
    Proxy["Next.js Proxy (src/proxy.ts Auth Guard)"]
    Pages["Server Components (AuthenticatedPage + await io)"]
    API["Next.js Route Handlers (src/app/api/*)"]
    SupaAuth["Supabase Auth & Storage (Private Resumes Bucket)"]
    SupaDB["Supabase PostgreSQL (16 Tables + RLS + Triggers)"]
    Gemini["Google Gemini API (@google/genai + Zod)"]
    Judge0["Judge0 API (Optional / Unconfigured)"]

    Browser --> Proxy
    Proxy --> Pages
    Browser --> API
    Pages --> SupaAuth
    Pages --> SupaDB
    API --> SupaAuth
    API --> SupaDB
    API --> Gemini
    API -.-> Judge0
```

- **Server-Side Isolation:** Sensitive keys (`SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, Judge0 credentials) are read strictly inside server modules and Next.js Route Handlers—never exposed to browser bundles.
- **Database Security:** Row Level Security (`002_rls_and_storage.sql`) restricts all student records (`resumes`, `resume_analyses`, `interview_sessions`, `coding_submissions`, `study_plans`, `study_tasks`, `mentor_conversations`, `user_progress`) to `auth.uid() = user_id`, while a `BEFORE UPDATE` trigger (`prevent_role_escalation`) prevents ordinary users from modifying their `role`.

---

## Project Structure

```text
PrepPilot-AI/
├── next.config.ts
├── .env.example
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql      # Normalized tables, indexes, triggers
│       ├── 002_rls_and_storage.sql     # RLS policies & private 'resumes' bucket
│       └── 003_seed_data.sql           # Companies, 10 Python problems, interview bank
└── src/
    ├── proxy.ts                        # Session refresh & protected route redirects
    ├── config/navigation.ts            # Roles, interview categories, topics
    ├── types/database.ts               # Domain TypeScript interfaces
    ├── services/dashboard.ts           # Readiness calculation & dashboard aggregation
    ├── lib/
    │   ├── env.ts                      # Feature-level environment validation
    │   ├── rate-limit.ts               # Sliding-window API rate limiter
    │   ├── utils.ts                    # Score formulas, date helpers, cn()
    │   ├── ai/gemini.ts                # Centralized Gemini service + Zod schemas
    │   ├── judge0/client.ts            # Judge0 Python runner client
    │   ├── resume/pdf.ts               # PDF magic-byte validation & text extraction
    │   ├── supabase/                   # Browser, server, and service-role clients
    │   └── validation/schemas.ts       # API payload Zod schemas
    ├── components/
    │   ├── ui/                         # Reusable UI primitives
    │   ├── layout/                     # AppShell, AuthenticatedPage, headers/footers
    │   ├── dashboard/                  # Dashboard UI & readiness breakdown
    │   ├── resume/                     # Resume uploader & analysis viewer
    │   ├── interviews/                 # Interview setup & rubric evaluation UI
    │   ├── coding/                     # Problem list, Python editor, test results
    │   ├── planner/                    # Study plan generator & task manager
    │   ├── mentor/                     # AI Career Mentor chat workspace
    │   ├── analytics/                  # Recharts progress visualizations
    │   ├── settings/                   # Student profile & theme settings
    │   └── admin/                      # Admin console tabs
    └── app/
        ├── page.tsx                    # Public landing page
        ├── (auth)/                     # login, signup, forgot-password, reset-password
        ├── auth/callback/route.ts      # Supabase PKCE/email auth callback
        ├── dashboard/                  # Authenticated student routes...
        ├── resume/
        ├── interviews/
        ├── coding/
        ├── planner/
        ├── mentor/
        ├── analytics/
        ├── settings/
        ├── admin/
        ├── privacy/ & terms/           # Legal pages
        └── api/                        # Server-side REST endpoints + /api/health
```

---

## Local Installation & Development

### Prerequisites
- Node.js `>= 20` and `npm`
- A [Supabase](https://supabase.com) project
- A [Google Gemini API](https://aistudio.google.com) key

### Setup Steps

1. **Clone the repository and install dependencies:**

   ```bash
   git clone https://github.com/HoneyVardhan/PrepPilot-AI.git
   cd PrepPilot-AI
   npm install
   ```

2. **Initialize the Supabase database:**

   Open the **Supabase SQL Editor** in your project and execute the migrations in order:
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_rls_and_storage.sql`
   3. `supabase/migrations/003_seed_data.sql`

3. **Configure Supabase Auth Redirect URLs:**

   In **Supabase Dashboard → Authentication → URL Configuration**, add:
   - `http://localhost:3000/auth/callback`

4. **Create `.env.local`:**

   Copy `.env.example` to `.env.local` and populate your credentials (never commit `.env.local`).

5. **Run the development server:**

   ```bash
   npm run dev
   ```

   Visit `http://localhost:3000`.

6. **Run type, lint, and production build checks:**

   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

---

## Environment Variables

Configure these variables in `.env.local` for local development and in Vercel Project Settings for production. **Never commit real values or expose secret keys via `NEXT_PUBLIC_` prefixes.**

| Variable Name | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Client & Server | Supabase publishable key (also supports legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| `SUPABASE_SECRET_KEY` | Server only | Privileged Supabase secret key (also supports legacy `SUPABASE_SERVICE_ROLE_KEY`) |
| `GEMINI_API_KEY` | Server only | Google Gemini API key for resume, interview, planner, and mentor requests |
| `GEMINI_MODEL` | Server only | Gemini model identifier (e.g., `gemini-3.5-flash-lite`) |
| `JUDGE0_API_URL` | Server only (Optional) | Judge0 API base URL for Python code execution |
| `JUDGE0_API_KEY` | Server only (Optional) | Judge0 / RapidAPI key (also supports `JUDGE0_RAPIDAPI_KEY`) |
| `JUDGE0_API_HOST` | Server only (Optional) | RapidAPI host header if required (also supports `JUDGE0_RAPIDAPI_HOST`) |
| `JUDGE0_AUTH_TOKEN` | Server only (Optional) | Auth token for self-hosted Judge0 instances |
| `JUDGE0_PYTHON_LANGUAGE_ID` | Server only (Optional) | Judge0 language ID for Python 3 (default `71`) |

---

## Deployment Instructions (Vercel)

1. Push the repository to GitHub (`main` branch).
2. Import the repository into [Vercel](https://vercel.com) (Framework Preset: **Next.js**, Build Command: `next build`, Output Directory: default).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, and `GEMINI_MODEL` under **Project Settings → Environment Variables** for **Production** (and **Preview** if desired).
4. Deploy to production.
5. In **Supabase Dashboard → Authentication → URL Configuration**, set:
   - **Site URL:** `https://your-vercel-domain.vercel.app`
   - **Redirect URLs:** `https://your-vercel-domain.vercel.app/auth/callback` and `https://your-vercel-domain.vercel.app/**`
6. Verify `/api/health` returns `200 OK` with expected integration statuses.

---

## Screenshots

> *Placeholder section — add captured UI screenshots under `docs/screenshots/` and update the paths below once finalized.*

| View | Placeholder |
|---|---|
| Landing Page | `docs/screenshots/landing-placeholder.png` *(Pending capture)* |
| Placement Readiness Dashboard | `docs/screenshots/dashboard-placeholder.png` *(Pending capture)* |
| AI Resume Analyzer | `docs/screenshots/resume-analyzer-placeholder.png` *(Pending capture)* |
| Mock Interview Evaluation | `docs/screenshots/mock-interview-placeholder.png` *(Pending capture)* |
| Python Coding Practice | `docs/screenshots/coding-practice-placeholder.png` *(Pending capture)* |

---

## Security Notes & Current Limitations

- **Row Level Security & Role Protection:** All user tables enforce owner-scoped RLS (`auth.uid() = user_id`), and `prevent_role_escalation()` rejects client attempts to elevate `profiles.role` to `'admin'`. Admin promotion must be performed manually via Supabase SQL Editor (`update public.profiles set role = 'admin' where email = '...';`) or by an existing admin in `/admin`.
- **Rate Limiting:** AI and execution endpoints use an in-memory sliding-window rate limiter (`src/lib/rate-limit.ts`). In multi-instance serverless environments, rate-limit counters are per-instance; migrating this store to Redis/Upstash is recommended for strict global enforcement.
- **Judge0 Execution Status:** Remote Python code execution requires Judge0 provider credentials (`JUDGE0_API_URL` and key/token). Without them, `/coding` displays the problem catalog and starter templates while execution endpoints return `503 JUDGE0_NOT_CONFIGURED`.
- **Indicative Assessments:** Resume ATS scores and AI-generated interview questions are educational preparation aids, not official scores or proprietary questions from any employer.
- **Local Node.js v25 Compatibility:** `next.config.ts` enables `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` when `VERCEL` is unset to support local Turbopack builds on Node.js `>= 24.13.1`; Vercel builds ignore this override.

---

## Future Improvements

- Provision Judge0 CE credentials (or a dedicated sandbox runner) for live Python and multi-language (C++, Java, JavaScript) code execution.
- Replace the in-memory rate limiter with distributed Redis/Upstash rate limiting.
- Add automated unit and Playwright E2E tests in CI (GitHub Actions).
- Support resume PDF side-by-side preview and version diffing across multiple uploads.
- Add downloadable study plan exports (ICS / Markdown).

---

## Author

**HoneyVardhan**  
- GitHub: [https://github.com/HoneyVardhan](https://github.com/HoneyVardhan)  
- Project Repository: [https://github.com/HoneyVardhan/PrepPilot-AI](https://github.com/HoneyVardhan/PrepPilot-AI)  
- Live Deployment: [https://preppilot-ai-amber.vercel.app](https://preppilot-ai-amber.vercel.app)
