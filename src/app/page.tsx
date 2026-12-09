import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarCheck2,
  CheckCircle2,
  Code2,
  FileSearch,
  LineChart,
  Lock,
  MessageSquareCode,
  Terminal,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const CORE_MODULES = [
  {
    icon: FileSearch,
    title: "AI Resume Analyzer",
    description:
      "Upload a PDF resume, extract structured sections, and receive an indicative role-compatibility score with skill-gap recommendations.",
  },
  {
    icon: MessageSquareCode,
    title: "AI Mock Interviews",
    description:
      "Practice technical, HR, behavioral, and role-focused interviews one question at a time with rubric-based evaluation.",
  },
  {
    icon: Code2,
    title: "Python Coding Practice",
    description:
      "Solve curated DSA problems across arrays, strings, trees, and dynamic programming with isolated Judge0 test-case execution.",
  },
  {
    icon: CalendarCheck2,
    title: "AI Study Planner",
    description:
      "Convert your target role, skill level, and daily hours into a week-by-week schedule with editable and trackable tasks.",
  },
  {
    icon: Bot,
    title: "AI Career Mentor",
    description:
      "Ask contextual career and preparation questions grounded in your profile, resume gaps, and recent practice history.",
  },
  {
    icon: LineChart,
    title: "Progress Analytics",
    description:
      "Inspect your readiness breakdown, coding pass rates, interview score trends, and study completion over time.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Set your placement target",
    description:
      "Configure your degree details, target engineering role, experience level, and preferred company styles.",
  },
  {
    step: "02",
    title: "Practice in focused sessions",
    description:
      "Analyze your resume, run Python solutions against hidden test cases, and complete evaluated mock interviews.",
  },
  {
    step: "03",
    title: "Track real readiness signals",
    description:
      "Monitor a transparent weighted score across resume quality (25%), coding (30%), interviews (25%), and study consistency (20%).",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-20">
          <div className="max-w-3xl">
            <Badge variant="outline" className="mb-5 font-mono text-[11px] uppercase tracking-wider">
              Unified Placement Workspace
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl sm:leading-[1.12]">
              Your Placement Preparation, One Step Ahead.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              Prepare smarter for your next opportunity with AI-powered resume analysis, mock interviews, coding practice and personalized career guidance.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Start Preparing
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="secondary" asChild>
                <a href="#features">Explore Features</a>
              </Button>
            </div>
          </div>

          {/* Genuine Product Workspace Preview */}
          <div className="mt-14 rounded-lg border border-line bg-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs text-ink-muted font-mono">
                <Terminal className="h-3.5 w-3.5 text-accent" />
                <span>preppilot.app / dashboard</span>
              </div>
              <span className="text-[11px] text-ink-muted">Workspace Preview</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Simulated Sidebar */}
              <div className="hidden lg:block lg:col-span-3 border-r border-line p-4 space-y-1">
                {[
                  { name: "Overview", active: true },
                  { name: "Resume Analyzer", active: false },
                  { name: "Mock Interviews", active: false },
                  { name: "Coding Practice", active: false },
                  { name: "Study Planner", active: false },
                  { name: "AI Career Mentor", active: false },
                  { name: "Progress Analytics", active: false },
                ].map((item) => (
                  <div
                    key={item.name}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                      item.active
                        ? "bg-accent-soft text-accent"
                        : "text-ink-muted"
                    }`}
                  >
                    {item.name}
                  </div>
                ))}
              </div>

              {/* Simulated Workspace Canvas */}
              <div className="lg:col-span-9 p-5 sm:p-6 space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
                  <div>
                    <p className="text-xs text-ink-muted">Target Role: Software Engineer</p>
                    <h2 className="text-base font-semibold text-ink">
                      Transparent Readiness Breakdown
                    </h2>
                  </div>
                  <div className="inline-flex items-baseline gap-2 rounded-md border border-line bg-surface-subtle px-3 py-1.5">
                    <span className="text-xs text-ink-muted">Formula</span>
                    <span className="font-mono text-xs font-medium text-ink">
                      25% Resume + 30% Coding + 25% Interview + 20% Study
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "Resume Compatibility", weight: "25% weight", note: "Semantic PDF check" },
                    { label: "Coding Practice", weight: "30% weight", note: "Judge0 test cases" },
                    { label: "Mock Interviews", weight: "25% weight", note: "5-criteria rubric" },
                    { label: "Study Consistency", weight: "20% weight", note: "Task completion" },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-md border border-line bg-canvas p-3 space-y-1"
                    >
                      <p className="text-xs font-medium text-ink">{metric.label}</p>
                      <p className="font-mono text-[11px] text-accent">{metric.weight}</p>
                      <p className="text-[11px] text-ink-muted">{metric.note}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-md border border-line bg-canvas p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-ink">Python Test Runner</span>
                      <Badge variant="success">Isolated Sandbox</Badge>
                    </div>
                    <pre className="overflow-x-auto rounded bg-surface-subtle p-2.5 font-mono text-[11px] text-ink-secondary">
{`def two_sum(nums, target):
    seen = {}
    for i, val in enumerate(nums):
        if target - val in seen:
            return seen[target - val], i
        seen[val] = i`}
                    </pre>
                  </div>
                  <div className="rounded-md border border-line bg-canvas p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-ink">Actionable Feedback Loop</span>
                      <Badge variant="accent">Gemini Structured JSON</Badge>
                    </div>
                    <ul className="space-y-1.5 text-xs text-ink-secondary">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                        <span>Identifies missing role keywords before applications</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                        <span>Scores clarity, correctness, and completeness</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                        <span>Updates your weekly study checklist automatically</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Product Introduction */}
        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
              <div className="md:col-span-5">
                <p className="font-mono text-xs uppercase tracking-wider text-accent">
                  Why PrepPilot AI
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                  Replace scattered prep tools with one measurable system.
                </h2>
              </div>
              <div className="md:col-span-7 text-sm leading-relaxed text-ink-secondary space-y-3">
                <p>
                  Campus placement preparation typically fractures across static PDF checkers, isolated coding sheets, generic chatbots, and ad-hoc notes. Because nothing shares context, students rarely know which weakness actually blocks their readiness.
                </p>
                <p>
                  PrepPilot AI connects your resume feedback, Python problem-solving history, mock interview rubrics, and daily study tasks inside a single data-backed workspace—so your next hour of preparation is always clear.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section id="features" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-accent">
                Core Modules
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                Every workflow required for technical placement readiness
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.title}
                    className="rounded-lg border border-line bg-surface p-5 space-y-2.5"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface-subtle text-accent">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-ink">{mod.title}</h3>
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {mod.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="border-t border-line bg-surface/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-accent">
                How It Works
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                Built for daily, repeatable execution
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-lg border border-line bg-surface p-5 space-y-2"
                >
                  <span className="font-mono text-xs text-accent">{item.step}</span>
                  <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Platform Benefits / Engineering Discipline */}
        <section id="architecture" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Lock className="h-4 w-4 text-accent" />
                  <span>Private & Isolated Data</span>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Row-level security policies ensure your resumes, interview transcripts, and coding submissions remain strictly private to your account.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Terminal className="h-4 w-4 text-accent" />
                  <span>Sandboxed Code Execution</span>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Submitted Python code runs remotely through Judge0 with strict time and memory limits—never executed directly on the web server.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <LineChart className="h-4 w-4 text-accent" />
                  <span>Zero Inflated Metrics</span>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Readiness scores start honest and grow strictly from verified resume checks, solved problems, evaluated interviews, and completed study tasks.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Band */}
        <section className="border-t border-line bg-surface/60">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                Ready to organize your placement preparation?
              </h2>
              <p className="text-sm text-ink-secondary">
                Create an account to analyze your resume, run your first mock interview, and track measurable progress.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">
                  Start Preparing
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
