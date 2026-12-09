"use client";

import * as React from "react";
import { Building2, Code2, Plus, Shield, Trash2, Users } from "lucide-react";
import { CODING_TOPICS, INTERVIEW_CATEGORIES } from "@/config/navigation";
import type {
  AdminAuditLog,
  CodingQuestion,
  CodingTopic,
  Company,
  DifficultyLevel,
  InterviewBankQuestion,
  InterviewCategory,
  Profile,
} from "@/types/database";
import { formatDate, formatRelativeDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export function AdminClient({
  currentAdminId,
  initialUsers,
  initialCompanies,
  initialInterviewQuestions,
  initialCodingQuestions,
  stats,
  auditLogs,
}: {
  currentAdminId: string;
  initialUsers: Profile[];
  initialCompanies: Company[];
  initialInterviewQuestions: InterviewBankQuestion[];
  initialCodingQuestions: CodingQuestion[];
  stats: {
    resumeCount: number;
    interviewCount: number;
    submissionCount: number;
  };
  auditLogs: AdminAuditLog[];
}) {
  const [users, setUsers] = React.useState<Profile[]>(initialUsers);
  const [companies, setCompanies] = React.useState<Company[]>(initialCompanies);
  const [interviewQs, setInterviewQs] = React.useState<InterviewBankQuestion[]>(
    initialInterviewQuestions
  );
  const [codingQs, setCodingQs] = React.useState<CodingQuestion[]>(initialCodingQuestions);
  const [userSearch, setUserSearch] = React.useState("");

  // Company form
  const [cName, setCName] = React.useState("");
  const [cIndustry, setCIndustry] = React.useState("Software & Technology");
  const [cTier, setCTier] = React.useState<"standard" | "moderate" | "selective">("moderate");
  const [cOverview, setCOverview] = React.useState("");
  const [cProcess, setCProcess] = React.useState("Online Coding, Technical Rounds, HR");
  const [cFocus, setCFocus] = React.useState("DSA, System Design, Core CS");

  // Interview question form
  const [iqCategory, setIqCategory] = React.useState<InterviewCategory>("technical");
  const [iqDifficulty, setIqDifficulty] = React.useState<DifficultyLevel>("medium");
  const [iqRole, setIqRole] = React.useState("Software Engineer");
  const [iqText, setIqText] = React.useState("");
  const [iqFocus, setIqFocus] = React.useState("");

  // Coding question form
  const [cqTitle, setCqTitle] = React.useState("");
  const [cqDifficulty, setCqDifficulty] = React.useState<DifficultyLevel>("easy");
  const [cqTopic, setCqTopic] = React.useState<CodingTopic>("arrays");
  const [cqDesc, setCqDesc] = React.useState("");
  const [cqSampleIn, setCqSampleIn] = React.useState("");
  const [cqSampleOut, setCqSampleOut] = React.useState("");
  const [cqStarter, setCqStarter] = React.useState(
    'import sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    # TODO\n\nif __name__ == "__main__":\n    solve()\n'
  );

  const filteredUsers = React.useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.full_name.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const handleToggleRole = async (targetUser: Profile) => {
    const nextRole = targetUser.role === "admin" ? "student" : "admin";
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: targetUser.id, role: nextRole }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to update role.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? (json.profile as Profile) : u))
      );
      toast.success(`Updated ${targetUser.email} to ${nextRole}.`);
    } catch {
      toast.error("Network error updating user role.");
    }
  };

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cName,
          industry: cIndustry,
          difficulty_tier: cTier,
          overview: cOverview,
          hiring_process: cProcess.split(",").map((s) => s.trim()).filter(Boolean),
          focus_areas: cFocus.split(",").map((s) => s.trim()).filter(Boolean),
          is_active: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to add company.");
        return;
      }
      setCompanies((prev) => [...prev, json.company as Company]);
      setCName("");
      setCOverview("");
      toast.success("Company added.");
    } catch {
      toast.error("Network error adding company.");
    }
  };

  const handleDeleteCompany = async (id: string) => {
    const res = await fetch(`/api/admin/companies?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to delete company.");
      return;
    }
    setCompanies((prev) => prev.filter((c) => c.id !== id));
    toast.success("Company removed.");
  };

  const handleAddInterviewQ = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "interview",
        payload: {
          category: iqCategory,
          difficulty: iqDifficulty,
          role_tag: iqRole,
          question_text: iqText,
          expected_focus: iqFocus,
          is_active: true,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Failed to add question.");
      return;
    }
    setInterviewQs((prev) => [json.question as InterviewBankQuestion, ...prev]);
    setIqText("");
    setIqFocus("");
    toast.success("Interview question added to bank.");
  };

  const handleAddCodingQ = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "coding",
        payload: {
          title: cqTitle,
          difficulty: cqDifficulty,
          topic: cqTopic,
          description: cqDesc,
          constraints: ["1 <= n <= 10^4"],
          sample_input: cqSampleIn,
          sample_output: cqSampleOut,
          explanation: "",
          starter_code_python: cqStarter,
          test_cases: [
            { input: cqSampleIn, expected_output: cqSampleOut, is_hidden: false },
          ],
          is_active: true,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Failed to add coding problem.");
      return;
    }
    setCodingQs((prev) => [json.question as CodingQuestion, ...prev]);
    setCqTitle("");
    setCqDesc("");
    setCqSampleIn("");
    setCqSampleOut("");
    toast.success("Coding problem published.");
  };

  const handleDeleteQuestion = async (kind: "interview" | "coding", id: string) => {
    const res = await fetch(`/api/admin/questions?kind=${kind}&id=${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete question.");
      return;
    }
    if (kind === "interview") {
      setInterviewQs((prev) => prev.filter((q) => q.id !== id));
    } else {
      setCodingQs((prev) => prev.filter((q) => q.id !== id));
    }
    toast.success("Question deleted.");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Admin Console</h1>
        <p className="mt-1 text-xs text-ink-muted">
          Server-authorized platform administration for users, companies, and curated question banks.
        </p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-ink-muted">Registered Users</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{users.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-ink-muted">Resume Analyses</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.resumeCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-ink-muted">Mock Interviews</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.interviewCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-ink-muted">Coding Submissions</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.submissionCount}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="users">
        <TabsList className="flex-wrap">
          <TabsTrigger value="users">
            <Users className="h-3.5 w-3.5 mr-1.5" />
            Users ({users.length})
          </TabsTrigger>
          <TabsTrigger value="companies">
            <Building2 className="h-3.5 w-3.5 mr-1.5" />
            Companies ({companies.length})
          </TabsTrigger>
          <TabsTrigger value="questions">
            <Code2 className="h-3.5 w-3.5 mr-1.5" />
            Question Bank
          </TabsTrigger>
          <TabsTrigger value="audit">
            <Shield className="h-3.5 w-3.5 mr-1.5" />
            Audit Logs
          </TabsTrigger>
        </TabsList>

        {/* User Management */}
        <TabsContent value="users">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Manage registered student and admin accounts.</CardDescription>
              </div>
              <Input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name or email..."
                className="sm:w-64 h-8 text-xs"
              />
            </CardHeader>
            <CardContent className="space-y-2">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-md border border-line bg-canvas px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink">
                        {u.full_name || "Unnamed User"}
                      </span>
                      <Badge variant={u.role === "admin" ? "accent" : "default"}>
                        {u.role}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-ink-muted">
                      {u.email} · {u.target_role || "No target role"} · Joined {formatDate(u.created_at)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={u.id === currentAdminId}
                    onClick={() => handleToggleRole(u)}
                  >
                    {u.role === "admin" ? "Set Student" : "Promote Admin"}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Company Management */}
        <TabsContent value="companies" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Add Company Preparation Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddCompany} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="cName">Company Name</Label>
                  <Input
                    id="cName"
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cInd">Industry</Label>
                  <Input
                    id="cInd"
                    required
                    value={cIndustry}
                    onChange={(e) => setCIndustry(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cTier">Selectivity Tier</Label>
                  <Select
                    id="cTier"
                    value={cTier}
                    onChange={(e) =>
                      setCTier(e.target.value as "standard" | "moderate" | "selective")
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="moderate">Moderate</option>
                    <option value="selective">Selective</option>
                  </Select>
                </div>
                <div className="space-y-1 sm:col-span-3">
                  <Label htmlFor="cOv">Overview</Label>
                  <Textarea
                    id="cOv"
                    required
                    rows={2}
                    value={cOverview}
                    onChange={(e) => setCOverview(e.target.value)}
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="cProc">Hiring Process (comma-separated)</Label>
                  <Input
                    id="cProc"
                    value={cProcess}
                    onChange={(e) => setCProcess(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cFocus">Focus Areas (comma-separated)</Label>
                  <Input
                    id="cFocus"
                    value={cFocus}
                    onChange={(e) => setCFocus(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-3 flex justify-end">
                  <Button type="submit" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                    Add Company
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 space-y-2">
              {companies.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-line bg-canvas px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink">{c.name}</span>
                      <Badge variant="outline">{c.difficulty_tier}</Badge>
                      <span className="text-ink-muted">{c.industry}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-muted">{c.overview}</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteCompany(c.id)}
                    className="text-ink-muted hover:text-danger"
                    aria-label={`Delete ${c.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Question Management */}
        <TabsContent value="questions" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Add Interview Question */}
            <Card>
              <CardHeader>
                <CardTitle>Add Interview Bank Question</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddInterviewQ} className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <Select
                      value={iqCategory}
                      onChange={(e) => setIqCategory(e.target.value as InterviewCategory)}
                    >
                      {INTERVIEW_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </Select>
                    <Select
                      value={iqDifficulty}
                      onChange={(e) => setIqDifficulty(e.target.value as DifficultyLevel)}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </Select>
                    <Input
                      value={iqRole}
                      onChange={(e) => setIqRole(e.target.value)}
                      placeholder="Role tag"
                      required
                    />
                  </div>
                  <Textarea
                    required
                    rows={3}
                    value={iqText}
                    onChange={(e) => setIqText(e.target.value)}
                    placeholder="Interview question prompt..."
                  />
                  <Input
                    required
                    value={iqFocus}
                    onChange={(e) => setIqFocus(e.target.value)}
                    placeholder="Expected evaluation focus..."
                  />
                  <Button type="submit" size="sm">
                    Add Interview Question
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Add Coding Problem */}
            <Card>
              <CardHeader>
                <CardTitle>Add Coding Practice Problem</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddCodingQ} className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      className="col-span-1"
                      required
                      value={cqTitle}
                      onChange={(e) => setCqTitle(e.target.value)}
                      placeholder="Problem title"
                    />
                    <Select
                      value={cqDifficulty}
                      onChange={(e) => setCqDifficulty(e.target.value as DifficultyLevel)}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </Select>
                    <Select
                      value={cqTopic}
                      onChange={(e) => setCqTopic(e.target.value as CodingTopic)}
                    >
                      {CODING_TOPICS.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Textarea
                    required
                    rows={2}
                    value={cqDesc}
                    onChange={(e) => setCqDesc(e.target.value)}
                    placeholder="Problem statement and stdin/stdout format..."
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      required
                      value={cqSampleIn}
                      onChange={(e) => setCqSampleIn(e.target.value)}
                      placeholder="Sample stdin"
                    />
                    <Input
                      required
                      value={cqSampleOut}
                      onChange={(e) => setCqSampleOut(e.target.value)}
                      placeholder="Expected stdout"
                    />
                  </div>
                  <Textarea
                    rows={3}
                    value={cqStarter}
                    onChange={(e) => setCqStarter(e.target.value)}
                    className="font-mono text-[11px]"
                  />
                  <Button type="submit" size="sm">
                    Publish Coding Problem
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Interview Questions ({interviewQs.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-80 overflow-y-auto">
                {interviewQs.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-start justify-between gap-2 rounded-md border border-line bg-canvas p-2.5 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="text-ink">{q.question_text}</p>
                      <p className="text-[11px] text-ink-muted">
                        {q.category} · {q.difficulty} · {q.role_tag}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-ink-muted hover:text-danger shrink-0"
                      onClick={() => handleDeleteQuestion("interview", q.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Coding Questions ({codingQs.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-80 overflow-y-auto">
                {codingQs.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-line bg-canvas p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-ink">{q.title}</p>
                      <p className="text-[11px] text-ink-muted capitalize">
                        {q.difficulty} · {q.topic.replace("_", " ")}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-ink-muted hover:text-danger shrink-0"
                      onClick={() => handleDeleteQuestion("coding", q.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Audit Logs */}
        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle>Recent Admin Audit Logs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {auditLogs.length === 0 ? (
                <p className="text-xs text-ink-muted">No admin actions recorded yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-md border border-line bg-canvas px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-medium text-ink">{log.action}</span>
                      <span className="ml-2 text-ink-muted">
                        ({log.target_type})
                      </span>
                    </div>
                    <span className="text-[11px] text-ink-muted">
                      {formatRelativeDate(log.created_at)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
