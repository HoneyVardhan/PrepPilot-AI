"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  MessageSquareCode,
  Play,
  Sparkles,
} from "lucide-react";
import { INTERVIEW_CATEGORIES, TARGET_ROLES } from "@/config/navigation";
import type {
  Company,
  DifficultyLevel,
  InterviewAnswer,
  InterviewCategory,
  InterviewQuestion,
  InterviewSession,
} from "@/types/database";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, Progress } from "@/components/ui/progress";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

export interface SessionWithDetails {
  session: InterviewSession;
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
}

export function MockInterviewClient({
  companies,
  initialSessions,
  defaultRole,
}: {
  companies: Company[];
  initialSessions: SessionWithDetails[];
  defaultRole?: string | null;
}) {
  const [sessions, setSessions] = React.useState<SessionWithDetails[]>(initialSessions);
  const [activeSessionId, setActiveSessionId] = React.useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = React.useState(0);

  // Setup state
  const [targetCompany, setTargetCompany] = React.useState(
    companies[0]?.name || "General Tech"
  );
  const [jobRole, setJobRole] = React.useState(defaultRole || TARGET_ROLES[0]);
  const [category, setCategory] = React.useState<InterviewCategory>("technical");
  const [difficulty, setDifficulty] = React.useState<DifficultyLevel>("medium");
  const [questionCount, setQuestionCount] = React.useState(3);

  const [starting, setStarting] = React.useState(false);
  const [evaluating, setEvaluating] = React.useState(false);
  const [completing, setCompleting] = React.useState(false);
  const [draftAnswers, setDraftAnswers] = React.useState<Record<string, string>>({});

  const activeBundle = React.useMemo(
    () => sessions.find((s) => s.session.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const currentQuestion = activeBundle?.questions[questionIndex] ?? null;
  const currentAnswerRecord = currentQuestion
    ? activeBundle?.answers.find((a) => a.question_id === currentQuestion.id) ?? null
    : null;

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setStarting(true);
    try {
      const res = await fetch("/api/interviews/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_company: targetCompany,
          job_role: jobRole,
          category,
          difficulty,
          question_count: questionCount,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to start mock interview.");
        return;
      }

      const newBundle: SessionWithDetails = {
        session: json.session,
        questions: json.questions,
        answers: [],
      };
      setSessions((prev) => [newBundle, ...prev]);
      setActiveSessionId(newBundle.session.id);
      setQuestionIndex(0);
      toast.success("Interview session ready.");
    } catch {
      toast.error("Network error starting interview.");
    } finally {
      setStarting(false);
    }
  };

  const handleEvaluateAnswer = async () => {
    if (!activeBundle || !currentQuestion) return;
    const text = (
      draftAnswers[currentQuestion.id] ??
      currentAnswerRecord?.answer_text ??
      ""
    ).trim();

    if (text.length < 15) {
      toast.error("Please write at least 15 characters before evaluating.");
      return;
    }

    setEvaluating(true);
    try {
      const res = await fetch("/api/interviews/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: activeBundle.session.id,
          question_id: currentQuestion.id,
          answer_text: text,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to evaluate answer.");
        return;
      }

      const savedAnswer = json.answer as InterviewAnswer;
      setSessions((prev) =>
        prev.map((bundle) => {
          if (bundle.session.id !== activeBundle.session.id) return bundle;
          const others = bundle.answers.filter(
            (a) => a.question_id !== savedAnswer.question_id
          );
          return {
            ...bundle,
            answers: [...others, savedAnswer],
          };
        })
      );
      toast.success(`Evaluated (${savedAnswer.score}/100)`);
    } catch {
      toast.error("Network error evaluating answer.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleCompleteSession = async () => {
    if (!activeBundle) return;
    setCompleting(true);
    try {
      const res = await fetch("/api/interviews/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: activeBundle.session.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to complete session.");
        return;
      }

      const updatedSession = json.session as InterviewSession;
      setSessions((prev) =>
        prev.map((bundle) =>
          bundle.session.id === updatedSession.id
            ? { ...bundle, session: updatedSession }
            : bundle
        )
      );
      toast.success(`Session completed — Overall score ${updatedSession.overall_score}/100`);
    } catch {
      toast.error("Network error finalizing interview.");
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">AI Mock Interviews</h1>
          <p className="mt-1 text-xs text-ink-muted">
            Practice structured technical, behavioral, and HR interviews with criteria-level AI feedback.
          </p>
        </div>
        {activeBundle && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveSessionId(null)}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Sessions & Setup
          </Button>
        )}
      </div>

      {!activeBundle ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* New Interview Setup */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Configure New Session</CardTitle>
              <CardDescription>
                Tailor questions by company style, role, category, and difficulty.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleStartSession} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="company">Target Company Style</Label>
                  <Select
                    id="company"
                    value={targetCompany}
                    onChange={(e) => setTargetCompany(e.target.value)}
                  >
                    <option value="General Tech">General Tech</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.industry})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="jobRole">Job Role</Label>
                  <Input
                    id="jobRole"
                    value={jobRole}
                    onChange={(e) => setJobRole(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as InterviewCategory)}
                    >
                      {INTERVIEW_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="difficulty">Difficulty</Label>
                    <Select
                      id="difficulty"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="qCount">Number of Questions</Label>
                  <Select
                    id="qCount"
                    value={String(questionCount)}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                  >
                    {[2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} questions
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex items-start gap-2 rounded-md border border-line bg-surface-subtle p-2.5 text-[11px] text-ink-muted">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-accent" />
                  <span>
                    Practice questions are AI-generated or curated educational prompts—not official company interview questions.
                  </span>
                </div>

                <Button type="submit" className="w-full" disabled={starting}>
                  <Play className="h-3.5 w-3.5" />
                  {starting ? "Generating Questions..." : "Start Interview"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Past Sessions */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Session History ({sessions.length})</CardTitle>
              <CardDescription>
                Resume in-progress interviews or review past evaluations.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <EmptyState
                  icon={<MessageSquareCode className="h-5 w-5" />}
                  title="No mock interviews yet"
                  description="Configure your target company, role, and difficulty on the left to start your first interview simulation."
                />
              ) : (
                <div className="space-y-2.5">
                  {sessions.map((bundle) => (
                    <div
                      key={bundle.session.id}
                      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-md border border-line bg-canvas p-3.5"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-ink">
                            {bundle.session.job_role} · {bundle.session.target_company}
                          </span>
                          <Badge variant={bundle.session.status === "completed" ? "success" : "warning"}>
                            {bundle.session.status === "completed" ? "Completed" : "In progress"}
                          </Badge>
                          <Badge variant="outline" className="capitalize">
                            {bundle.session.category.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-ink-muted">
                          {bundle.answers.length}/{bundle.questions.length} answered · {bundle.session.difficulty} · {formatDate(bundle.session.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {bundle.session.overall_score !== null && (
                          <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                            {bundle.session.overall_score}/100
                          </span>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setActiveSessionId(bundle.session.id);
                            setQuestionIndex(0);
                          }}
                        >
                          {bundle.session.status === "completed" ? "Review" : "Continue"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Active / Review Interview Workspace */
        <div className="space-y-6">
          {/* Completed Summary Banner */}
          {activeBundle.session.status === "completed" && activeBundle.session.summary_feedback && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Session Summary — {activeBundle.session.target_company}</CardTitle>
                  <CardDescription>
                    {activeBundle.session.job_role} · {activeBundle.session.category.replace("_", " ")} ({activeBundle.session.difficulty})
                  </CardDescription>
                </div>
                <div className="rounded-md border border-line bg-surface-subtle px-3 py-1.5 font-mono text-lg font-semibold text-ink tabular-nums">
                  {activeBundle.session.overall_score}/100
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <p className="text-ink-secondary leading-relaxed">
                  {activeBundle.session.summary_feedback.summary}
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <p className="mb-1.5 font-medium text-ink">Top Strengths</p>
                    <ul className="space-y-1 text-ink-secondary">
                      {activeBundle.session.summary_feedback.top_strengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1.5 font-medium text-ink">Priority Improvements</p>
                    <ul className="list-disc pl-4 space-y-1 text-ink-secondary">
                      {activeBundle.session.summary_feedback.priority_improvements.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1.5 font-medium text-ink">Recommended Next Topics</p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeBundle.session.summary_feedback.recommended_topics.map((t) => (
                        <Badge key={t} variant="accent">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Question Stepper */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeBundle.questions.map((q, idx) => {
                const answered = activeBundle.answers.some((a) => a.question_id === q.id);
                const current = idx === questionIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQuestionIndex(idx)}
                    className={`h-8 min-w-8 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      current
                        ? "border-accent bg-accent text-white"
                        : answered
                          ? "border-success/40 bg-success-soft text-success"
                          : "border-line bg-surface text-ink-secondary hover:bg-surface-subtle"
                    }`}
                  >
                    Q{idx + 1}
                  </button>
                );
              })}
            </div>

            {activeBundle.session.status !== "completed" && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCompleteSession}
                disabled={completing || activeBundle.answers.length === 0}
              >
                {completing ? "Finalizing..." : "Finish & Summarize Session"}
              </Button>
            )}
          </div>

          {currentQuestion && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-accent">
                      Question {questionIndex + 1} of {activeBundle.questions.length}
                    </span>
                    <Badge variant="outline">{currentQuestion.topic}</Badge>
                  </div>
                  <CardTitle className="text-base leading-snug pt-1">
                    {currentQuestion.question_text}
                  </CardTitle>
                  {currentQuestion.expected_focus && (
                    <CardDescription>
                      Focus areas: {currentQuestion.expected_focus}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="answerBox">Your Answer</Label>
                    <Textarea
                      id="answerBox"
                      rows={8}
                      value={
                        draftAnswers[currentQuestion.id] ??
                        currentAnswerRecord?.answer_text ??
                        ""
                      }
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: e.target.value,
                        }))
                      }
                      placeholder="Structure your explanation clearly: cover key trade-offs, edge cases, or concrete examples..."
                      disabled={activeBundle.session.status === "completed"}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={questionIndex === 0}
                        onClick={() => setQuestionIndex((i) => Math.max(0, i - 1))}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={questionIndex >= activeBundle.questions.length - 1}
                        onClick={() =>
                          setQuestionIndex((i) =>
                            Math.min(activeBundle.questions.length - 1, i + 1)
                          )
                        }
                      >
                        Next
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    {activeBundle.session.status !== "completed" && (
                      <Button
                        type="button"
                        onClick={handleEvaluateAnswer}
                        disabled={evaluating}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {evaluating
                          ? "Evaluating..."
                          : currentAnswerRecord
                            ? "Re-evaluate Answer"
                            : "Evaluate Answer"}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Evaluation Feedback Panel */}
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle>AI Rubric Feedback</CardTitle>
                  <CardDescription>
                    Evaluated across relevance, correctness, clarity, completeness, and problem solving.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {!currentAnswerRecord ? (
                    <EmptyState
                      title="Awaiting your response"
                      description="Write your answer on the left and click Evaluate Answer for detailed scoring and a model response."
                    />
                  ) : (
                    <div className="space-y-4 text-xs">
                      <div className="flex items-center justify-between rounded-md border border-line bg-surface-subtle px-3 py-2">
                        <span className="font-medium text-ink">Question Score</span>
                        <span className="font-mono text-lg font-semibold text-accent tabular-nums">
                          {currentAnswerRecord.score}/100
                        </span>
                      </div>

                      <div className="space-y-2">
                        {[
                          { label: "Relevance", v: currentAnswerRecord.criteria_scores.relevance },
                          {
                            label: "Technical Correctness",
                            v: currentAnswerRecord.criteria_scores.technical_correctness,
                          },
                          { label: "Clarity", v: currentAnswerRecord.criteria_scores.clarity },
                          { label: "Completeness", v: currentAnswerRecord.criteria_scores.completeness },
                          {
                            label: "Problem Solving",
                            v: currentAnswerRecord.criteria_scores.problem_solving,
                          },
                        ].map((c) => (
                          <div key={c.label} className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-ink-secondary">{c.label}</span>
                              <span className="font-mono text-ink">{c.v}</span>
                            </div>
                            <Progress value={c.v} />
                          </div>
                        ))}
                      </div>

                      {currentAnswerRecord.strengths.length > 0 && (
                        <div>
                          <p className="mb-1 font-medium text-ink">Strengths</p>
                          <ul className="list-disc pl-4 space-y-1 text-ink-secondary">
                            {currentAnswerRecord.strengths.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {currentAnswerRecord.improvements.length > 0 && (
                        <div>
                          <p className="mb-1 font-medium text-ink">Areas to Improve</p>
                          <ul className="list-disc pl-4 space-y-1 text-ink-secondary">
                            {currentAnswerRecord.improvements.map((imp, i) => (
                              <li key={i}>{imp}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {currentAnswerRecord.better_answer && (
                        <div className="rounded-md border border-line bg-canvas p-3 space-y-1">
                          <p className="font-medium text-ink">Stronger Example Answer</p>
                          <p className="text-ink-secondary leading-relaxed">
                            {currentAnswerRecord.better_answer}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
