import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { CODING_TOPICS, STUDY_CATEGORIES } from "@/config/navigation";
import { formatDate } from "@/lib/utils";
import { AnalyticsClient, type AnalyticsProps } from "@/components/analytics/analytics-client";

export const metadata: Metadata = {
  title: "Progress Analytics",
};

export default function AnalyticsPage() {
  return (
    <AuthenticatedPage
      render={async ({ userId }) => {
        const supabase = await createServerSupabaseClient();
        const emptyData: AnalyticsProps = {
          resumeTrend: [],
          interviewTrend: [],
          codingByDifficulty: [],
          codingByTopic: [],
          studyByCategory: [],
          weeklyActivity: [],
        };

        if (!supabase) return <AnalyticsClient data={emptyData} />;

        const [resumesRes, interviewsRes, codingQRes, codingSubRes, tasksRes, progressRes] =
          await Promise.all([
            supabase
              .from("resume_analyses")
              .select("ats_score, target_role, created_at")
              .eq("user_id", userId)
              .order("created_at", { ascending: true }),
            supabase
              .from("interview_sessions")
              .select("overall_score, category, created_at")
              .eq("user_id", userId)
              .eq("status", "completed")
              .order("created_at", { ascending: true }),
            supabase
              .from("coding_questions")
              .select("id, difficulty, topic")
              .eq("is_active", true),
            supabase
              .from("coding_submissions")
              .select("question_id, status")
              .eq("user_id", userId)
              .eq("status", "accepted"),
            supabase
              .from("study_tasks")
              .select("category, status")
              .eq("user_id", userId),
            supabase
              .from("user_progress")
              .select("recorded_at")
              .eq("user_id", userId)
              .order("recorded_at", { ascending: false })
              .limit(100),
          ]);

        const resumeTrend = (resumesRes.data ?? []).map((r, i) => ({
          label: `v${i + 1} (${formatDate(r.created_at).split(",")[0]})`,
          score: r.ats_score,
          role: r.target_role,
        }));

        const interviewTrend = (interviewsRes.data ?? []).map((s, i) => ({
          label: `#${i + 1} (${formatDate(s.created_at).split(",")[0]})`,
          score: s.overall_score ?? 0,
          category: s.category,
        }));

        const solvedIds = new Set((codingSubRes.data ?? []).map((s) => s.question_id));
        const allQuestions = codingQRes.data ?? [];

        const codingByDifficulty = (["easy", "medium", "hard"] as const).map((diff) => {
          const matching = allQuestions.filter((q) => q.difficulty === diff);
          return {
            difficulty: diff.charAt(0).toUpperCase() + diff.slice(1),
            solved: matching.filter((q) => solvedIds.has(q.id)).length,
            total: matching.length,
          };
        });

        const codingByTopic = CODING_TOPICS.map((t) => {
          const matching = allQuestions.filter((q) => q.topic === t.value);
          return {
            topic: t.label,
            solved: matching.filter((q) => solvedIds.has(q.id)).length,
          };
        });

        const tasks = tasksRes.data ?? [];
        const studyByCategory = STUDY_CATEGORIES.map((cat) => {
          const matching = tasks.filter((t) => t.category === cat.value);
          return {
            category: cat.label,
            completed: matching.filter((t) => t.status === "completed").length,
            total: matching.length,
          };
        }).filter((c) => c.total > 0);

        const events = progressRes.data ?? [];
        const weeklyActivity: AnalyticsProps["weeklyActivity"] = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setHours(0, 0, 0, 0);
          d.setDate(d.getDate() - i);
          const nextD = new Date(d);
          nextD.setDate(nextD.getDate() + 1);
          const count = events.filter((e) => {
            const ts = new Date(e.recorded_at).getTime();
            return ts >= d.getTime() && ts < nextD.getTime();
          }).length;
          weeklyActivity.push({
            day: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(d),
            activities: count,
          });
        }

        return (
          <AnalyticsClient
            data={{
              resumeTrend,
              interviewTrend,
              codingByDifficulty,
              codingByTopic,
              studyByCategory,
              weeklyActivity,
            }}
          />
        );
      }}
    />
  );
}
