import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getJudge0Env } from "@/lib/env";
import { CodingPracticeClient } from "@/components/coding/coding-practice-client";
import type { CodingQuestion, CodingSubmission } from "@/types/database";

export const metadata: Metadata = {
  title: "Coding Practice",
};

export default function CodingPage() {
  return (
    <AuthenticatedPage
      render={async ({ userId }) => {
        const supabase = await createServerSupabaseClient();
        const judge0Configured = getJudge0Env().isConfigured;

        if (!supabase) {
          return (
            <CodingPracticeClient
              questions={[]}
              initialSubmissions={[]}
              judge0Configured={judge0Configured}
            />
          );
        }

        const [questionsRes, submissionsRes] = await Promise.all([
          supabase
            .from("coding_questions")
            .select("*")
            .eq("is_active", true)
            .order("difficulty")
            .order("title"),
          supabase
            .from("coding_submissions")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(100),
        ]);

        return (
          <CodingPracticeClient
            questions={(questionsRes.data as CodingQuestion[] | null) ?? []}
            initialSubmissions={(submissionsRes.data as CodingSubmission[] | null) ?? []}
            judge0Configured={judge0Configured}
          />
        );
      }}
    />
  );
}
