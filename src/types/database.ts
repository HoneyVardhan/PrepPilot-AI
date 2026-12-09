export type UserRole = "student" | "admin";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  college: string | null;
  degree: string | null;
  branch: string | null;
  graduation_year: number | null;
  target_role: string | null;
  experience_level: string | null;
  preferred_companies: string[];
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  industry: string;
  difficulty_tier: "standard" | "moderate" | "selective";
  overview: string;
  hiring_process: string[];
  focus_areas: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResumeRecord {
  id: string;
  user_id: string;
  file_name: string;
  storage_path: string;
  file_size: number;
  mime_type: string;
  target_role: string;
  extracted_text: string;
  created_at: string;
  updated_at: string;
}

export interface ResumeRecommendation {
  priority: "high" | "medium" | "low";
  area: string;
  suggestion: string;
}

export interface ResumeCategoryScores {
  formatting: number;
  skills_match: number;
  impact: number;
  clarity: number;
  completeness: number;
}

export interface ResumeAnalysisRecord {
  id: string;
  resume_id: string;
  user_id: string;
  target_role: string;
  ats_score: number;
  category_scores: ResumeCategoryScores;
  technical_skills: string[];
  soft_skills: string[];
  education: Array<{ institution: string; degree: string; duration?: string }>;
  experience: Array<{ role: string; organization: string; duration?: string; highlights?: string[] }>;
  projects: Array<{ name: string; summary: string; tech_stack?: string[] }>;
  missing_information: string[];
  formatting_issues: string[];
  strengths: string[];
  weaknesses: string[];
  recommendations: ResumeRecommendation[];
  role_skill_gaps: string[];
  disclaimer: string;
  created_at: string;
  resumes?: {
    file_name: string;
    file_size: number;
    created_at: string;
  } | null;
}

export type InterviewCategory = "technical" | "hr" | "behavioral" | "company_specific";
export type DifficultyLevel = "easy" | "medium" | "hard";

export interface InterviewSession {
  id: string;
  user_id: string;
  target_company: string;
  job_role: string;
  category: InterviewCategory;
  difficulty: DifficultyLevel;
  question_count: number;
  status: "in_progress" | "completed";
  overall_score: number | null;
  summary_feedback: {
    summary: string;
    top_strengths: string[];
    priority_improvements: string[];
    recommended_topics: string[];
  } | null;
  created_at: string;
  completed_at: string | null;
  updated_at: string;
}

export interface InterviewQuestion {
  id: string;
  session_id: string;
  question_index: number;
  question_text: string;
  topic: string;
  expected_focus: string;
  is_bank_question: boolean;
  bank_question_id: string | null;
  created_at: string;
}

export interface InterviewCriteriaScores {
  relevance: number;
  technical_correctness: number;
  clarity: number;
  completeness: number;
  problem_solving: number;
}

export interface InterviewAnswer {
  id: string;
  session_id: string;
  question_id: string;
  user_id: string;
  answer_text: string;
  score: number;
  criteria_scores: InterviewCriteriaScores;
  strengths: string[];
  improvements: string[];
  better_answer: string;
  next_topics: string[];
  created_at: string;
  updated_at: string;
}

export interface InterviewBankQuestion {
  id: string;
  company_id: string | null;
  category: InterviewCategory;
  difficulty: DifficultyLevel;
  role_tag: string;
  question_text: string;
  expected_focus: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type CodingTopic =
  | "arrays"
  | "strings"
  | "searching"
  | "sorting"
  | "recursion"
  | "linked_lists"
  | "trees"
  | "dynamic_programming";

export interface CodingTestCase {
  input: string;
  expected_output: string;
  is_hidden: boolean;
}

export interface CodingQuestion {
  id: string;
  slug: string;
  title: string;
  difficulty: DifficultyLevel;
  topic: CodingTopic;
  description: string;
  constraints: string[];
  sample_input: string;
  sample_output: string;
  explanation: string;
  starter_code_python: string;
  test_cases: CodingTestCase[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type SubmissionStatus =
  | "accepted"
  | "wrong_answer"
  | "runtime_error"
  | "compilation_error"
  | "time_limit_exceeded"
  | "error";

export interface CodingTestResult {
  index: number;
  is_hidden: boolean;
  passed: boolean;
  status: string;
  time_ms: number | null;
  memory_kb: number | null;
  actual_output?: string;
  expected_output?: string;
  error_message?: string;
}

export interface CodingSubmission {
  id: string;
  user_id: string;
  question_id: string;
  language: "python";
  source_code: string;
  status: SubmissionStatus;
  passed_count: number;
  total_count: number;
  execution_time_ms: number | null;
  memory_kb: number | null;
  stdout: string | null;
  stderr: string | null;
  test_results: CodingTestResult[];
  created_at: string;
}

export type StudyCategory =
  | "aptitude"
  | "programming"
  | "data_structures"
  | "core_cs"
  | "technical_interviews"
  | "hr_preparation"
  | "resume_improvement";

export interface StudyPlan {
  id: string;
  user_id: string;
  title: string;
  target_company: string;
  target_role: string;
  duration_weeks: number;
  current_level: string;
  daily_hours: number;
  weekly_goals: Array<{ week: number; goal: string; focus_areas: string[] }>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudyTask {
  id: string;
  plan_id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: StudyCategory;
  week_number: number;
  day_number: number;
  due_date: string | null;
  estimated_minutes: number;
  status: "pending" | "in_progress" | "completed";
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MentorConversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface MentorMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  structured_data: {
    action_items?: string[];
    follow_up_prompts?: string[];
  } | null;
  created_at: string;
}

export interface UserProgressEvent {
  id: string;
  user_id: string;
  activity_type: "resume_analysis" | "interview_completed" | "coding_solved" | "study_task_completed";
  activity_ref_id: string | null;
  metric_label: string;
  score: number | null;
  metadata: Record<string, unknown>;
  recorded_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface ReadinessBreakdown {
  overall: number;
  hasSufficientData: boolean;
  completedSignals: number;
  components: {
    resume: { score: number; weight: number; weightedContribution: number; available: boolean };
    coding: { score: number; weight: number; weightedContribution: number; available: boolean };
    interview: { score: number; weight: number; weightedContribution: number; available: boolean };
    study: { score: number; weight: number; weightedContribution: number; available: boolean };
  };
}
