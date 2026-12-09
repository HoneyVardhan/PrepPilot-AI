"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/progress";

export interface AnalyticsProps {
  resumeTrend: Array<{ label: string; score: number; role: string }>;
  interviewTrend: Array<{ label: string; score: number; category: string }>;
  codingByDifficulty: Array<{ difficulty: string; solved: number; total: number }>;
  codingByTopic: Array<{ topic: string; solved: number }>;
  studyByCategory: Array<{ category: string; completed: number; total: number }>;
  weeklyActivity: Array<{ day: string; activities: number }>;
}

const TOOLTIP_STYLE = {
  backgroundColor: "var(--bg-surface)",
  borderColor: "var(--border-hairline)",
  borderRadius: "6px",
  fontSize: "12px",
  color: "var(--text-primary)",
};

export function AnalyticsClient({ data }: { data: AnalyticsProps }) {
  const hasAnyCoding = data.codingByDifficulty.some((d) => d.solved > 0);
  const hasStudy = data.studyByCategory.length > 0;
  const hasWeekly = data.weeklyActivity.some((d) => d.activities > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Progress Analytics</h1>
        <p className="mt-1 text-xs text-ink-muted">
          Every chart reflects real recorded activity from your account—zero simulated metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Resume History */}
        <Card>
          <CardHeader>
            <CardTitle>Resume Score Progression</CardTitle>
            <CardDescription>Indicative compatibility scores across uploaded versions.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.resumeTrend.length === 0 ? (
              <EmptyState
                icon={<BarChart3 className="h-4 w-4" />}
                title="No resume evaluations yet"
                description="Upload and analyze at least one resume to track score progression."
                action={
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/resume">Go to Resume Analyzer</Link>
                  </Button>
                }
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.resumeTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line
                      type="monotone"
                      dataKey="score"
                      name="ATS Score"
                      stroke="var(--accent-primary)"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Interview Score History */}
        <Card>
          <CardHeader>
            <CardTitle>Mock Interview Scores</CardTitle>
            <CardDescription>Session performance across completed technical & HR interviews.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.interviewTrend.length === 0 ? (
              <EmptyState
                icon={<BarChart3 className="h-4 w-4" />}
                title="No completed interviews yet"
                description="Complete a mock interview session to plot your evaluation scores."
                action={
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/interviews">Start Mock Interview</Link>
                  </Button>
                }
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.interviewTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line
                      type="monotone"
                      dataKey="score"
                      name="Interview Score"
                      stroke="var(--status-success)"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Coding Solved by Difficulty */}
        <Card>
          <CardHeader>
            <CardTitle>Coding Problems Solved by Difficulty</CardTitle>
            <CardDescription>Accepted Python solutions against total available problems.</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasAnyCoding ? (
              <EmptyState
                title="No solved coding problems yet"
                description="Submit an accepted Python solution in Coding Practice to track difficulty coverage."
                action={
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/coding">Open Coding Practice</Link>
                  </Button>
                }
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.codingByDifficulty}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis dataKey="difficulty" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="solved" name="Solved" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="total" name="Total Available" fill="var(--border-strong)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Study Completion by Category */}
        <Card>
          <CardHeader>
            <CardTitle>Study Completion by Category</CardTitle>
            <CardDescription>Completed vs total tasks across your active study plan.</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasStudy ? (
              <EmptyState
                title="No study plan tasks recorded"
                description="Generate a study plan to measure completion across DSA, Core CS, and Interview prep."
                action={
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/planner">Open Study Planner</Link>
                  </Button>
                }
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.studyByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis dataKey="category" tick={{ fill: "var(--text-muted)", fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="completed" name="Completed" fill="var(--status-success)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="total" name="Total" fill="var(--border-strong)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Consistency & Topic Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>7-Day Activity Volume</CardTitle>
            <CardDescription>Daily recorded actions across all modules.</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasWeekly ? (
              <EmptyState
                title="No activity in the last 7 days"
                description="Daily activity events appear automatically as you complete sessions."
              />
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weeklyActivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="activities" name="Activities" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Skill Topic Coverage (Coding)</CardTitle>
            <CardDescription>Problems solved per algorithmic topic.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.codingByTopic.every((t) => t.solved === 0) ? (
              <EmptyState
                title="No topic mastery recorded yet"
                description="Solve coding problems across Arrays, Strings, Trees, and DP to view topic coverage."
              />
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.codingByTopic}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis dataKey="topic" tick={{ fill: "var(--text-muted)", fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="solved" name="Solved" fill="var(--accent-secondary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
