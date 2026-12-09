import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-8">
        <div className="border-b border-line pb-6">
          <p className="font-mono text-xs uppercase tracking-wider text-accent">Legal</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Privacy Policy</h1>
          <p className="mt-1 text-xs text-ink-muted">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
          <h2 className="text-base font-semibold text-ink">1. Information We Collect</h2>
          <p>
            PrepPilot AI stores the account details you provide during registration (name, email, academic details, target role), uploaded PDF resumes, mock interview responses, Python coding submissions, study tasks, and AI mentor conversation history.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
          <h2 className="text-base font-semibold text-ink">2. How Data Is Used</h2>
          <p>
            Your data is used solely to deliver personalized placement preparation feedback, compute your readiness analytics, and persist your study schedule. Resume text and interview answers are sent securely from our server to Google Gemini exclusively to generate your structured feedback.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
          <h2 className="text-base font-semibold text-ink">3. Isolation & Security</h2>
          <p>
            All personal records are protected with Supabase Row Level Security (RLS) and private storage access rules. Other students cannot view your uploaded resumes, interview sessions, or submissions.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
          <h2 className="text-base font-semibold text-ink">4. Data Retention & Deletion</h2>
          <p>
            You can update your profile details or delete study tasks at any time within your workspace. Deleting your account removes associated profile and preparation records via cascading database rules.
          </p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
