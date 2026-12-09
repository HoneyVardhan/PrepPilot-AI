import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { studyTaskCreateSchema } from "@/lib/validation/schemas";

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
  const parsed = studyTaskCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid task payload." },
      { status: 400 }
    );
  }

  // Verify ownership of plan_id
  const { data: plan } = await supabase
    .from("study_plans")
    .select("id")
    .eq("id", parsed.data.plan_id)
    .eq("user_id", user.id)
    .single();

  if (!plan) {
    return NextResponse.json({ error: "Study plan not found." }, { status: 404 });
  }

  const { data: task, error } = await supabase
    .from("study_tasks")
    .insert({
      plan_id: parsed.data.plan_id,
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      category: parsed.data.category,
      week_number: parsed.data.week_number,
      day_number: parsed.data.day_number,
      due_date: parsed.data.due_date || null,
      estimated_minutes: parsed.data.estimated_minutes,
      status: "pending",
    })
    .select("*")
    .single();

  if (error || !task) {
    return NextResponse.json({ error: error?.message || "Failed to create task." }, { status: 500 });
  }

  return NextResponse.json({ task }, { status: 201 });
}
