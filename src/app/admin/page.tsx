import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AdminClient } from "@/components/admin/admin-client";
import type {
  AdminAuditLog,
  CodingQuestion,
  Company,
  InterviewBankQuestion,
  Profile,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Admin Console",
};

export default function AdminPage() {
  return (
    <AuthenticatedPage
      requireAdmin
      render={async ({ userId }) => {
        const supabase = await createServerSupabaseClient();
        if (!supabase) {
          return (
            <AdminClient
              currentAdminId={userId}
              initialUsers={[]}
              initialCompanies={[]}
              initialInterviewQuestions={[]}
              initialCodingQuestions={[]}
              stats={{ resumeCount: 0, interviewCount: 0, submissionCount: 0 }}
              auditLogs={[]}
            />
          );
        }

        const [
          usersRes,
          companiesRes,
          iqRes,
          cqRes,
          resumeCountRes,
          interviewCountRes,
          submissionCountRes,
          logsRes,
        ] = await Promise.all([
          supabase.from("profiles").select("*").order("created_at", { ascending: false }),
          supabase.from("companies").select("*").order("name"),
          supabase
            .from("interview_question_bank")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("coding_questions")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase.from("resume_analyses").select("id", { count: "exact", head: true }),
          supabase.from("interview_sessions").select("id", { count: "exact", head: true }),
          supabase.from("coding_submissions").select("id", { count: "exact", head: true }),
          supabase
            .from("admin_audit_logs")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(30),
        ]);

        return (
          <AdminClient
            currentAdminId={userId}
            initialUsers={(usersRes.data as Profile[] | null) ?? []}
            initialCompanies={(companiesRes.data as Company[] | null) ?? []}
            initialInterviewQuestions={
              (iqRes.data as InterviewBankQuestion[] | null) ?? []
            }
            initialCodingQuestions={(cqRes.data as CodingQuestion[] | null) ?? []}
            stats={{
              resumeCount: resumeCountRes.count ?? 0,
              interviewCount: interviewCountRes.count ?? 0,
              submissionCount: submissionCountRes.count ?? 0,
            }}
            auditLogs={(logsRes.data as AdminAuditLog[] | null) ?? []}
          />
        );
      }}
    />
  );
}
