import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getGeminiEnv } from "@/lib/env";
import type { Profile } from "@/types/database";

export class AIServiceError extends Error {
  code: "AI_NOT_CONFIGURED" | "AI_QUOTA_EXCEEDED" | "AI_INVALID_RESPONSE" | "AI_REQUEST_FAILED";
  status: number;

  constructor(
    code: AIServiceError["code"],
    message: string,
    status = 500
  ) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function getClient() {
  const { apiKey, model, isConfigured } = getGeminiEnv();
  if (!isConfigured || !apiKey) {
    throw new AIServiceError(
      "AI_NOT_CONFIGURED",
      "Google Gemini API key (GEMINI_API_KEY) is not configured on the server.",
      503
    );
  }
  return {
    client: new GoogleGenAI({ apiKey }),
    model,
  };
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
  }
  return trimmed;
}

const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];

async function generateStructuredJson<T>(
  prompt: string,
  schema: z.ZodType<T>,
  temperature = 0.3
): Promise<T> {
  const { client, model } = getClient();
  const candidateModels = Array.from(new Set([model, ...FALLBACK_MODELS]));
  let lastError: unknown = null;

  for (const activeModel of candidateModels) {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await client.models.generateContent({
          model: activeModel,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature,
          },
        });

        const rawText = response.text;
        if (!rawText) {
          throw new AIServiceError(
            "AI_INVALID_RESPONSE",
            "Gemini returned an empty response.",
            502
          );
        }

        const parsedJson = JSON.parse(extractJsonText(rawText));
        const validated = schema.safeParse(parsedJson);
        if (!validated.success) {
          throw new AIServiceError(
            "AI_INVALID_RESPONSE",
            "AI response did not match the expected structured format.",
            502
          );
        }
        return validated.data;
      } catch (error) {
        lastError = error;
        if (error instanceof AIServiceError && error.code === "AI_NOT_CONFIGURED") {
          throw error;
        }
        const message = error instanceof Error ? error.message : String(error);
        // If this model is unavailable/deprecated (404 / NOT_FOUND), move immediately to the next fallback model
        if (/404|not_found|no longer available/i.test(message)) {
          break;
        }
        if (/429|quota|rate limit|resource_exhausted/i.test(message)) {
          if (attempt === maxAttempts) {
            throw new AIServiceError(
              "AI_QUOTA_EXCEEDED",
              "Gemini API quota or rate limit exceeded. Please try again shortly.",
              429
            );
          }
        }
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 600 * attempt));
        }
      }
    }
  }

  if (lastError instanceof AIServiceError) {
    throw lastError;
  }
  throw new AIServiceError(
    "AI_REQUEST_FAILED",
    lastError instanceof Error ? lastError.message : "Failed to complete AI request.",
    502
  );
}

// 1. Resume Analysis Schema & Function
export const resumeAnalysisOutputSchema = z.object({
  ats_score: z.number().min(0).max(100),
  category_scores: z.object({
    formatting: z.number().min(0).max(100),
    skills_match: z.number().min(0).max(100),
    impact: z.number().min(0).max(100),
    clarity: z.number().min(0).max(100),
    completeness: z.number().min(0).max(100),
  }),
  technical_skills: z.array(z.string()).max(40),
  soft_skills: z.array(z.string()).max(25),
  education: z
    .array(
      z.object({
        institution: z.string(),
        degree: z.string(),
        duration: z.string().optional(),
      })
    )
    .max(10),
  experience: z
    .array(
      z.object({
        role: z.string(),
        organization: z.string(),
        duration: z.string().optional(),
        highlights: z.array(z.string()).max(6).optional(),
      })
    )
    .max(12),
  projects: z
    .array(
      z.object({
        name: z.string(),
        summary: z.string(),
        tech_stack: z.array(z.string()).max(12).optional(),
      })
    )
    .max(12),
  missing_information: z.array(z.string()).max(12),
  formatting_issues: z.array(z.string()).max(12),
  strengths: z.array(z.string()).max(10),
  weaknesses: z.array(z.string()).max(10),
  recommendations: z
    .array(
      z.object({
        priority: z.enum(["high", "medium", "low"]),
        area: z.string(),
        suggestion: z.string(),
      })
    )
    .max(12),
  role_skill_gaps: z.array(z.string()).max(15),
});

