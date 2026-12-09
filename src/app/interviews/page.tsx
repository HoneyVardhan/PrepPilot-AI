import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  MockInterviewClient,
  type SessionWithDetails,
} from "@/components/interviews/mock-interview-client";
import type {
  Company,
  InterviewAnswer,
  InterviewQuestion,
  InterviewSession,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Mock Interviews",
};

export default function InterviewsPage() {
  return (
    <AuthenticatedPage
      render={async ({ userId, profile }) => {
        const supabase = await createServerSupabaseClient();
        if (!supabase) {
          return <MockInterviewClient companies={[]} initialSessions={[]} />;
        }

        const [companiesRes, sessionsRes, questionsRes, answersRes] = await Promise.all([
          supabase.from("companies").select("*").eq("is_active", true).order("name"),
          supabase
            .from("interview_sessions")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false }),
          supabase.from("interview_questions").select("*").order("question_index"),
          supabase.from("interview_answers").select("*").eq("user_id", userId),
        ]);

        const sessions = (sessionsRes.data as InterviewSession[] | null) ?? [];
        const questions = (questionsRes.data as InterviewQuestion[] | null) ?? [];
        const answers = (answersRes.data as InterviewAnswer[] | null) ?? [];

        const initialSessions: SessionWithDetails[] = sessions.map((session) => ({
          session,
          questions: questions.filter((q) => q.session_id === session.id),
          answers: answers.filter((a) => a.session_id === session.id),
        }));

        return (
          <MockInterviewClient
            companies={(companiesRes.data as Company[] | null) ?? []}
            initialSessions={initialSessions}
            defaultRole={profile?.target_role}
          />
        );
      }}
    />
  );
}
