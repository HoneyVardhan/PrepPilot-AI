import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ResumeAnalyzerClient } from "@/components/resume/resume-analyzer-client";
import type { ResumeAnalysisRecord } from "@/types/database";

export const metadata: Metadata = {
  title: "Resume Analyzer",
};

export default function ResumePage() {
  return (
    <AuthenticatedPage
      render={async ({ userId, profile }) => {
        const supabase = await createServerSupabaseClient();
        const { data } = supabase
          ? await supabase
              .from("resume_analyses")
              .select("*, resumes(file_name, file_size, created_at)")
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
          : { data: [] };

        return (
          <ResumeAnalyzerClient
            initialAnalyses={(data as ResumeAnalysisRecord[] | null) ?? []}
            defaultTargetRole={profile?.target_role}
          />
        );
      }}
    />
  );
}
