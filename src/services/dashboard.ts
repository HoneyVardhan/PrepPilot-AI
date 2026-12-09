import { calculateReadinessScore } from "@/lib/utils";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  InterviewSession,
  Profile,
  ReadinessBreakdown,
  ResumeAnalysisRecord,
  StudyTask,
  UserProgressEvent,
} from "@/types/database";

export interface DashboardData {
  profile: Profile | null;
  readiness: ReadinessBreakdown;
  latestResumeAnalysis: ResumeAnalysisRecord | null;
  resumeCount: number;
  interviewSessions: InterviewSession[];
  averageInterviewScore: number | null;
  codingSolvedCount: number;
  codingTotalAvailable: number;
  codingAttemptsCount: number;
  studyTasksCompleted: number;
  studyTasksTotal: number;
  upcomingTasks: StudyTask[];
  recentActivities: UserProgressEvent[];
  weeklyProgress: Array<{
    day: string;
    date: string;
    activities: number;
    avgScore: number | null;
  }>;
  recommendedActions: Array<{
    title: string;
    description: string;
    href: string;
    priority: "high" | "medium";
  }>;
}

export async function getStudentDashboardData(userId: string): Promise<DashboardData> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const [
    profileRes,
    resumeRes,
    interviewsRes,
    codingQuestionsRes,
    codingSubmissionsRes,
    studyTasksRes,
    progressRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).single(),
    supabase
      .from("resume_analyses")
      .select("*, resumes(file_name, file_size, created_at)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("interview_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("coding_questions")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("coding_submissions")
      .select("question_id, status")
      .eq("user_id", userId),
    supabase
      .from("study_tasks")
      .select("*")
      .eq("user_id", userId)
      .order("week_number", { ascending: true })
      .order("day_number", { ascending: true }),
    supabase
      .from("user_progress")
      .select("*")
      .eq("user_id", userId)
      .order("recorded_at", { ascending: false })
      .limit(30),
  ]);

  const profile = (profileRes.data as Profile | null) ?? null;
  const resumeAnalyses = (resumeRes.data as ResumeAnalysisRecord[] | null) ?? [];
  const latestResumeAnalysis = resumeAnalyses[0] ?? null;

  const interviewSessions = (interviewsRes.data as InterviewSession[] | null) ?? [];
  const completedInterviews = interviewSessions.filter(
    (s) => s.status === "completed" && s.overall_score !== null
  );
  const averageInterviewScore =
    completedInterviews.length > 0
      ? Math.round(
          completedInterviews.reduce((acc, s) => acc + (s.overall_score ?? 0), 0) /
            completedInterviews.length
        )
      : null;

  const submissions = codingSubmissionsRes.data ?? [];
  const solvedQuestionIds = new Set(
    submissions.filter((s) => s.status === "accepted").map((s) => s.question_id)
  );
  const codingSolvedCount = solvedQuestionIds.size;
  const codingTotalAvailable = codingQuestionsRes.count ?? 10;

  const studyTasks = (studyTasksRes.data as StudyTask[] | null) ?? [];
  const studyTasksCompleted = studyTasks.filter((t) => t.status === "completed").length;
  const studyTasksTotal = studyTasks.length;
  const upcomingTasks = studyTasks.filter((t) => t.status !== "completed").slice(0, 5);

  const recentActivities = (progressRes.data as UserProgressEvent[] | null) ?? [];

  const readiness = calculateReadinessScore({
    latestResumeScore: latestResumeAnalysis?.ats_score ?? null,
    codingSolvedCount,
    codingTotalAvailable,
    averageInterviewScore,
    studyTasksCompleted,
    studyTasksTotal,
  });

  // Build real 7-day weekly activity chart from recorded user_progress events
  const weeklyProgress: DashboardData["weeklyProgress"] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const nextD = new Date(d);
    nextD.setDate(nextD.getDate() + 1);

    const dayEvents = recentActivities.filter((e) => {
      const ts = new Date(e.recorded_at).getTime();
      return ts >= d.getTime() && ts < nextD.getTime();
    });

    const scored = dayEvents.filter((e) => typeof e.score === "number");
    const avgScore =
      scored.length > 0
        ? Math.round(scored.reduce((s, e) => s + (e.score ?? 0), 0) / scored.length)
        : null;

    weeklyProgress.push({
      day: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(d),
      date: d.toISOString().slice(0, 10),
      activities: dayEvents.length,
      avgScore,
    });
  }

  // Contextual next-step recommendations based on missing or weak signals
  const recommendedActions: DashboardData["recommendedActions"] = [];
  if (!latestResumeAnalysis) {
    recommendedActions.push({
      title: "Upload and analyze your resume",
      description: "Get an indicative role compatibility score and identify missing skills.",
      href: "/resume",
      priority: "high",
    });
  } else if (latestResumeAnalysis.ats_score < 70) {
    recommendedActions.push({
      title: "Address high-priority resume gaps",
      description: `Your latest resume scored ${latestResumeAnalysis.ats_score}/100 for ${latestResumeAnalysis.target_role}. Review targeted recommendations.`,
      href: "/resume",
      priority: "high",
    });
  }

  if (codingSolvedCount < 3) {
    recommendedActions.push({
      title: "Solve foundational coding problems",
      description: "Complete Python problems in Arrays, Strings, and Searching to establish coding signal.",
      href: "/coding",
      priority: "high",
    });
  }

  if (completedInterviews.length === 0) {
    recommendedActions.push({
      title: "Complete your first mock interview",
      description: "Practice technical or behavioral answers with structured AI feedback.",
      href: "/interviews",
      priority: "high",
    });
  } else if ((averageInterviewScore ?? 0) < 70) {
    recommendedActions.push({
      title: "Practice weak interview criteria",
      description: "Run a targeted session focusing on clarity and completeness.",
      href: "/interviews",
      priority: "medium",
    });
  }

  if (studyTasksTotal === 0) {
    recommendedActions.push({
      title: "Generate a structured study plan",
      description: "Break your remaining prep weeks into daily, manageable tasks.",
      href: "/planner",
      priority: "medium",
    });
  } else if (upcomingTasks.length > 0) {
    recommendedActions.push({
      title: `Complete "${upcomingTasks[0].title}"`,
      description: `Next pending study task (${upcomingTasks[0].estimated_minutes} min).`,
      href: "/planner",
      priority: "medium",
    });
  }

  return {
    profile,
    readiness,
    latestResumeAnalysis,
    resumeCount: resumeAnalyses.length,
    interviewSessions,
    averageInterviewScore,
    codingSolvedCount,
    codingTotalAvailable,
    codingAttemptsCount: submissions.length,
    studyTasksCompleted,
    studyTasksTotal,
    upcomingTasks,
    recentActivities,
    weeklyProgress,
    recommendedActions: recommendedActions.slice(0, 4),
  };
}