export async function analyzeResumeWithGemini(input: {
  resumeText: string;
  targetRole: string;
}) {
  const prompt = `You are a senior technical recruiter and placement advisor evaluating a candidate resume for the target role: "${input.targetRole}".

Analyze ONLY the provided resume text faithfully. Do not fabricate skills, metrics, or experience that are not in the resume.
Note: The ATS compatibility score is an indicative heuristic assessment (0-100) based on structure, keyword alignment for "${input.targetRole}", quantified impact, and clarity — not an official score from any proprietary ATS vendor.

Return valid JSON matching this exact structure:
{
  "ats_score": number (0-100),
  "category_scores": {
    "formatting": number (0-100),
    "skills_match": number (0-100),
    "impact": number (0-100),
    "clarity": number (0-100),
    "completeness": number (0-100)
  },
  "technical_skills": string[],
  "soft_skills": string[],
  "education": [{"institution": string, "degree": string, "duration": string}],
  "experience": [{"role": string, "organization": string, "duration": string, "highlights": string[]}],
  "projects": [{"name": string, "summary": string, "tech_stack": string[]}],
  "missing_information": string[],
  "formatting_issues": string[],
  "strengths": string[],
  "weaknesses": string[],
  "recommendations": [{"priority": "high" | "medium" | "low", "area": string, "suggestion": string}],
  "role_skill_gaps": string[]
}

Resume text:
"""
${input.resumeText.slice(0, 18000)}
"""`;

  return generateStructuredJson(prompt, resumeAnalysisOutputSchema, 0.2);
}

// 2. Interview Question Generation
export const interviewQuestionsOutputSchema = z.object({
  questions: z
    .array(
      z.object({
        question_text: z.string().min(10),
        topic: z.string(),
        expected_focus: z.string(),
      })
    )
    .min(1)
    .max(10),
});

export async function generateInterviewQuestionsWithGemini(input: {
  targetCompany: string;
  jobRole: string;
  category: string;
  difficulty: string;
  count: number;
}) {
  const prompt = `Generate ${input.count} realistic placement interview practice questions.
Target practice company style: ${input.targetCompany}
Job Role: ${input.jobRole}
Interview Category: ${input.category}
Difficulty: ${input.difficulty}

Important: These are AI-generated practice questions inspired by typical industry expectations for this role — never present them as official leaked company questions.
Make each question clear, unambiguous, and answerable in a structured written response.

Return valid JSON:
{
  "questions": [
    {
      "question_text": string,
      "topic": string,
      "expected_focus": string
    }
  ]
}`;

  return generateStructuredJson(prompt, interviewQuestionsOutputSchema, 0.45);
}

// 3. Interview Answer Evaluation
export const interviewEvaluationOutputSchema = z.object({
  score: z.number().min(0).max(100),
  criteria_scores: z.object({
    relevance: z.number().min(0).max(100),
    technical_correctness: z.number().min(0).max(100),
    clarity: z.number().min(0).max(100),
    completeness: z.number().min(0).max(100),
    problem_solving: z.number().min(0).max(100),
  }),
  strengths: z.array(z.string()).max(6),
  improvements: z.array(z.string()).max(6),
  better_answer: z.string(),
  next_topics: z.array(z.string()).max(5),
});

export async function evaluateInterviewAnswerWithGemini(input: {
  questionText: string;
  expectedFocus: string;
  answerText: string;
  jobRole: string;
  category: string;
  difficulty: string;
}) {
  const prompt = `Evaluate a candidate's written interview answer objectively and constructively.
Role: ${input.jobRole}
Category: ${input.category}
Difficulty: ${input.difficulty}
Question: "${input.questionText}"
Expected Focus: "${input.expectedFocus}"

Candidate Answer:
"""
${input.answerText.slice(0, 6000)}
"""

Be fair, specific, and concise. If the answer is off-topic or superficial, score accordingly.
Return valid JSON:
{
  "score": number (0-100),
  "criteria_scores": {
    "relevance": number (0-100),
    "technical_correctness": number (0-100),
    "clarity": number (0-100),
    "completeness": number (0-100),
    "problem_solving": number (0-100)
  },
  "strengths": string[],
  "improvements": string[],
  "better_answer": string (concise, model-quality example answer),
  "next_topics": string[]
}`;

  return generateStructuredJson(prompt, interviewEvaluationOutputSchema, 0.2);
}

// 4. Interview Session Summary
export const interviewSummaryOutputSchema = z.object({
  summary: z.string(),
  top_strengths: z.array(z.string()).max(5),
  priority_improvements: z.array(z.string()).max(5),
  recommended_topics: z.array(z.string()).max(6),
});

