import { z } from "zod";

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  college: z.string().trim().max(150).nullable().optional(),
  degree: z.string().trim().max(120).nullable().optional(),
  branch: z.string().trim().max(120).nullable().optional(),
  graduation_year: z
    .union([z.number().int().min(2000).max(2040), z.null()])
    .optional(),
  target_role: z.string().trim().max(120).nullable().optional(),
  experience_level: z.string().trim().max(100).nullable().optional(),
  preferred_companies: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  onboarding_completed: z.boolean().optional(),
});

export const interviewStartSchema = z.object({
  target_company: z.string().trim().min(1, "Select a target company").max(80),
  job_role: z.string().trim().min(2, "Specify a job role").max(100),
  category: z.enum(["technical", "hr", "behavioral", "company_specific"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  question_count: z.number().int().min(1).max(8),
});

export const interviewAnswerSchema = z.object({
  session_id: z.string().uuid(),
  question_id: z.string().uuid(),
  answer_text: z.string().trim().min(15, "Provide a more detailed response (at least 15 characters)").max(8000),
});

export const interviewCompleteSchema = z.object({
  session_id: z.string().uuid(),
});

export const codingExecuteSchema = z.object({
  question_id: z.string().uuid(),
  source_code: z.string().min(5, "Code cannot be empty").max(50000),
  mode: z.enum(["run", "submit"]),
});

export const studyPlanGenerateSchema = z.object({
  target_company: z.string().trim().min(1).max(80),
  target_role: z.string().trim().min(2).max(100),
  duration_weeks: z.number().int().min(1).max(16),
  current_level: z.enum(["beginner", "intermediate", "advanced"]),
  daily_hours: z.number().min(0.5).max(12),
});

export const studyTaskCreateSchema = z.object({
  plan_id: z.string().uuid(),
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(1000).nullable().optional(),
  category: z.enum([
    "aptitude",
    "programming",
    "data_structures",
    "core_cs",
    "technical_interviews",
    "hr_preparation",
    "resume_improvement",
  ]),
  week_number: z.number().int().min(1).max(24).default(1),
  day_number: z.number().int().min(1).max(7).default(1),
  due_date: z.string().nullable().optional(),
  estimated_minutes: z.number().int().min(5).max(600).default(45),
});

export const studyTaskUpdateSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  category: z
    .enum([
      "aptitude",
      "programming",
      "data_structures",
      "core_cs",
      "technical_interviews",
      "hr_preparation",
      "resume_improvement",
    ])
    .optional(),
  due_date: z.string().nullable().optional(),
  estimated_minutes: z.number().int().min(5).max(600).optional(),
  status: z.enum(["pending", "in_progress", "completed"]).optional(),
});

export const mentorChatSchema = z.object({
  conversation_id: z.string().uuid().optional(),
  message: z.string().trim().min(2, "Message cannot be empty").max(4000),
});

export const adminCompanySchema = z.object({
  name: z.string().trim().min(2).max(80),
  industry: z.string().trim().min(2).max(80),
  difficulty_tier: z.enum(["standard", "moderate", "selective"]),
  overview: z.string().trim().min(10).max(1000),
  hiring_process: z.array(z.string().trim().min(2).max(120)).min(1).max(10),
  focus_areas: z.array(z.string().trim().min(2).max(80)).min(1).max(15),
  is_active: z.boolean().default(true),
});

export const adminInterviewQuestionSchema = z.object({
  company_id: z.string().uuid().nullable().optional(),
  category: z.enum(["technical", "hr", "behavioral", "company_specific"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  role_tag: z.string().trim().min(2).max(80),
  question_text: z.string().trim().min(10).max(2000),
  expected_focus: z.string().trim().min(3).max(1000),
  is_active: z.boolean().default(true),
});

export const adminCodingQuestionSchema = z.object({
  title: z.string().trim().min(3).max(140),
  difficulty: z.enum(["easy", "medium", "hard"]),
  topic: z.enum([
    "arrays",
    "strings",
    "searching",
    "sorting",
    "recursion",
    "linked_lists",
    "trees",
    "dynamic_programming",
  ]),
  description: z.string().trim().min(20).max(6000),
  constraints: z.array(z.string().trim().min(1).max(200)).min(1).max(15),
  sample_input: z.string().min(1).max(2000),
  sample_output: z.string().min(1).max(2000),
  explanation: z.string().trim().max(2000).default(""),
  starter_code_python: z.string().min(10).max(10000),
  test_cases: z
    .array(
      z.object({
        input: z.string(),
        expected_output: z.string(),
        is_hidden: z.boolean(),
      })
    )
    .min(1)
    .max(20),
  is_active: z.boolean().default(true),
});
