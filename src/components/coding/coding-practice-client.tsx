"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Search,
  Send,
  XCircle,
} from "lucide-react";
import { CODING_TOPICS } from "@/config/navigation";
import type {
  CodingQuestion,
  CodingSubmission,
  CodingTestResult,
  SubmissionStatus,
} from "@/types/database";
import { formatRelativeDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

interface ExecutionResponse {
  status: SubmissionStatus;
  passedCount: number;
  totalCount: number;
  executionTimeMs: number | null;
  memoryKb: number | null;
  stdout: string;
  stderr: string;
  testResults: CodingTestResult[];
}

function statusBadgeVariant(status: SubmissionStatus) {
  if (status === "accepted") return "success" as const;
  if (status === "time_limit_exceeded") return "warning" as const;
  return "danger" as const;
}

function statusLabel(status: SubmissionStatus) {
  switch (status) {
    case "accepted":
      return "Accepted";
    case "wrong_answer":
      return "Wrong Answer";
    case "runtime_error":
      return "Runtime Error";
    case "compilation_error":
      return "Compilation Error";
    case "time_limit_exceeded":
      return "Execution Timeout";
    default:
      return "Execution Error";
  }
}

export function CodingPracticeClient({
  questions,
  initialSubmissions,
  judge0Configured,
}: {
  questions: CodingQuestion[];
  initialSubmissions: CodingSubmission[];
  judge0Configured: boolean;
}) {
  const [search, setSearch] = React.useState("");
  const [difficultyFilter, setDifficultyFilter] = React.useState<string>("all");
  const [topicFilter, setTopicFilter] = React.useState<string>("all");

  const [selectedId, setSelectedId] = React.useState<string | null>(
    questions[0]?.id ?? null
  );
  const [submissions, setSubmissions] = React.useState<CodingSubmission[]>(initialSubmissions);
  const [codeByQuestion, setCodeByQuestion] = React.useState<Record<string, string>>({});
  const [runningMode, setRunningMode] = React.useState<"run" | "submit" | null>(null);
  const [latestResult, setLatestResult] = React.useState<ExecutionResponse | null>(null);
  const [configNotice, setConfigNotice] = React.useState<string | null>(
    judge0Configured
      ? null
      : "Judge0 credentials are not configured. Set JUDGE0_API_URL (and JUDGE0_RAPIDAPI_KEY if required) in .env.local to execute Python solutions."
  );

  const solvedIds = React.useMemo(
    () =>
      new Set(
        submissions.filter((s) => s.status === "accepted").map((s) => s.question_id)
      ),
    [submissions]
  );

  const filteredQuestions = React.useMemo(() => {
    return questions.filter((q) => {
      if (difficultyFilter !== "all" && q.difficulty !== difficultyFilter) return false;
      if (topicFilter !== "all" && q.topic !== topicFilter) return false;
      if (
        search.trim() &&
        !q.title.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [questions, difficultyFilter, topicFilter, search]);

  const activeQuestion = React.useMemo(
    () => questions.find((q) => q.id === selectedId) ?? filteredQuestions[0] ?? null,
    [questions, selectedId, filteredQuestions]
  );

  const activeCode = activeQuestion
    ? codeByQuestion[activeQuestion.id] ?? activeQuestion.starter_code_python
    : "";

  const questionSubmissions = React.useMemo(
    () =>
      activeQuestion
        ? submissions.filter((s) => s.question_id === activeQuestion.id)
        : [],
    [submissions, activeQuestion]
  );

  const handleSelectQuestion = (q: CodingQuestion) => {
    setSelectedId(q.id);
    setLatestResult(null);
  };

  const handleResetCode = () => {
    if (!activeQuestion) return;
    setCodeByQuestion((prev) => ({
      ...prev,
      [activeQuestion.id]: activeQuestion.starter_code_python,
    }));
    toast.success("Reset to starter template.");
  };

  const handleExecute = async (mode: "run" | "submit") => {
    if (!activeQuestion) return;
    setRunningMode(mode);
    setLatestResult(null);
    try {
      const res = await fetch("/api/coding/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_id: activeQuestion.id,
          source_code: activeCode,
          mode,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        if (json.code === "JUDGE0_NOT_CONFIGURED") {
          setConfigNotice(json.error);
        }
        toast.error(json.error || "Execution failed.");
        return;
      }

      setConfigNotice(null);
      setLatestResult(json.result as ExecutionResponse);
      if (mode === "submit" && json.submission) {
        setSubmissions((prev) => [json.submission as CodingSubmission, ...prev]);
      }

      if (json.result.status === "accepted") {
        toast.success(
          mode === "submit"
            ? "Accepted — all test cases passed!"
            : "Sample test cases passed."
        );
      } else {
        toast.error(statusLabel(json.result.status));
      }
    } catch {
      toast.error("Network error contacting execution service.");
    } finally {
      setRunningMode(null);
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab" && activeQuestion) {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = activeCode.slice(0, start) + "    " + activeCode.slice(end);
      setCodeByQuestion((prev) => ({ ...prev, [activeQuestion.id]: next }));
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">Python Coding Practice</h1>
          <p className="mt-1 text-xs text-ink-muted">
            {solvedIds.size} of {questions.length} problems solved · Isolated Judge0 execution
          </p>
        </div>
      </div>

      {configNotice && (
        <div className="flex items-start gap-2.5 rounded-md border border-warning/40 bg-warning-soft p-3 text-xs text-warning">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Execution Provider Configuration Needed</p>
            <p className="mt-0.5 opacity-90">{configNotice}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Problem List */}
        <Card className="lg:col-span-4 h-fit">
          <CardHeader className="space-y-3">
            <CardTitle>Problems ({filteredQuestions.length})</CardTitle>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search problems..."
                className="pl-8 h-8 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                className="h-8 text-xs"
                aria-label="Filter by difficulty"
              >
                <option value="all">All difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </Select>
              <Select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="h-8 text-xs"
                aria-label="Filter by topic"
              >
                <option value="all">All topics</option>
                {CODING_TOPICS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-2 max-h-[540px] overflow-y-auto space-y-1">
            {filteredQuestions.length === 0 ? (
              <p className="p-4 text-center text-xs text-ink-muted">
                No problems match your filters.
              </p>
            ) : (
              filteredQuestions.map((q) => {
                const isSelected = q.id === activeQuestion?.id;
                const isSolved = solvedIds.has(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleSelectQuestion(q)}
                    className={`w-full rounded-md px-3 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-accent-soft text-ink"
                        : "hover:bg-surface-subtle text-ink-secondary"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium">{q.title}</span>
                      {isSolved && <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-muted capitalize">
                      <span
                        className={
                          q.difficulty === "easy"
                            ? "text-success"
                            : q.difficulty === "medium"
                              ? "text-warning"
                              : "text-danger"
                        }
                      >
                        {q.difficulty}
                      </span>
                      <span>·</span>
                      <span>{q.topic.replace("_", " ")}</span>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Problem Details & Editor */}
        {!activeQuestion ? (
          <div className="lg:col-span-8">
            <EmptyState
              title="No coding problems available"
              description="Ask an administrator to publish coding problems or run the seed migration."
            />
          </div>
        ) : (
          <div className="lg:col-span-8 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{activeQuestion.title}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        activeQuestion.difficulty === "easy"
                          ? "success"
                          : activeQuestion.difficulty === "medium"
                            ? "warning"
                            : "danger"
                      }
                      className="capitalize"
                    >
                      {activeQuestion.difficulty}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {activeQuestion.topic.replace("_", " ")}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="problem">
                  <TabsList>
                    <TabsTrigger value="problem">Description</TabsTrigger>
                    <TabsTrigger value="submissions">
                      Submissions ({questionSubmissions.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="problem" className="space-y-4 text-xs">
                    <div className="whitespace-pre-line leading-relaxed text-ink-secondary">
                      {activeQuestion.description}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-md border border-line bg-canvas p-3">
                        <p className="mb-1.5 font-mono text-[11px] text-ink-muted">Sample Input</p>
                        <pre className="font-mono text-xs text-ink whitespace-pre-wrap">
                          {activeQuestion.sample_input}
                        </pre>
                      </div>
                      <div className="rounded-md border border-line bg-canvas p-3">
                        <p className="mb-1.5 font-mono text-[11px] text-ink-muted">Sample Output</p>
                        <pre className="font-mono text-xs text-ink whitespace-pre-wrap">
                          {activeQuestion.sample_output}
                        </pre>
                      </div>
                    </div>

                    {activeQuestion.explanation && (
                      <p className="text-ink-muted">
                        <span className="font-medium text-ink">Explanation:</span>{" "}
                        {activeQuestion.explanation}
                      </p>
                    )}

                    {activeQuestion.constraints.length > 0 && (
                      <div>
                        <p className="mb-1 font-medium text-ink">Constraints</p>
                        <ul className="list-disc pl-4 space-y-0.5 font-mono text-[11px] text-ink-muted">
                          {activeQuestion.constraints.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="submissions" className="space-y-2">
                    {questionSubmissions.length === 0 ? (
                      <p className="py-4 text-xs text-ink-muted">
                        No submissions for this problem yet.
                      </p>
                    ) : (
                      questionSubmissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between rounded-md border border-line bg-canvas px-3 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <Badge variant={statusBadgeVariant(sub.status)}>
                              {statusLabel(sub.status)}
                            </Badge>
                            <span className="font-mono text-ink-secondary">
                              {sub.passed_count}/{sub.total_count} passed
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-ink-muted font-mono">
                            {sub.execution_time_ms !== null && (
                              <span>{sub.execution_time_ms} ms</span>
                            )}
                            <span>{formatRelativeDate(sub.created_at)}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Python Editor */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between py-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-medium text-ink">Python 3</span>
                  <CardDescription>Reads from stdin, prints to stdout</CardDescription>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetCode}
                  className="h-7 text-xs"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <textarea
                  value={activeCode}
                  onChange={(e) =>
                    setCodeByQuestion((prev) => ({
                      ...prev,
                      [activeQuestion.id]: e.target.value,
                    }))
                  }
                  onKeyDown={handleEditorKeyDown}
                  spellCheck={false}
                  aria-label="Python code editor"
                  rows={14}
                  className="w-full rounded-md border border-line bg-canvas p-3 font-mono text-xs leading-relaxed text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                />

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={runningMode !== null}
                    onClick={() => handleExecute("run")}
                  >
                    <Play className="h-3.5 w-3.5" />
                    {runningMode === "run" ? "Running..." : "Run Sample Tests"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={runningMode !== null}
                    onClick={() => handleExecute("submit")}
                  >
                    <Send className="h-3.5 w-3.5" />
                    {runningMode === "submit" ? "Submitting..." : "Submit Solution"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Execution Output */}
            {latestResult && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <Badge variant={statusBadgeVariant(latestResult.status)}>
                      {statusLabel(latestResult.status)}
                    </Badge>
                    <span className="font-mono text-xs text-ink-secondary">
                      {latestResult.passedCount}/{latestResult.totalCount} test cases passed
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-ink-muted">
                    {latestResult.executionTimeMs !== null && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {latestResult.executionTimeMs} ms
                      </span>
                    )}
                    {latestResult.memoryKb !== null && (
                      <span>{Math.round(latestResult.memoryKb / 1024)} MB</span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {latestResult.stderr && (
                    <pre className="overflow-x-auto rounded-md border border-danger/30 bg-danger-soft p-3 font-mono text-[11px] text-danger">
                      {latestResult.stderr}
                    </pre>
                  )}

                  <div className="space-y-2">
                    {latestResult.testResults.map((tr) => (
                      <div
                        key={tr.index}
                        className="rounded-md border border-line bg-canvas p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-medium text-ink">
                            {tr.passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-danger" />
                            )}
                            Test Case {tr.index} {tr.is_hidden ? "(Hidden)" : "(Sample)"}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            {tr.status} {tr.time_ms !== null ? `· ${tr.time_ms} ms` : ""}
                          </span>
                        </div>
                        {!tr.is_hidden && !tr.passed && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1 font-mono text-[11px]">
                            <div>
                              <span className="text-ink-muted">Expected: </span>
                              <span className="text-ink">{tr.expected_output || "—"}</span>
                            </div>
                            <div>
                              <span className="text-ink-muted">Actual: </span>
                              <span className="text-danger">{tr.actual_output || "—"}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
