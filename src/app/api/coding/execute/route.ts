import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { codingExecuteSchema } from "@/lib/validation/schemas";
import { executePythonAgainstTestCases, Judge0ConfigError } from "@/lib/judge0/client";
import { checkRateLimit } from "@/lib/rate-limit";
import type { CodingTestCase } from "@/types/database";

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

  const rate = checkRateLimit(`coding:${user.id}`, 25, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Execution rate limit reached. Retry in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = codingExecuteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid execution payload." },
      { status: 400 }
    );
  }

  const { question_id, source_code, mode } = parsed.data;

  const { data: question, error: qError } = await supabase
    .from("coding_questions")
    .select("*")
    .eq("id", question_id)
    .eq("is_active", true)
    .single();

  if (qError || !question) {
    return NextResponse.json({ error: "Coding question not found." }, { status: 404 });
  }

  const testCases = (question.test_cases as CodingTestCase[] | null) ?? [];
  if (testCases.length === 0) {
    return NextResponse.json(
      { error: "No test cases are configured for this problem." },
      { status: 400 }
    );
  }

  let execResult;
  try {
    execResult = await executePythonAgainstTestCases({
      sourceCode: source_code,
      testCases,
      mode,
    });
  } catch (err) {
    if (err instanceof Judge0ConfigError) {
      return NextResponse.json(
        { error: err.message, code: "JUDGE0_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Code execution provider failed unexpectedly.",
      },
      { status: 502 }
    );
  }

  // Only persist official submissions on "submit"
  if (mode === "submit") {
    const { data: priorAccepted } = await supabase
      .from("coding_submissions")
      .select("id")
      .eq("user_id", user.id)
      .eq("question_id", question_id)
      .eq("status", "accepted")
      .limit(1);

    const alreadySolved = (priorAccepted?.length ?? 0) > 0;

    const { data: submission, error: subError } = await supabase
      .from("coding_submissions")
      .insert({
        user_id: user.id,
        question_id,
        language: "python",
        source_code,
        status: execResult.status,
        passed_count: execResult.passedCount,
        total_count: execResult.totalCount,
        execution_time_ms: execResult.executionTimeMs,
        memory_kb: execResult.memoryKb,
        stdout: execResult.stdout,
        stderr: execResult.stderr,
        test_results: execResult.testResults,
      })
      .select("*")
      .single();

    if (subError) {
      return NextResponse.json({ error: subError.message }, { status: 500 });
    }

    if (execResult.status === "accepted" && !alreadySolved) {
      await supabase.from("user_progress").insert({
        user_id: user.id,
        activity_type: "coding_solved",
        activity_ref_id: question.id,
        metric_label: `Solved ${question.title}`,
        score: 100,
        metadata: { difficulty: question.difficulty, topic: question.topic },
      });
    }

    return NextResponse.json({
      mode,
      result: execResult,
      submission,
    });
  }

  return NextResponse.json({
    mode,
    result: execResult,
  });
}
