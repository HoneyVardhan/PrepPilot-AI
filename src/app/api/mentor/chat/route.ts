import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { mentorChatSchema } from "@/lib/validation/schemas";
import { AIServiceError, chatWithMentorGemini } from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/rate-limit";
import type { Profile } from "@/types/database";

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

  const rate = checkRateLimit(`mentor:${user.id}`, 25, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = mentorChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message payload." },
      { status: 400 }
    );
  }

  const { conversation_id, message } = parsed.data;

  let activeConvId = conversation_id;
  if (!activeConvId) {
    const title = message.slice(0, 60) + (message.length > 60 ? "..." : "");
    const { data: conv, error: convErr } = await supabase
      .from("mentor_conversations")
      .insert({ user_id: user.id, title })
      .select("*")
      .single();

    if (convErr || !conv) {
      return NextResponse.json(
        { error: convErr?.message || "Failed to start conversation." },
        { status: 500 }
      );
    }
    activeConvId = conv.id;
  } else {
    const { data: existingConv } = await supabase
      .from("mentor_conversations")
      .select("id")
      .eq("id", activeConvId)
      .eq("user_id", user.id)
      .single();

    if (!existingConv) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }
  }

  // Load context: profile, recent history, recent metrics
  const [profileRes, historyRes, latestResumeRes, solvedRes, interviewsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("mentor_messages")
      .select("role, content")
      .eq("conversation_id", activeConvId)
      .order("created_at", { ascending: true })
      .limit(12),
    supabase
      .from("resume_analyses")
      .select("ats_score, target_role, role_skill_gaps")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("coding_submissions")
      .select("question_id")
      .eq("user_id", user.id)
      .eq("status", "accepted"),
    supabase
      .from("interview_sessions")
      .select("overall_score")
      .eq("user_id", user.id)
      .eq("status", "completed"),
  ]);

  const latestResume = latestResumeRes.data?.[0];
  const solvedCount = new Set((solvedRes.data ?? []).map((r) => r.question_id)).size;
  const completedInterviews = interviewsRes.data ?? [];
  const avgInterview =
    completedInterviews.length > 0
      ? Math.round(
          completedInterviews.reduce((s, r) => s + (r.overall_score ?? 0), 0) /
            completedInterviews.length
        )
      : null;

  const recentMetricsSummary = [
    latestResume
      ? `Latest resume score: ${latestResume.ats_score}/100 for ${latestResume.target_role} (skill gaps: ${(latestResume.role_skill_gaps || []).slice(0, 4).join(", ") || "none listed"})`
      : "No resume analyzed yet",
    `Coding problems solved: ${solvedCount}`,
    avgInterview !== null
      ? `Average mock interview score: ${avgInterview}/100 across ${completedInterviews.length} sessions`
      : "No mock interviews completed yet",
  ].join("; ");

  let aiReply;
  try {
    aiReply = await chatWithMentorGemini({
      profile: (profileRes.data as Profile | null) ?? null,
      history: (historyRes.data as Array<{ role: "user" | "assistant"; content: string }>) ?? [],
      userMessage: message,
      recentMetricsSummary,
    });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to get response from mentor." }, { status: 500 });
  }

  const { data: userMsg } = await supabase
    .from("mentor_messages")
    .insert({
      conversation_id: activeConvId,
      user_id: user.id,
      role: "user",
      content: message,
    })
    .select("*")
    .single();

  const { data: assistantMsg, error: msgErr } = await supabase
    .from("mentor_messages")
    .insert({
      conversation_id: activeConvId,
      user_id: user.id,
      role: "assistant",
      content: aiReply.reply,
      structured_data: {
        action_items: aiReply.action_items,
        follow_up_prompts: aiReply.follow_up_prompts,
      },
    })
    .select("*")
    .single();

  if (msgErr) {
    return NextResponse.json({ error: msgErr.message }, { status: 500 });
  }

  await supabase
    .from("mentor_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", activeConvId);

  return NextResponse.json({
    conversation_id: activeConvId,
    user_message: userMsg,
    assistant_message: assistantMsg,
  });
}
