import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { StudyPlannerClient } from "@/components/planner/study-planner-client";
import type { Company, StudyPlan, StudyTask } from "@/types/database";

export const metadata: Metadata = {
  title: "Study Planner",
};

export default function PlannerPage() {
  return (
    <AuthenticatedPage
      render={async ({ userId, profile }) => {
        const supabase = await createServerSupabaseClient();
        if (!supabase) {
          return (
            <StudyPlannerClient companies={[]} initialPlan={null} initialTasks={[]} />
          );
        }

        const [companiesRes, planRes] = await Promise.all([
          supabase.from("companies").select("*").eq("is_active", true).order("name"),
          supabase
            .from("study_plans")
            .select("*")
            .eq("user_id", userId)
            .eq("is_active", true)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

        const activePlan = (planRes.data as StudyPlan | null) ?? null;
        const { data: tasks } = activePlan
          ? await supabase
              .from("study_tasks")
              .select("*")
              .eq("plan_id", activePlan.id)
              .eq("user_id", userId)
              .order("week_number")
              .order("day_number")
          : { data: [] };

        return (
          <StudyPlannerClient
            companies={(companiesRes.data as Company[] | null) ?? []}
            initialPlan={activePlan}
            initialTasks={(tasks as StudyTask[] | null) ?? []}
            defaultRole={profile?.target_role}
          />
        );
      }}
    />
  );
}
