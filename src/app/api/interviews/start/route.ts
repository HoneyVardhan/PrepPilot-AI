import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { interviewStartSchema } from "@/lib/validation/schemas";
import { AIServiceError, generateInterviewQuestionsWithGemini } from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/rate-limit";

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

  const rate = checkRateLimit(`interview-start:${user.id}`, 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = interviewStartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid interview setup." },
      { status: 400 }
    );
  }

  const { target_company, job_role, category, difficulty, question_count } = parsed.data;

  // Optionally mix up to floor(question_count/2) curated bank questions if matching
  const { data: bankMatches } = await supabase
    .from("interview_question_bank")
    .select("*")
    .eq("is_active", true)
    .eq("category", category)
    .eq("difficulty", difficulty)
    .limit(Math.floor(question_count / 2));

  const bankQuestions = bankMatches ?? [];
  const neededFromAi = Math.max(1, question_count - bankQuestions.length);

  let aiQuestions: Array<{ question_text: string; topic: string; expected_focus: string }> = [];
  try {
    const generated = await generateInterviewQuestionsWithGemini({
      targetCompany: target_company,
      jobRole: job_role,
      category,
      difficulty,
      count: neededFromAi,
    });
    aiQuestions = generated.questions;
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to generate interview questions." }, { status: 500 });
  }

  const combinedQuestions = [
    ...bankQuestions.map((q) => ({
      question_text: q.question_text,
      topic: q.role_tag,
      expected_focus: q.expected_focus,
      is_bank_question: true,
      bank_question_id: q.id,
    })),
    ...aiQuestions.map((q) => ({
      question_text: q.question_text,
      topic: q.topic,
      expected_focus: q.expected_focus,
      is_bank_question: false,
      bank_question_id: null,
    })),
  ].slice(0, question_count);

  const { data: session, error: sessionError } = await supabase
    .from("interview_sessions")
    .insert({
      user_id: user.id,
      target_company,
      job_role,
      category,
      difficulty,
      question_count: combinedQuestions.length,
      status: "in_progress",
    })
    .select("*")
    .single();

  if (sessionError || !session) {
    return NextResponse.json(
      { error: sessionError?.message || "Failed to create interview session." },
      { status: 500 }
    );
  }

  const { data: insertedQuestions, error: qError } = await supabase
    .from("interview_questions")
    .insert(
      combinedQuestions.map((q, index) => ({
        session_id: session.id,
        question_index: index,
        question_text: q.question_text,
        topic: q.topic,
        expected_focus: q.expected_focus,
        is_bank_question: q.is_bank_question,
        bank_question_id: q.bank_question_id,
      }))
    )
    .select("*")
    .order("question_index", { ascending: true });

  if (qError) {
    return NextResponse.json({ error: qError.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      session,
      questions: insertedQuestions ?? [],
    },
    { status: 201 }
  );
}
