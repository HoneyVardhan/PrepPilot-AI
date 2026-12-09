"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  History,
  Info,
  Upload,
  XCircle,
} from "lucide-react";
import { TARGET_ROLES } from "@/config/navigation";
import type { ResumeAnalysisRecord } from "@/types/database";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, Progress } from "@/components/ui/progress";
import { Label, Select } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export function ResumeAnalyzerClient({
  initialAnalyses,
  defaultTargetRole,
}: {
  initialAnalyses: ResumeAnalysisRecord[];
  defaultTargetRole?: string | null;
}) {
  const [analyses, setAnalyses] = React.useState<ResumeAnalysisRecord[]>(initialAnalyses);
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialAnalyses[0]?.id ?? null
  );
  const [targetRole, setTargetRole] = React.useState<string>(
    defaultTargetRole && TARGET_ROLES.includes(defaultTargetRole as (typeof TARGET_ROLES)[number])
      ? defaultTargetRole
      : TARGET_ROLES[0]
  );
  const [file, setFile] = React.useState<File | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const selectedAnalysis = React.useMemo(
    () => analyses.find((a) => a.id === selectedId) ?? analyses[0] ?? null,
    [analyses, selectedId]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const chosen = e.target.files?.[0] ?? null;
    if (!chosen) {
      setFile(null);
      return;
    }
    if (chosen.type !== "application/pdf" && !chosen.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are accepted.");
      setFile(null);
      return;
    }
    if (chosen.size > 5 * 1024 * 1024) {
      setError("PDF size must be 5 MB or smaller.");
      setFile(null);
      return;
    }
    setFile(chosen);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError("Please select a PDF resume to analyze.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("target_role", targetRole);

      const res = await fetch("/api/resume/analyze", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Failed to analyze resume.");
        toast.error(json.error || "Resume analysis failed.");
        return;
      }

      const created = json.analysis as ResumeAnalysisRecord;
      setAnalyses((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setFile(null);
      toast.success("Resume analyzed and saved to your history.");
    } catch {
      setError("Network error while analyzing resume.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">AI Resume Analyzer</h1>
        <p className="mt-1 text-xs text-ink-muted">
          Upload a PDF resume to evaluate role alignment, technical skill extraction, formatting clarity, and skill gaps.
        </p>
      </div>

      {/* Upload & Role Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Analyze a Resume</CardTitle>
          <CardDescription>
            Text-based PDF up to 5 MB. Stored privately in your isolated account bucket.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAnalyze} className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5 space-y-1.5">
              <Label htmlFor="resumeFile">PDF Resume</Label>
              <label
                htmlFor="resumeFile"
                className="flex h-9 cursor-pointer items-center justify-between rounded-md border border-dashed border-line-strong bg-canvas px-3 text-xs text-ink-secondary hover:border-accent"
              >
                <span className="truncate flex items-center gap-2">
                  <Upload className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                  {file ? file.name : "Choose PDF file (max 5 MB)"}
                </span>
                {file && (
                  <span className="ml-2 font-mono text-[11px] text-ink-muted shrink-0">
                    {(file.size / 1024).toFixed(0)} KB
                  </span>
                )}
              </label>
              <input
                id="resumeFile"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <Label htmlFor="targetRole">Target Job Role</Label>
              <Select
                id="targetRole"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-3">
              <Button type="submit" className="w-full" disabled={uploading || !file}>
                {uploading ? "Analyzing PDF..." : "Run Analysis"}
              </Button>
            </div>
          </form>

          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft p-2.5 text-xs text-danger">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-4 flex items-start gap-2 rounded-md border border-line bg-surface-subtle px-3 py-2 text-[11px] text-ink-muted">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-accent" />
            <span>
              Indicative compatibility assessment: PrepPilot AI uses semantic analysis to estimate ATS readiness and role alignment. It is not an official score from any specific company&apos;s recruitment system.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Results & History */}
      {!selectedAnalysis ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No resume analyses yet"
          description="Upload your first PDF resume above to receive a structured breakdown of skills, formatting issues, and targeted improvements."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* History Sidebar */}
          <Card className="lg:col-span-3 h-fit">
            <CardHeader className="flex flex-row items-center gap-2">
              <History className="h-3.5 w-3.5 text-ink-muted" />
              <CardTitle>History ({analyses.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-2 space-y-1">
              {analyses.map((item) => {
                const active = item.id === selectedAnalysis.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full rounded-md px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-accent-soft text-ink"
                        : "hover:bg-surface-subtle text-ink-secondary"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium">
                        {item.resumes?.file_name || "Resume.pdf"}
                      </span>
                      <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                        {item.ats_score}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                      {item.target_role} · {formatDate(item.created_at)}
                    </p>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Main Analysis Panel */}
          <div className="lg:col-span-9 space-y-6">
            {/* Score Summary */}
            <Card>
              <CardContent className="pt-5 space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-ink">
                        {selectedAnalysis.resumes?.file_name || "Resume Analysis"}
                      </h2>
                      <Badge variant="accent">{selectedAnalysis.target_role}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Analyzed on {formatDate(selectedAnalysis.created_at)} · Indicative compatibility score
                    </p>
                  </div>
                  <div className="flex items-baseline gap-1.5 rounded-md border border-line bg-surface-subtle px-4 py-2">
                    <span className="text-3xl font-semibold tabular-nums text-ink">
                      {selectedAnalysis.ats_score}
                    </span>
                    <span className="text-xs text-ink-muted">/ 100</span>
                  </div>
                </div>

                {/* Category Scores */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                  {[
                    { label: "Formatting", val: selectedAnalysis.category_scores.formatting },
                    { label: "Skills Match", val: selectedAnalysis.category_scores.skills_match },
                    { label: "Impact", val: selectedAnalysis.category_scores.impact },
                    { label: "Clarity", val: selectedAnalysis.category_scores.clarity },
                    { label: "Completeness", val: selectedAnalysis.category_scores.completeness },
                  ].map((cat) => (
                    <div key={cat.label} className="rounded-md border border-line bg-canvas p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-ink-secondary">{cat.label}</span>
                        <span className="font-mono font-medium text-ink tabular-nums">{cat.val}</span>
                      </div>
                      <Progress value={cat.val} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Tabs defaultValue="recommendations">
              <TabsList className="w-full sm:w-auto flex-wrap">
                <TabsTrigger value="recommendations">Recommendations & Gaps</TabsTrigger>
                <TabsTrigger value="skills">Skills & Strength Audit</TabsTrigger>
                <TabsTrigger value="extracted">Extracted Sections</TabsTrigger>
              </TabsList>

              <TabsContent value="recommendations" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Prioritized Improvements</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {selectedAnalysis.recommendations.length === 0 ? (
                      <p className="text-xs text-ink-muted">No recommendations generated.</p>
                    ) : (
                      selectedAnalysis.recommendations.map((rec, idx) => (
                        <div
                          key={`${rec.area}-${idx}`}
                          className="rounded-md border border-line bg-canvas p-3 space-y-1"
                        >
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                rec.priority === "high"
                                  ? "danger"
                                  : rec.priority === "medium"
                                    ? "warning"
                                    : "default"
                              }
                            >
                              {rec.priority}
                            </Badge>
                            <span className="text-xs font-medium text-ink">{rec.area}</span>
                          </div>
                          <p className="text-xs text-ink-secondary leading-relaxed">
                            {rec.suggestion}
                          </p>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Role-Specific Skill Gaps</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-1.5">
                      {selectedAnalysis.role_skill_gaps.length === 0 ? (
                        <p className="text-xs text-ink-muted">No major skill gaps flagged.</p>
                      ) : (
                        selectedAnalysis.role_skill_gaps.map((skill) => (
                          <Badge key={skill} variant="warning">
                            {skill}
                          </Badge>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Missing Info & Formatting Issues</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-xs text-ink-secondary">
                      {[...selectedAnalysis.missing_information, ...selectedAnalysis.formatting_issues].length === 0 ? (
                        <p className="text-ink-muted">No formatting or completeness issues detected.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {selectedAnalysis.missing_information.map((m, i) => (
                            <li key={`m-${i}`} className="flex items-start gap-2">
                              <AlertCircle className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5" />
                              <span>{m}</span>
                            </li>
                          ))}
                          {selectedAnalysis.formatting_issues.map((f, i) => (
                            <li key={`f-${i}`} className="flex items-start gap-2">
                              <XCircle className="h-3.5 w-3.5 text-danger shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="skills" className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Strengths</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-xs text-ink-secondary">
                        {selectedAnalysis.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle>Weaknesses</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-xs text-ink-secondary">
                        {selectedAnalysis.weaknesses.map((w, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <XCircle className="h-3.5 w-3.5 text-danger shrink-0 mt-0.5" />
                            <span>{w}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Extracted Skills</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="mb-2 text-xs font-medium text-ink-muted">Technical Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedAnalysis.technical_skills.map((s) => (
                          <Badge key={s} variant="accent">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-medium text-ink-muted">Soft Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedAnalysis.soft_skills.length === 0 ? (
                          <span className="text-xs text-ink-muted">None explicitly stated</span>
                        ) : (
                          selectedAnalysis.soft_skills.map((s) => (
                            <Badge key={s}>{s}</Badge>
                          ))
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="extracted" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Education</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {selectedAnalysis.education.length === 0 ? (
                      <p className="text-xs text-ink-muted">No education entries extracted.</p>
                    ) : (
                      selectedAnalysis.education.map((edu, i) => (
                        <div key={i} className="rounded-md border border-line bg-canvas p-3">
                          <p className="text-xs font-medium text-ink">{edu.degree}</p>
                          <p className="text-xs text-ink-muted">
                            {edu.institution} {edu.duration ? `· ${edu.duration}` : ""}
                          </p>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Experience & Projects</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedAnalysis.experience.map((exp, i) => (
                      <div key={`exp-${i}`} className="rounded-md border border-line bg-canvas p-3 space-y-1">
                        <p className="text-xs font-medium text-ink">
                          {exp.role} — {exp.organization}
                        </p>
                        {exp.duration && <p className="text-[11px] text-ink-muted">{exp.duration}</p>}
                        {exp.highlights && exp.highlights.length > 0 && (
                          <ul className="list-disc pl-4 text-xs text-ink-secondary space-y-0.5">
                            {exp.highlights.map((h, j) => (
                              <li key={j}>{h}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                    {selectedAnalysis.projects.map((proj, i) => (
                      <div key={`proj-${i}`} className="rounded-md border border-line bg-canvas p-3 space-y-1.5">
                        <p className="text-xs font-medium text-ink">{proj.name}</p>
                        <p className="text-xs text-ink-secondary">{proj.summary}</p>
                        {proj.tech_stack && proj.tech_stack.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {proj.tech_stack.map((t) => (
                              <Badge key={t} variant="outline">
                                {t}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      )}
    </div>
  );
}
