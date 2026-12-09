import { NextResponse } from "next/server";
import { getGeminiEnv, getJudge0Env, getSupabaseEnv } from "@/lib/env";

export async function GET() {
  const supabase = getSupabaseEnv();
  const gemini = getGeminiEnv();
  const judge0 = getJudge0Env();

  return NextResponse.json({
    status: "ok",
    integrations: {
      supabase: supabase.isConfigured,
      gemini: gemini.isConfigured,
      judge0: judge0.isConfigured,
    },
  });
}
