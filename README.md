# PrepPilot AI

**AI-Driven Placement Preparation Platform**

PrepPilot AI is a full-stack placement preparation workspace built for engineering students and early-career candidates. It brings resume analysis, mock interviews, Python coding practice, structured study planning, AI mentoring, and measurable readiness tracking together in one cohesive application—replacing fragmented spreadsheets, disconnected prep sites, and context-free chatbots.

- **Live Application:** [https://preppilot-ai-amber.vercel.app](https://preppilot-ai-amber.vercel.app)
- **GitHub Repository:** [https://github.com/HoneyVardhan/PrepPilot-AI](https://github.com/HoneyVardhan/PrepPilot-AI)

---

## Problem Statement & Objectives

### The Problem
Students preparing for campus placements typically scatter their preparation across separate platforms for resume reviews, DSA problem sheets, technical and HR mock interviews, study schedules, and career advice. Because these tools do not share context, candidates struggle to assess their true placement readiness or identify which skill gaps matter most.

### Project Objectives
- **Centralize placement workflows** into a single authenticated workspace with persistent user history.
- **Measure readiness transparently** using actual recorded activity instead of arbitrary or inflated defaults.
- **Provide structured, actionable AI feedback** across resumes, interview responses, study schedules, and career planning via server-side Gemini integration.
- **Isolate user data securely** using PostgreSQL Row Level Security (RLS), private storage buckets, and server-only API credentials.

---

## Key Implemented Features

### 1. AI-Powered Resume Analysis & Indicative ATS Scoring (`/resume`)
- Validates text-based PDF uploads (`%PDF-` magic header check and `<= 5 MB` limit) and extracts text server-side via `unpdf`.
- Stores PDFs inside a private Supabase Storage bucket scoped to `user_id/`.
- Analyzes resumes against a selected target role using Google Gemini with Zod-validated structured JSON responses, returning an **indicative ATS compatibility score** (`0–100`) and 5 sub-scores (*Formatting, Skills Match, Impact, Clarity, Completeness*).

### 2. Skill Extraction & Role-Specific Skill-Gap Analysis (`/resume`)
- Automatically extracts technical skills, soft skills, education, work experience, and projects from uploaded resumes.
- Identifies missing sections, formatting issues, strengths, weaknesses, prioritized recommendations (`high`, `medium`, `low`), and role-specific skill gaps with full version history.

### 3. AI Mock Interviews (`/interviews`)
- Configurable practice sessions by target company style, job role, interview category (`Technical`, `HR`, `Behavioral`, `Company-Specific`), difficulty (`Easy`, `Medium`, `Hard`), and question count (`2–6`).
- Blends curated interview bank prompts with AI-generated practice questions (explicitly marked as educational practice prompts, not official company questions).
- Evaluates written responses across 5 criteria (*Relevance, Technical Correctness, Clarity, Completeness, Problem Solving*) and produces strengths, improvement areas, example answers, and session summaries.

### 4. Coding Practice Interface (`/coding`)
- Provides 10 seeded Python DSA problems across 8 core topics (*Arrays, Strings, Searching, Sorting, Recursion, Linked Lists, Trees, Dynamic Programming*) with search, difficulty, and topic filters, starter code, constraints, sample I/O, and submission history.
- Integrates with a remote **Judge0 API** execution client (`src/lib/judge0/client.ts`) designed with CPU, wall-time, and memory limits so submitted code is never executed directly on the Next.js server.
- **Important distinction:** The coding practice interface and Judge0 client are fully implemented, while live Judge0 credentials are **not configured yet** in this deployment. Until credentials are provided, the module displays a configuration notice and `/api/coding/execute` returns HTTP `503` (`JUDGE0_NOT_CONFIGURED`) rather than simulating execution results.

### 5. Personalized Study Planner (`/planner`)
- Generates week-by-week preparation schedules based on target company style, target role, available weeks (`1–12`), current skill level (`Beginner`, `Intermediate`, `Advanced`), and daily study hours.
- Supports full task persistence and management: toggling completion, creating custom tasks, editing titles/categories/deadlines/minutes, filtering by week or category, and deleting tasks with confirmation dialogs.

### 6. AI Career Mentor (`/mentor`)
- Persistent multi-conversation chat interface backed server-side by Google Gemini.
- Grounds guidance in the student's profile (`target_role`, `degree`, `branch`, `experience_level`, `preferred_companies`) and recent recorded activity (resume score, skill gaps, coding progress, interview averages), returning structured action items and follow-up prompts.

### 7. Dashboard, Progress Tracking & Admin Console (`/dashboard`, `/analytics`, `/admin`, `/settings`)
- **Placement Readiness Score:** Calculated transparently from recorded activity (`25%` Resume Quality + `30%` Coding Performance + `25%` Interview Performance + `20%` Study Consistency). New accounts start at `0` with a clear onboarding baseline.
- **Progress Analytics:** Recharts visualizations for resume score trends, interview scores, coding coverage by difficulty/topic, study completion by category, and 7-day activity volume.
- **Profile & Settings:** Update academic details, target role, preferred companies, and dark/light theme preferences.
- **Admin Console:** Server-authorized administration (`profiles.role === 'admin'`) for managing user roles, company profiles, interview bank questions, coding problems, and `admin_audit_logs`.

---

## Technology Stack

| Category | Stack |
|---|---|
| **Frontend & Framework** | Next.js `16.5.1` (App Router, Cache Components, Partial Prefetching, `src/proxy.ts`), React `19.3.1`, TypeScript `5` |
| **Styling & Components** | Tailwind CSS `4.3.3`, Radix UI (`Dialog`, `Tabs`, `Select`, `Slot`), Lucide Icons, Sonner, Recharts `3.11.3` |
| **Backend & Database** | Next.js Route Handlers, Supabase PostgreSQL, Supabase Authentication (`@supabase/ssr`), Supabase Storage, Row Level Security |
| **AI & Validation** | Google Gemini API (`@google/genai`), Zod `4.6.7`, `unpdf` `3.0.0` |
| **Code Execution Client** | Judge0 API integration (Python 3 — awaiting provider credentials) |
| **Deployment** | GitHub & Vercel |

---

## Architecture Overview

```mermaid
flowchart LR
    Client["Browser Client (Next.js App Router + React 19)"]
    Proxy["Next.js Proxy (src/proxy.ts Auth Guard)"]
    ServerPages["Server Components (AuthenticatedPage + await io)"]
    RouteHandlers["Next.js Route Handlers (src/app/api/*)"]
    SupaAuth["Supabase Auth & Storage (Private resumes bucket)"]
    SupaDB["Supabase PostgreSQL (16 Tables + RLS + Triggers)"]
    Gemini["Google Gemini API (@google/genai + Zod)"]
    Judge0["Judge0 API (Not Configured Yet)"]

    Client --> Proxy
    Proxy --> ServerPages
    Client --> RouteHandlers
    ServerPages --> SupaAuth
    ServerPages --> SupaDB
    RouteHandlers --> SupaAuth
    RouteHandlers --> SupaDB
    RouteHandlers --> Gemini
    RouteHandlers -.-> Judge0
```

- **Auth & Rendering:** `src/proxy.ts` refreshes Supabase sessions and redirects unauthenticated requests away from protected workspace routes (`/dashboard`, `/resume`, `/interviews`, `/coding`, `/planner`, `/mentor`, `/analytics`, `/settings`, `/admin`). `AuthenticatedPage` pairs a deterministic `<Suspense>` skeleton with `await io()` so dynamic auth and date-window reads execute per request under Next.js 16 Cache Components.
- **Server-Side AI & Validation:** All Gemini requests execute exclusively inside server-side route handlers with sliding-window rate limiting (`src/lib/rate-limit.ts`), structured JSON output, and Zod schema validation.

---

## Application Screenshots

### Authentication & User Access

#### Login
Clean authentication entry point powered by Supabase Auth with email/password login, password recovery, and account registration links.

![Login](public/screenshots/login.png)

---

### Application Dashboard

#### Dashboard
Central placement readiness overview displaying the weighted readiness score breakdown (`25%` Resume, `30%` Coding, `25%` Interview, `20%` Study), module KPIs, 7-day activity trend, and prioritized next actions.

![Dashboard](public/screenshots/dashboard.png)

---

### Core Features

#### Resume Analysis
PDF resume uploader and semantic analyzer displaying indicative ATS compatibility scores, category sub-scores, extracted sections, and role-targeted improvement recommendations.

![Resume Analysis](public/screenshots/resume-analysis.png)

#### Mock Interview
Configurable mock interview studio supporting target company styles, categories (`Technical`, `HR`, `Behavioral`, `Company-Specific`), difficulty levels, and session history tracking.

![Mock Interview](public/screenshots/mock-interview.png)

#### AI Mentor
Persistent AI Career Mentor chat grounded in the student's profile, resume score, and preparation history, with structured action items and follow-up prompts.

![AI Mentor](public/screenshots/ai-mentor.png)

#### Study Planner
AI-generated week-by-week preparation roadmap with category filters, completion progress tracking, custom task creation, editing, and deadlines.

![Study Planner](public/screenshots/study-planner.png)

#### Coding Practice
Python DSA workspace featuring search and difficulty/topic filters, problem constraints, sample I/O, starter templates, and an explicit Judge0 configuration banner when remote execution credentials are absent.

![Coding Practice](public/screenshots/coding-practice.png)

---

## Project Structure

```text
PrepPilot-AI/
├── next.config.ts
├── .env.example
├── public/
│   └── screenshots/                    # Application screenshots
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql      # Normalized tables, indexes, triggers
│       ├── 002_rls_and_storage.sql     # RLS policies & private 'resumes' bucket
│       └── 003_seed_data.sql           # Seeded companies, 10 Python problems, interview bank
└── src/
    ├── proxy.ts                        # Session refresh & protected route redirects
    ├── config/navigation.ts            # Roles, interview categories, coding/study topics
    ├── types/database.ts               # Domain TypeScript interfaces
    ├── services/dashboard.ts           # Readiness score & dashboard data aggregation
    ├── lib/
    │   ├── env.ts                      # Environment availability checks
    │   ├── rate-limit.ts               # Sliding-window API rate limiter
    │   ├── utils.ts                    # Readiness calculation & formatting helpers
    │   ├── ai/gemini.ts                # Centralized Gemini client & Zod schemas
    │   ├── judge0/client.ts            # Judge0 Python execution client
    │   ├── resume/pdf.ts               # PDF magic-byte validation & unpdf extraction
    │   ├── supabase/                   # Browser, server, and service-role clients
    │   └── validation/schemas.ts       # Zod input validation schemas
    ├── components/
    │   ├── ui/                         # Reusable UI primitives
    │   ├── layout/                     # AppShell, AuthenticatedPage, headers/footers
    │   ├── dashboard/                  # Dashboard & readiness score components
    │   ├── resume/                     # Resume uploader & analysis breakdown
    │   ├── interviews/                 # Interview configuration & rubric feedback UI
    │   ├── coding/                     # Problem list, Python editor, submission history
    │   ├── planner/                    # Study plan generator & task CRUD UI
    │   ├── mentor/                     # AI Career Mentor chat UI
    │   ├── analytics/                  # Recharts progress visualizations
    │   ├── settings/                   # Student profile & theme settings
    │   └── admin/                      # Admin console tabs
    └── app/
        ├── page.tsx                    # Public landing page
        ├── (auth)/                     # login, signup, forgot-password, reset-password
        ├── auth/callback/route.ts      # Supabase auth callback handler
        ├── dashboard/                  # Student dashboard
        ├── resume/                     # AI Resume Analyzer
        ├── interviews/                 # AI Mock Interviews
        ├── coding/                     # Python Coding Practice
        ├── planner/                    # AI Study Planner
        ├── mentor/                     # AI Career Mentor
        ├── analytics/                  # Progress Analytics
        ├── settings/                   # Profile & Settings
        ├── admin/                      # Admin Console
        ├── privacy/ & terms/           # Legal pages
        └── api/                        # Server-side API routes & /api/health
```

---

## Installation & Local Setup

### Prerequisites
- Node.js `>= 20` and `npm`
- A [Supabase](https://supabase.com) project
- A [Google Gemini API](https://aistudio.google.com) key

### Steps

1. **Clone the repository and install dependencies:**

   ```bash
   git clone https://github.com/HoneyVardhan/PrepPilot-AI.git
   cd PrepPilot-AI
   npm install
   ```

2. **Apply Supabase SQL migrations:**

   In your Supabase Dashboard **SQL Editor**, run these scripts in order:
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_rls_and_storage.sql`
   3. `supabase/migrations/003_seed_data.sql`

3. **Configure Supabase Authentication URLs:**

   Under **Supabase Dashboard → Authentication → URL Configuration**, add:
   - `http://localhost:3000/auth/callback`

4. **Create `.env.local`:**

   Copy `.env.example` to `.env.local` and supply your own credentials (`.env.local` is ignored by Git).

5. **Start the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

6. **Run verification checks:**

   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

---

## Environment Variables

Configure these environment variable **names** in `.env.local` for local development and in Vercel Project Settings for production. Never commit real values or expose secret keys with `NEXT_PUBLIC_` prefixes.

| Variable Name | Scope | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Client & Server | Supabase publishable key (legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` also supported) |
| `SUPABASE_SECRET_KEY` | Server only | Privileged Supabase secret key (legacy `SUPABASE_SERVICE_ROLE_KEY` also supported) |
| `GEMINI_API_KEY` | Server only | Google Gemini API key |
| `GEMINI_MODEL` | Server only | Gemini model identifier |
| `JUDGE0_API_URL` | Server only (Optional) | Judge0 API base URL for Python execution |
| `JUDGE0_API_KEY` | Server only (Optional) | Judge0 / RapidAPI key (`JUDGE0_RAPIDAPI_KEY` also supported) |
| `JUDGE0_API_HOST` | Server only (Optional) | Judge0 / RapidAPI host header (`JUDGE0_RAPIDAPI_HOST` also supported) |
| `JUDGE0_AUTH_TOKEN` | Server only (Optional) | Auth token for self-hosted Judge0 instances |
| `JUDGE0_PYTHON_LANGUAGE_ID` | Server only (Optional) | Judge0 Python 3 language ID |

---

## Deployment Instructions (Vercel)

1. Push the repository to GitHub (`main` branch).
2. Import the repository in [Vercel](https://vercel.com) (Next.js preset, `next build` build command).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, and `GEMINI_MODEL` in **Project Settings → Environment Variables** for **Production** (and **Preview** if desired).
4. Deploy to production.
5. In **Supabase Dashboard → Authentication → URL Configuration**, set:
   - **Site URL:** `https://your-vercel-domain.vercel.app`
   - **Redirect URLs:** `https://your-vercel-domain.vercel.app/auth/callback` and `https://your-vercel-domain.vercel.app/**`
6. Check `GET /api/health` on the deployed domain to confirm integration readiness.

---

## Security Considerations

- **Row Level Security (RLS):** Enabled across all domain tables (`002_rls_and_storage.sql`), restricting user records to `auth.uid() = user_id` and isolating uploaded resumes in private storage folders (`user_id/`).
- **Privilege Escalation Prevention:** A database trigger (`prevent_role_escalation`) blocks non-admin users from altering `profiles.role`, and `/api/profile` explicitly excludes `role` from profile updates.
- **Server-Only Secrets:** `GEMINI_API_KEY`, `SUPABASE_SECRET_KEY`, and Judge0 credentials are accessed strictly in server-side routes and libraries.
- **Input & File Validation:** API payloads are validated with Zod (`src/lib/validation/schemas.ts`), and PDF uploads check MIME type, size (`<= 5 MB`), and `%PDF-` magic bytes before extraction.

---

## Current Limitations & Future Improvements

### Current Limitations
- **Judge0 Code Execution:** Judge0 API credentials are not configured yet. The `/coding` workspace supports browsing, filtering, writing Python solutions, and viewing submission history, while code execution returns a clear configuration notice (`503 JUDGE0_NOT_CONFIGURED`) until Judge0 credentials are added.
- **In-Memory Rate Limiting:** `src/lib/rate-limit.ts` tracks request windows per server instance; multi-instance production deployments should migrate this to a distributed store such as Redis/Upstash.
- **Indicative Scoring:** Resume ATS scores and AI-generated interview questions are educational preparation aids rather than official company ATS scores or leaked interview questions.

### Future Improvements
- Provision Judge0 credentials (or an isolated sandbox runner) to enable live Python execution and multi-language support (C++, Java, JavaScript).
- Move rate limiting to distributed Redis/Upstash storage.
- Add automated unit and end-to-end Playwright test suites in GitHub Actions CI.
- Add side-by-side PDF preview and resume version comparison.

---

## Author

**HoneyVardhan**  
- GitHub: [https://github.com/HoneyVardhan](https://github.com/HoneyVardhan)  
- Repository: [https://github.com/HoneyVardhan/PrepPilot-AI](https://github.com/HoneyVardhan/PrepPilot-AI)  
- Live Application: [https://preppilot-ai-amber.vercel.app](https://preppilot-ai-amber.vercel.app)
