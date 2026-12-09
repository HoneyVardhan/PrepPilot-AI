import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { interviewAnswerSchema } from "@/lib/validation/schemas";
import { AIServiceError, evaluateInterviewAnswerWithGemini } from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/rate-limit";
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

  const rate = checkRateLimit(`interview-answer:${user.id}`, 30, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = interviewAnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid answer submission." },
      { status: 400 }
    );
  }

  const { session_id, question_id, answer_text } = parsed.data;

  const { data: session } = await supabase
    .from("interview_sessions")
    .select("*")
    .eq("id", session_id)
    .eq("user_id", user.id)
    .single();

  if (!session) {
    return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
  }

  const { data: question } = await supabase
    .from("interview_questions")
    .select("*")
    .eq("id", question_id)
    .eq("session_id", session_id)
    .single();

  if (!question) {
    return NextResponse.json({ error: "Interview question not found." }, { status: 404 });
  }

  let evaluation;
  try {
    evaluation = await evaluateInterviewAnswerWithGemini({
      questionText: question.question_text,
      expectedFocus: question.expected_focus,
      answerText: answer_text,
      jobRole: session.job_role,
      category: session.category,
      difficulty: session.difficulty,
    });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to evaluate answer." }, { status: 500 });
  }

  const score = clampScore(evaluation.score);
  const criteriaScores = {
    relevance: clampScore(evaluation.criteria_scores.relevance),
    technical_correctness: clampScore(evaluation.criteria_scores.technical_correctness),
    clarity: clampScore(evaluation.criteria_scores.clarity),
    completeness: clampScore(evaluation.criteria_scores.completeness),
    problem_solving: clampScore(evaluation.criteria_scores.problem_solving),
  };

  const { data: answerRow, error: answerError } = await supabase
    .from("interview_answers")
    .upsert(
      {
        session_id,
        question_id,
        user_id: user.id,
        answer_text,
        score,
        criteria_scores: criteriaScores,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        better_answer: evaluation.better_answer,
        next_topics: evaluation.next_topics,
      },
      { onConflict: "question_id,user_id" }
    )
    .select("*")
    .single();

  if (answerError || !answerRow) {
    return NextResponse.json(
      { error: answerError?.message || "Failed to save answer evaluation." },
      { status: 500 }
    );
  }

  return NextResponse.json({ answer: answerRow });
}
