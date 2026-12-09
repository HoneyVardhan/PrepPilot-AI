# PrepPilot AI

**AI-Driven Placement Preparation Platform** built with Next.js App Router, TypeScript, Tailwind CSS, Supabase, Google Gemini, Recharts, and Judge0.

## Overview

PrepPilot AI unifies campus placement preparation into one structured workspace:

- **Placement Readiness Dashboard**: Transparent weighted score (`25% Resume + 30% Coding + 25% Interview + 20% Study`) computed strictly from recorded user activity.
- **AI Resume Analyzer**: Secure PDF upload, text extraction (`unpdf`), role-targeted semantic analysis via Gemini, indicative compatibility scoring, and history tracking.
- **AI Mock Interviews**: Configurable technical, HR, behavioral, and company-style interviews with per-question rubric evaluation and session summaries.
- **Python Coding Practice**: Curated DSA problems across 8 topics with isolated execution and test-case verification via Judge0.
- **AI Study Planner**: Week-by-week preparation plans with editable tasks, categories, time estimates, deadlines, and completion tracking.
- **AI Career Mentor**: Persistent conversational mentoring grounded in the student's profile and recent activity.
- **Progress Analytics**: Recharts visualizations backed strictly by recorded database events.
- **Admin Console**: Server-authorized console for user role management, company profiles, interview question bank, coding problems, and audit logs.

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Radix UI, Lucide Icons, Recharts, Sonner
- **Backend & Auth**: Next.js Route Handlers, `src/proxy.ts`, Supabase PostgreSQL + Auth + Storage (with Row Level Security)
- **AI**: Google Gemini API (`@google/genai`) with Zod structured JSON validation
- **Code Execution**: Judge0 API (Python 3)

## Local Setup

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Configure environment variables**:

   Copy `.env.example` to `.env.local` and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

3. **Set up Supabase database & storage**:

   Run the SQL migrations in order inside your Supabase SQL Editor (or via `supabase db push`):

   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_rls_and_storage.sql`
   3. `supabase/migrations/003_seed_data.sql`

   In Supabase Auth settings, add `http://localhost:3000/auth/callback` (and your production URL) to Redirect URLs.

4. **Promote your first admin user (optional)**:

   Sign up normally via `/signup`, then promote that account in the Supabase SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'admin@example.com';
   ```

5. **Run the development server**:

   ```bash
   npm run dev
   ```

## Quality Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Vercel Deployment

1. Push this repository to GitHub (never commit `.env.local`).
2. Import the repository in [Vercel](https://vercel.com).
3. Add all variables from `.env.example` in **Project Settings → Environment Variables**.
4. Add `https://your-vercel-domain.vercel.app/auth/callback` to Supabase Auth Redirect URLs.
5. Deploy.