export async function summarizeInterviewSessionWithGemini(input: {
  jobRole: string;
  targetCompany: string;
  category: string;
  items: Array<{ question: string; score: number; improvements: string[] }>;
}) {
  const prompt = `Summarize this completed mock interview session for a ${input.jobRole} candidate practicing for ${input.targetCompany} (${input.category}).
Performance breakdown:
${JSON.stringify(input.items, null, 2)}

Return valid JSON:
{
  "summary": string (2-3 concise sentences),
  "top_strengths": string[],
  "priority_improvements": string[],
  "recommended_topics": string[]
}`;

  return generateStructuredJson(prompt, interviewSummaryOutputSchema, 0.25);
}

// 5. Study Plan Generation
export const studyPlanOutputSchema = z.object({
  title: z.string(),
  weekly_goals: z
    .array(
      z.object({
        week: z.number().int().min(1),
        goal: z.string(),
        focus_areas: z.array(z.string()).max(5),
      })
    )
    .min(1),
  tasks: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        category: z.enum([
          "aptitude",
          "programming",
          "data_structures",
          "core_cs",
          "technical_interviews",
          "hr_preparation",
          "resume_improvement",
        ]),
        week_number: z.number().int().min(1),
        day_number: z.number().int().min(1).max(7),
        estimated_minutes: z.number().int().min(15).max(360),
      })
    )
    .min(3)
    .max(60),
});

export async function generateStudyPlanWithGemini(input: {
  targetCompany: string;
  targetRole: string;
  durationWeeks: number;
  currentLevel: string;
  dailyHours: number;
}) {
  const totalTasks = Math.min(42, Math.max(6, input.durationWeeks * 5));
  const prompt = `Create a practical, realistic placement study plan.
Target Company Style: ${input.targetCompany}
Target Role: ${input.targetRole}
Duration: ${input.durationWeeks} weeks
Current Skill Level: ${input.currentLevel}
Daily Availability: ${input.dailyHours} hours/day

Generate ${input.durationWeeks} weekly goals and ${totalTasks} concrete, manageable tasks distributed across weeks 1..${input.durationWeeks} and days 1..7.
Each task category MUST be one of: aptitude, programming, data_structures, core_cs, technical_interviews, hr_preparation, resume_improvement.
Ensure daily estimated_minutes respect ${Math.round(input.dailyHours * 60)} minutes/day capacity.

Return valid JSON:
{
  "title": string,
  "weekly_goals": [{"week": number, "goal": string, "focus_areas": string[]}],
  "tasks": [
    {
      "title": string,
      "description": string,
      "category": "aptitude" | "programming" | "data_structures" | "core_cs" | "technical_interviews" | "hr_preparation" | "resume_improvement",
      "week_number": number,
      "day_number": number (1-7),
      "estimated_minutes": number (15-240)
    }
  ]
}`;

  return generateStructuredJson(prompt, studyPlanOutputSchema, 0.35);
}

// 6. AI Career Mentor
export const mentorOutputSchema = z.object({
  reply: z.string().min(1),
  action_items: z.array(z.string()).max(5).default([]),
  follow_up_prompts: z.array(z.string()).max(4).default([]),
});

export async function chatWithMentorGemini(input: {
  profile: Profile | null;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  userMessage: string;
  recentMetricsSummary: string;
}) {
  const profileContext = input.profile
    ? `Student Profile:
- Name: ${input.profile.full_name || "Student"}
- Degree / Branch: ${input.profile.degree || "N/A"} / ${input.profile.branch || "N/A"}
- Graduation Year: ${input.profile.graduation_year || "N/A"}
- Target Role: ${input.profile.target_role || "Not specified"}
- Experience Level: ${input.profile.experience_level || "Not specified"}
- Preferred Companies: ${input.profile.preferred_companies?.join(", ") || "Not specified"}`
    : "No detailed student profile provided yet.";

  const recentHistory = input.history
    .slice(-8)
    .map((m) => `${m.role === "user" ? "Student" : "Mentor"}: ${m.content}`)
    .join("\n\n");

  const prompt = `You are PrepPilot AI Career Mentor — a concise, pragmatic senior engineering placement mentor.
Help with career planning, skill gaps, resume positioning, coding prep strategy, technical/HR interviews, and learning roadmaps.
Do not invent user statistics or guarantee job offers. Ground advice in the student's context below.

${profileContext}
Recent Platform Activity: ${input.recentMetricsSummary}

Conversation History:
${recentHistory || "(New conversation)"}

Student's New Message:
${input.userMessage}

Return valid JSON:
{
  "reply": string (clear, structured markdown-friendly prose without fluff),
  "action_items": string[] (0-4 concrete next steps),
  "follow_up_prompts": string[] (2-3 relevant next questions the student might ask)
}`;

  return generateStructuredJson(prompt, mentorOutputSchema, 0.4);
}
