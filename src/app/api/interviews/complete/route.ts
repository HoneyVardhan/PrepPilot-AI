import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { interviewCompleteSchema } from "@/lib/validation/schemas";
import { summarizeInterviewSessionWithGemini } from "@/lib/ai/gemini";
import { clampScore } from "@/lib/utils";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = interviewCompleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid session ID." }, { status: 400 });
  }

  const { session_id } = parsed.data;

  const { data: session } = await supabase
    .from("interview_sessions")
    .select("*")
    .eq("id", session_id)
    .eq("user_id", user.id)
    .single();

  if (!session) {
    return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
  }

  const { data: questions } = await supabase
    .from("interview_questions")
    .select("*")
    .eq("session_id", session_id)
    .order("question_index", { ascending: true });

  const { data: answers } = await supabase
    .from("interview_answers")
    .select("*")
    .eq("session_id", session_id)
    .eq("user_id", user.id);

  if (!answers || answers.length === 0) {
    return NextResponse.json(
      { error: "Answer at least one question before completing the interview." },
      { status: 400 }
    );
  }

  const overallScore = clampScore(
    answers.reduce((acc, a) => acc + a.score, 0) / answers.length
  );

  const qMap = new Map((questions ?? []).map((q) => [q.id, q.question_text]));
  let summaryFeedback = {
    summary: `Completed ${answers.length} of ${session.question_count} questions with an average score of ${overallScore}/100.`,
    top_strengths: Array.from(new Set(answers.flatMap((a) => a.strengths))).slice(0, 4),
    priority_improvements: Array.from(new Set(answers.flatMap((a) => a.improvements))).slice(0, 4),
    recommended_topics: Array.from(new Set(answers.flatMap((a) => a.next_topics))).slice(0, 5),
  };

  try {
    summaryFeedback = await summarizeInterviewSessionWithGemini({
      jobRole: session.job_role,
      targetCompany: session.target_company,
      category: session.category,
      items: answers.map((a) => ({
        question: qMap.get(a.question_id) || "Question",
        score: a.score,
        improvements: a.improvements,
      })),
    });
  } catch {
    // Graceful fallback using aggregated answer feedback if summary call fails
  }

  const { data: updatedSession, error: updateError } = await supabase
    .from("interview_sessions")
    .update({
      status: "completed",
      overall_score: overallScore,
      summary_feedback: summaryFeedback,
      completed_at: new Date().toISOString(),
    })
    .eq("id", session_id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (updateError || !updatedSession) {
    return NextResponse.json(
      { error: updateError?.message || "Failed to finalize session." },
      { status: 500 }
    );
  }

  await supabase.from("user_progress").insert({
    user_id: user.id,
    activity_type: "interview_completed",
    activity_ref_id: updatedSession.id,
    metric_label: `${session.category} mock interview (${session.target_company})`,
    score: overallScore,
    metadata: { job_role: session.job_role, difficulty: session.difficulty },
  });

  return NextResponse.json({ session: updatedSession });
}
