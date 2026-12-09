import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { studyPlanGenerateSchema } from "@/lib/validation/schemas";
import { AIServiceError, generateStudyPlanWithGemini } from "@/lib/ai/gemini";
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

  const rate = checkRateLimit(`planner:${user.id}`, 8, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = studyPlanGenerateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid study plan parameters." },
      { status: 400 }
    );
  }

  const { target_company, target_role, duration_weeks, current_level, daily_hours } =
    parsed.data;

  let generated;
  try {
    generated = await generateStudyPlanWithGemini({
      targetCompany: target_company,
      targetRole: target_role,
      durationWeeks: duration_weeks,
      currentLevel: current_level,
      dailyHours: daily_hours,
    });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to generate study plan." }, { status: 500 });
  }

  // Archive existing active plans
  await supabase
    .from("study_plans")
    .update({ is_active: false })
    .eq("user_id", user.id)
    .eq("is_active", true);

  const { data: plan, error: planError } = await supabase
    .from("study_plans")
    .insert({
      user_id: user.id,
      title: generated.title,
      target_company,
      target_role,
      duration_weeks,
      current_level,
      daily_hours,
      weekly_goals: generated.weekly_goals,
      is_active: true,
    })
    .select("*")
    .single();

  if (planError || !plan) {
    return NextResponse.json(
      { error: planError?.message || "Failed to save study plan." },
      { status: 500 }
    );
  }

  const today = new Date();
  const tasksPayload = generated.tasks.map((task) => {
    const offsetDays = Math.max(0, (task.week_number - 1) * 7 + (task.day_number - 1));
    const dueDate = new Date(today);
    dueDate.setDate(today.getDate() + offsetDays);
    return {
      plan_id: plan.id,
      user_id: user.id,
      title: task.title,
      description: task.description,
      category: task.category,
      week_number: Math.min(duration_weeks, Math.max(1, task.week_number)),
      day_number: Math.min(7, Math.max(1, task.day_number)),
      due_date: dueDate.toISOString().slice(0, 10),
      estimated_minutes: task.estimated_minutes,
      status: "pending" as const,
    };
  });

  const { data: tasks, error: tasksError } = await supabase
    .from("study_tasks")
    .insert(tasksPayload)
    .select("*")
    .order("week_number", { ascending: true })
    .order("day_number", { ascending: true });

  if (tasksError) {
    return NextResponse.json({ error: tasksError.message }, { status: 500 });
  }

  return NextResponse.json({ plan, tasks: tasks ?? [] }, { status: 201 });
}
