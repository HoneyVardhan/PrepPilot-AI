export const TARGET_ROLES = [
  "Software Engineer",
  "Full-Stack Developer",
  "Backend Developer",
  "Frontend Developer",
  "Data Scientist / ML Engineer",
  "Data Analyst",
  "DevOps / Cloud Engineer",
  "Product Engineer",
] as const;

export const EXPERIENCE_LEVELS = [
  "Final Year Undergraduate",
  "Pre-Final Year (Internship)",
  "Recent Graduate (0–1 yr)",
  "Career Switcher",
] as const;

export const CODING_TOPICS = [
  { value: "arrays", label: "Arrays" },
  { value: "strings", label: "Strings" },
  { value: "searching", label: "Searching" },
  { value: "sorting", label: "Sorting" },
  { value: "recursion", label: "Recursion" },
  { value: "linked_lists", label: "Linked Lists" },
  { value: "trees", label: "Trees" },
  { value: "dynamic_programming", label: "Dynamic Programming" },
] as const;

export const STUDY_CATEGORIES = [
  { value: "aptitude", label: "Aptitude" },
  { value: "programming", label: "Programming" },
  { value: "data_structures", label: "Data Structures" },
  { value: "core_cs", label: "Core CS Subjects" },
  { value: "technical_interviews", label: "Technical Interviews" },
  { value: "hr_preparation", label: "HR Preparation" },
  { value: "resume_improvement", label: "Resume Improvement" },
] as const;

export const INTERVIEW_CATEGORIES = [
  { value: "technical", label: "Technical", description: "Algorithms, system design, and core CS concepts" },
  { value: "hr", label: "HR", description: "Motivation, career goals, and situational alignment" },
  { value: "behavioral", label: "Behavioral", description: "STAR-method teamwork, conflict, and ownership" },
  { value: "company_specific", label: "Company-Specific", description: "Tailored to role expectations and engineering bar" },
] as const;
