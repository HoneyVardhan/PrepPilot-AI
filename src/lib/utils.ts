import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ReadinessBreakdown } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "—";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatRelativeDate(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "—";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Transparent readiness calculation:
 * - Resume quality: 25%
 * - Coding performance: 30%
 * - Interview performance: 25%
 * - Study consistency: 20%
 */
export function calculateReadinessScore(input: {
  latestResumeScore: number | null;
  codingSolvedCount: number;
  codingTotalAvailable: number;
  averageInterviewScore: number | null;
  studyTasksCompleted: number;
  studyTasksTotal: number;
}): ReadinessBreakdown {
  const resumeAvailable = input.latestResumeScore !== null;
  const codingAvailable = input.codingSolvedCount > 0;
  const interviewAvailable = input.averageInterviewScore !== null;
  const studyAvailable = input.studyTasksTotal > 0;

  const resumeScore = resumeAvailable ? clampScore(input.latestResumeScore ?? 0) : 0;

  // Coding performance scales meaningfully against solved problems (target benchmark of 10 core problems = 100%)
  const benchmark = Math.max(1, Math.min(10, input.codingTotalAvailable || 10));
  const codingScore = codingAvailable
    ? clampScore((input.codingSolvedCount / benchmark) * 100)
    : 0;

  const interviewScore = interviewAvailable
    ? clampScore(input.averageInterviewScore ?? 0)
    : 0;

  const studyScore = studyAvailable
    ? clampScore((input.studyTasksCompleted / input.studyTasksTotal) * 100)
    : 0;

  const completedSignals = [
    resumeAvailable,
    codingAvailable,
    interviewAvailable,
    studyAvailable,
  ].filter(Boolean).length;

  const overall = clampScore(
    resumeScore * 0.25 +
      codingScore * 0.3 +
      interviewScore * 0.25 +
      studyScore * 0.2
  );

  return {
    overall,
    hasSufficientData: completedSignals >= 2,
    completedSignals,
    components: {
      resume: {
        score: resumeScore,
        weight: 25,
        weightedContribution: Number((resumeScore * 0.25).toFixed(1)),
        available: resumeAvailable,
      },
      coding: {
        score: codingScore,
        weight: 30,
        weightedContribution: Number((codingScore * 0.3).toFixed(1)),
        available: codingAvailable,
      },
      interview: {
        score: interviewScore,
        weight: 25,
        weightedContribution: Number((interviewScore * 0.25).toFixed(1)),
        available: interviewAvailable,
      },
      study: {
        score: studyScore,
        weight: 20,
        weightedContribution: Number((studyScore * 0.2).toFixed(1)),
        available: studyAvailable,
      },
    },
  };
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
