import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default function TermsOfServicePage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-8">
        <div className="border-b border-line pb-6">
          <p className="font-mono text-xs uppercase tracking-wider text-accent">Legal</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Terms of Service</h1>
          <p className="mt-1 text-xs text-ink-muted">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
          <h2 className="text-base font-semibold text-ink">1. Educational Preparation Purpose</h2>
          <p>
            PrepPilot AI is an educational placement preparation tool. Resume compatibility scores, AI-generated interview questions, and readiness scores are indicative training aids and do not represent official hiring decisions or proprietary company ATS scores.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
          <h2 className="text-base font-semibold text-ink">2. Acceptable Use</h2>
          <p>
            You agree not to submit malicious code designed to abuse sandboxed code execution limits, attempt unauthorized access to other users&apos; records, or automate high-volume requests against AI endpoints.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-ink-secondary">
          <h2 className="text-base font-semibold text-ink">3. Account Responsibility</h2>
          <p>
            You are responsible for keeping your login credentials confidential and ensuring any resume or document you upload belongs to you or is authorized for evaluation.
          </p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
