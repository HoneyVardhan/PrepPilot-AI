import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { validateAndExtractPdf } from "@/lib/resume/pdf";
import { AIServiceError, analyzeResumeWithGemini } from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/rate-limit";
import { clampScore } from "@/lib/utils";

export async function GET() {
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

  const { data, error } = await supabase
    .from("resume_analyses")
    .select("*, resumes(file_name, file_size, created_at)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ analyses: data ?? [] });
}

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

  const rate = checkRateLimit(`resume:${user.id}`, 8, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  const targetRole = String(formData.get("target_role") || "").trim();

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please upload a PDF resume file." }, { status: 400 });
  }

  if (targetRole.length < 2 || targetRole.length > 100) {
    return NextResponse.json({ error: "Please select a valid target job role." }, { status: 400 });
  }

  let extractedText = "";
  try {
    const parsed = await validateAndExtractPdf(file);
    extractedText = parsed.text;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid PDF file." },
      { status: 400 }
    );
  }

  // Run AI analysis before committing storage/db records so failed AI config doesn't leave orphan records
  let aiResult;
  try {
    aiResult = await analyzeResumeWithGemini({
      resumeText: extractedText,
      targetRole,
    });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to analyze resume." }, { status: 500 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const storagePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;
  const fileBuffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from("resumes")
    .upload(storagePath, fileBuffer, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Failed to store resume securely: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const { data: resumeRow, error: resumeInsertError } = await supabase
    .from("resumes")
    .insert({
      user_id: user.id,
      file_name: file.name,
      storage_path: storagePath,
      file_size: file.size,
      mime_type: "application/pdf",
      target_role: targetRole,
      extracted_text: extractedText,
    })
    .select("*")
    .single();

  if (resumeInsertError || !resumeRow) {
    return NextResponse.json(
      { error: resumeInsertError?.message || "Failed to save resume record." },
      { status: 500 }
    );
  }

  const atsScore = clampScore(aiResult.ats_score);
  const categoryScores = {
    formatting: clampScore(aiResult.category_scores.formatting),
    skills_match: clampScore(aiResult.category_scores.skills_match),
    impact: clampScore(aiResult.category_scores.impact),
    clarity: clampScore(aiResult.category_scores.clarity),
    completeness: clampScore(aiResult.category_scores.completeness),
  };

  const { data: analysisRow, error: analysisError } = await supabase
    .from("resume_analyses")
    .insert({
      resume_id: resumeRow.id,
      user_id: user.id,
      target_role: targetRole,
      ats_score: atsScore,
      category_scores: categoryScores,
      technical_skills: aiResult.technical_skills,
      soft_skills: aiResult.soft_skills,
      education: aiResult.education,
      experience: aiResult.experience,
      projects: aiResult.projects,
      missing_information: aiResult.missing_information,
      formatting_issues: aiResult.formatting_issues,
      strengths: aiResult.strengths,
      weaknesses: aiResult.weaknesses,
      recommendations: aiResult.recommendations,
      role_skill_gaps: aiResult.role_skill_gaps,
      disclaimer:
        "Indicative AI compatibility assessment for preparation purposes only — not an official score from any employer's ATS.",
    })
    .select("*, resumes(file_name, file_size, created_at)")
    .single();

  if (analysisError || !analysisRow) {
    return NextResponse.json(
      { error: analysisError?.message || "Failed to save resume analysis." },
      { status: 500 }
    );
  }

  await supabase.from("user_progress").insert({
    user_id: user.id,
    activity_type: "resume_analysis",
    activity_ref_id: analysisRow.id,
    metric_label: `Resume analyzed for ${targetRole}`,
    score: atsScore,
    metadata: { file_name: file.name, target_role: targetRole },
  });

  return NextResponse.json({ analysis: analysisRow }, { status: 201 });
}
