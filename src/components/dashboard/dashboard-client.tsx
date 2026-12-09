"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Code2,
  FileSearch,
  HelpCircle,
  MessageSquareCode,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardData } from "@/services/dashboard";
import { formatRelativeDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, Progress } from "@/components/ui/progress";

export function DashboardClient({ data }: { data: DashboardData }) {
  const [showFormula, setShowFormula] = React.useState(false);

  const {
    profile,
    readiness,
    latestResumeAnalysis,
    averageInterviewScore,
    interviewSessions,
    codingSolvedCount,
    codingTotalAvailable,
    studyTasksCompleted,
    studyTasksTotal,
    upcomingTasks,
    recentActivities,
    weeklyProgress,
    recommendedActions,
  } = data;

  const firstName = profile?.full_name?.split(" ")[0] || "there";
  const studyPercent =
    studyTasksTotal > 0 ? Math.round((studyTasksCompleted / studyTasksTotal) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            {profile?.target_role
              ? `Preparing for ${profile.target_role}${profile.college ? ` · ${profile.college}` : ""}`
              : "Complete your profile in Settings to tailor your preparation benchmarks."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/mentor">Ask AI Mentor</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/interviews">Start Mock Interview</Link>
          </Button>
        </div>
      </div>

      {/* Placement Readiness Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Placement Readiness Score</CardTitle>
            <CardDescription>
              Calculated strictly from your recorded resume, coding, interview, and study activity.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowFormula((v) => !v)}
            className="text-xs text-ink-muted"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>{showFormula ? "Hide formula" : "How it works"}</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          {!readiness.hasSufficientData && (
            <div className="rounded-md border border-line bg-surface-subtle p-3.5 text-xs text-ink-secondary">
              <p className="font-medium text-ink">
                Building your baseline ({readiness.completedSignals}/4 signals recorded)
              </p>
              <p className="mt-1 text-ink-muted">
                Your readiness score starts at zero until you record activity. Complete at least two modules below (such as analyzing a resume and solving coding problems or taking a mock interview) for a representative score.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4 space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-semibold tracking-tight tabular-nums text-ink">
                  {readiness.overall}
                </span>
                <span className="text-sm text-ink-muted">/ 100</span>
              </div>
              <Progress value={readiness.overall} className="h-2" />
              <p className="text-xs text-ink-muted">
                {readiness.overall >= 75
                  ? "Strong readiness across core signals."
                  : readiness.overall >= 45
                    ? "Steady progress — focus on your lowest-weighted pillar."
                    : "Early stage — follow the recommended actions below."}
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  label: "Resume Quality",
                  weight: "25%",
                  data: readiness.components.resume,
                  detail: latestResumeAnalysis
                    ? `${latestResumeAnalysis.ats_score}/100 indicative`
                    : "No resume uploaded",
                },
                {
                  label: "Coding Performance",
                  weight: "30%",
                  data: readiness.components.coding,
                  detail: `${codingSolvedCount} of ${codingTotalAvailable} solved`,
                },
                {
                  label: "Interview Performance",
                  weight: "25%",
                  data: readiness.components.interview,
                  detail:
                    averageInterviewScore !== null
                      ? `${averageInterviewScore}/100 avg`
                      : "No completed sessions",
                },
                {
                  label: "Study Consistency",
                  weight: "20%",
                  data: readiness.components.study,
                  detail:
                    studyTasksTotal > 0
                      ? `${studyTasksCompleted}/${studyTasksTotal} tasks`
                      : "No active plan",
                },
              ].map((pillar) => (
                <div
                  key={pillar.label}
                  className="rounded-md border border-line bg-canvas p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{pillar.label}</span>
                    <span className="font-mono text-ink-muted">
                      {pillar.weight} · +{pillar.data.weightedContribution}
                    </span>
                  </div>
                  <Progress value={pillar.data.score} />
                  <p className="text-[11px] text-ink-muted">{pillar.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {showFormula && (
            <div className="rounded-md border border-line bg-surface-subtle p-3.5 text-xs text-ink-secondary space-y-1">
              <p className="font-medium text-ink">Transparent Calculation Formula</p>
              <p className="font-mono text-[11px]">
                Readiness = 0.25 × ResumeScore + 0.30 × CodingBenchmark + 0.25 × AvgInterviewScore + 0.20 × StudyCompletionRate
              </p>
              <p className="text-ink-muted">
                CodingBenchmark scales against 10 core placement problems (or total active problems if fewer). Unstarted pillars contribute 0 rather than estimated defaults.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4 Key KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Resume Score</span>
              <FileSearch className="h-3.5 w-3.5" />
            </div>
            <p className="text-2xl font-semibold tabular-nums text-ink">
              {latestResumeAnalysis ? `${latestResumeAnalysis.ats_score}/100` : "—"}
            </p>
            <p className="text-xs text-ink-muted truncate">
              {latestResumeAnalysis
                ? `Role: ${latestResumeAnalysis.target_role}`
                : "Upload a PDF to evaluate"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Mock Interviews</span>
              <MessageSquareCode className="h-3.5 w-3.5" />
            </div>
            <p className="text-2xl font-semibold tabular-nums text-ink">
              {averageInterviewScore !== null ? `${averageInterviewScore}/100` : "—"}
            </p>
            <p className="text-xs text-ink-muted">
              {interviewSessions.filter((s) => s.status === "completed").length} completed sessions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Coding Solved</span>
              <Code2 className="h-3.5 w-3.5" />
            </div>
            <p className="text-2xl font-semibold tabular-nums text-ink">
              {codingSolvedCount}
              <span className="text-sm font-normal text-ink-muted"> / {codingTotalAvailable}</span>
            </p>
            <p className="text-xs text-ink-muted">Python test-case verified</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Study Completion</span>
              <Calendar className="h-3.5 w-3.5" />
            </div>
            <p className="text-2xl font-semibold tabular-nums text-ink">
              {studyTasksTotal > 0 ? `${studyPercent}%` : "—"}
            </p>
            <p className="text-xs text-ink-muted">
              {studyTasksCompleted} of {studyTasksTotal} tasks done
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Weekly Chart + Recommended Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Weekly Preparation Activity</CardTitle>
            <CardDescription>
              Recorded activities across the last 7 days (analyses, solved problems, interviews, tasks).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <EmptyState
                title="No recorded activity this week"
                description="Complete a study task, solve a Python problem, or analyze your resume to populate your 7-day trend."
                className="py-12"
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyProgress}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-hairline)",
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: "var(--text-primary)",
                      }}
                    />
                    <Bar
                      dataKey="activities"
                      name="Activities"
                      fill="var(--accent-primary)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>What to Do Next</CardTitle>
            <CardDescription>Prioritized actions based on your current gaps.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recommendedActions.length === 0 ? (
              <EmptyState
                title="All core signals active"
                description="Keep practicing coding problems and mock interviews to maintain momentum."
              />
            ) : (
              recommendedActions.map((action) => (
                <Link
                  key={action.title}
                  href={action.href}
                  className="flex items-start justify-between gap-3 rounded-md border border-line bg-canvas p-3 transition-colors hover:bg-surface-subtle"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-ink">{action.title}</span>
                      <Badge variant={action.priority === "high" ? "accent" : "default"}>
                        {action.priority}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-ink-muted leading-relaxed">
                      {action.description}
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted shrink-0 mt-0.5" />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Grid: Upcoming Tasks + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Study Tasks</CardTitle>
              <CardDescription>Next scheduled items from your study plan.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/planner">View planner</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {upcomingTasks.length === 0 ? (
              <EmptyState
                title="No pending study tasks"
                description="Create an AI-structured schedule in Study Planner to organize daily prep."
                action={
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/planner">Open Study Planner</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {upcomingTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-line bg-canvas px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Circle className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ink">{task.title}</p>
                        <p className="text-[11px] text-ink-muted">
                          Week {task.week_number} · Day {task.day_number} · {task.estimated_minutes}m
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="shrink-0 capitalize">
                      {task.category.replace(/_/g, " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Verified milestones logged in your account.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/analytics">Full analytics</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <EmptyState
                title="No activity recorded yet"
                description="Your resume analyses, interview scores, and solved coding challenges will appear here."
              />
            ) : (
              <div className="space-y-2">
                {recentActivities.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-line bg-canvas px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ink">
                          {item.metric_label}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {formatRelativeDate(item.recorded_at)}
                        </p>
                      </div>
                    </div>
                    {item.score !== null && (
                      <span className="font-mono text-xs font-medium text-ink tabular-nums">
                        {item.score}/100
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
