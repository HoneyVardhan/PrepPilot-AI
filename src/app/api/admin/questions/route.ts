import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  adminCodingQuestionSchema,
  adminInterviewQuestionSchema,
} from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";

async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { error: NextResponse.json({ error: "Supabase not configured." }, { status: 503 }) };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { supabase, user };
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;
  const { supabase, user } = auth;

  const body = await request.json().catch(() => null);
  const kind = body?.kind;

  if (kind === "interview") {
    const parsed = adminInterviewQuestionSchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid interview question payload." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("interview_question_bank")
      .insert({
        ...parsed.data,
        company_id: parsed.data.company_id || null,
        created_by: user.id,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || "Failed to save question." }, { status: 500 });
    }

    await supabase.from("admin_audit_logs").insert({
      admin_id: user.id,
      action: "create_interview_question",
      target_type: "interview_question_bank",
      target_id: data.id,
      details: { category: data.category, difficulty: data.difficulty },
    });

    return NextResponse.json({ question: data }, { status: 201 });
  }

  if (kind === "coding") {
    const parsed = adminCodingQuestionSchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid coding question payload." },
        { status: 400 }
      );
    }

    const slug = `${slugify(parsed.data.title)}-${Date.now().toString(36).slice(-4)}`;
    const { data, error } = await supabase
      .from("coding_questions")
      .insert({
        ...parsed.data,
        slug,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || "Failed to save coding question." }, { status: 500 });
    }

    await supabase.from("admin_audit_logs").insert({
      admin_id: user.id,
      action: "create_coding_question",
      target_type: "coding_questions",
      target_id: data.id,
      details: { title: data.title, difficulty: data.difficulty, topic: data.topic },
    });

    return NextResponse.json({ question: data }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid question kind." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;
  const { supabase, user } = auth;

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const id = searchParams.get("id");
  if (!id || (kind !== "interview" && kind !== "coding")) {
    return NextResponse.json({ error: "Valid kind and id are required." }, { status: 400 });
  }

  const table = kind === "interview" ? "interview_question_bank" : "coding_questions";
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from("admin_audit_logs").insert({
    admin_id: user.id,
    action: `delete_${kind}_question`,
    target_type: table,
    target_id: id,
    details: {},
  });

  return NextResponse.json({ deleted: true });
}
