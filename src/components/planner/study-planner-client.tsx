"use client";

import * as React from "react";
import {
  CalendarCheck2,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { STUDY_CATEGORIES, TARGET_ROLES } from "@/config/navigation";
import type { Company, StudyCategory, StudyPlan, StudyTask } from "@/types/database";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { EmptyState, Progress } from "@/components/ui/progress";
import { toast } from "sonner";

export function StudyPlannerClient({
  companies,
  initialPlan,
  initialTasks,
  defaultRole,
}: {
  companies: Company[];
  initialPlan: StudyPlan | null;
  initialTasks: StudyTask[];
  defaultRole?: string | null;
}) {
  const [plan, setPlan] = React.useState<StudyPlan | null>(initialPlan);
  const [tasks, setTasks] = React.useState<StudyTask[]>(initialTasks);

  // Plan generator form
  const [targetCompany, setTargetCompany] = React.useState(
    initialPlan?.target_company || companies[0]?.name || "General Tech"
  );
  const [targetRole, setTargetRole] = React.useState(
    initialPlan?.target_role || defaultRole || TARGET_ROLES[0]
  );
  const [durationWeeks, setDurationWeeks] = React.useState(
    initialPlan?.duration_weeks || 4
  );
  const [currentLevel, setCurrentLevel] = React.useState(
    initialPlan?.current_level || "intermediate"
  );
  const [dailyHours, setDailyHours] = React.useState(
    Number(initialPlan?.daily_hours || 2)
  );
  const [generating, setGenerating] = React.useState(false);

  // Filters
  const [selectedWeek, setSelectedWeek] = React.useState<string>("all");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");

  // Task Modal (Create / Edit)
  const [taskModalOpen, setTaskModalOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<StudyTask | null>(null);
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDesc, setTaskDesc] = React.useState("");
  const [taskCategory, setTaskCategory] = React.useState<StudyCategory>("data_structures");
  const [taskWeek, setTaskWeek] = React.useState(1);
  const [taskDay, setTaskDay] = React.useState(1);
  const [taskDueDate, setTaskDueDate] = React.useState("");
  const [taskMinutes, setTaskMinutes] = React.useState(45);
  const [savingTask, setSavingTask] = React.useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = React.useState<StudyTask | null>(null);

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const completionPct =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredTasks = React.useMemo(() => {
    return tasks.filter((t) => {
      if (selectedWeek !== "all" && t.week_number !== Number(selectedWeek)) return false;
      if (selectedCategory !== "all" && t.category !== selectedCategory) return false;
      return true;
    });
  }, [tasks, selectedWeek, selectedCategory]);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch("/api/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_company: targetCompany,
          target_role: targetRole,
          duration_weeks: durationWeeks,
          current_level: currentLevel,
          daily_hours: dailyHours,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to generate study plan.");
        return;
      }
      setPlan(json.plan as StudyPlan);
      setTasks((json.tasks as StudyTask[]) ?? []);
      setSelectedWeek("all");
      toast.success("Study plan generated and saved.");
    } catch {
      toast.error("Network error generating study plan.");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleTask = async (task: StudyTask) => {
    const nextStatus = task.status === "completed" ? "pending" : "completed";
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );
    try {
      const res = await fetch(`/api/planner/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
        toast.error(json.error || "Failed to update task.");
        return;
      }
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? (json.task as StudyTask) : t))
      );
    } catch {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      toast.error("Network error updating task.");
    }
  };

  const openNewTaskModal = () => {
    setEditingTask(null);
    setTaskTitle("");
    setTaskDesc("");
    setTaskCategory("data_structures");
    setTaskWeek(selectedWeek !== "all" ? Number(selectedWeek) : 1);
    setTaskDay(1);
    setTaskDueDate("");
    setTaskMinutes(45);
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: StudyTask) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDesc(task.description || "");
    setTaskCategory(task.category);
    setTaskWeek(task.week_number);
    setTaskDay(task.day_number);
    setTaskDueDate(task.due_date || "");
    setTaskMinutes(task.estimated_minutes);
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan) return;
    setSavingTask(true);
    try {
      if (editingTask) {
        const res = await fetch(`/api/planner/tasks/${editingTask.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: taskTitle,
            description: taskDesc || null,
            category: taskCategory,
            due_date: taskDueDate || null,
            estimated_minutes: taskMinutes,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json.error || "Failed to update task.");
          return;
        }
        setTasks((prev) =>
          prev.map((t) => (t.id === editingTask.id ? (json.task as StudyTask) : t))
        );
        toast.success("Task updated.");
      } else {
        const res = await fetch("/api/planner/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plan_id: plan.id,
            title: taskTitle,
            description: taskDesc || null,
            category: taskCategory,
            week_number: taskWeek,
            day_number: taskDay,
            due_date: taskDueDate || null,
            estimated_minutes: taskMinutes,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json.error || "Failed to create task.");
          return;
        }
        setTasks((prev) => [...prev, json.task as StudyTask]);
        toast.success("Task added to plan.");
      }
      setTaskModalOpen(false);
    } catch {
      toast.error("Network error saving task.");
    } finally {
      setSavingTask(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/planner/tasks/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Failed to delete task.");
        return;
      }
      setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      toast.success("Task removed.");
      setDeleteTarget(null);
    } catch {
      toast.error("Network error deleting task.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">AI Study Planner</h1>
          <p className="mt-1 text-xs text-ink-muted">
            Structured daily and weekly preparation roadmaps tailored to your timeline and role.
          </p>
        </div>
        {plan && (
          <Button size="sm" variant="outline" onClick={openNewTaskModal}>
            <Plus className="h-3.5 w-3.5" />
            Add Custom Task
          </Button>
        )}
      </div>

      {/* Plan Generator Form */}
      <Card>
        <CardHeader>
          <CardTitle>{plan ? "Regenerate Study Plan" : "Generate Your Study Plan"}</CardTitle>
          <CardDescription>
            AI structures daily tasks across aptitude, programming, DSA, core CS, technical/HR interviews, and resume updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGeneratePlan} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="planCompany">Target Company</Label>
              <Select
                id="planCompany"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
              >
                <option value="General Tech">General Tech</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="planRole">Target Role</Label>
              <Input
                id="planRole"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="planWeeks">Duration (Weeks)</Label>
              <Select
                id="planWeeks"
                value={String(durationWeeks)}
                onChange={(e) => setDurationWeeks(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 6, 8, 12].map((w) => (
                  <option key={w} value={w}>
                    {w} {w === 1 ? "week" : "weeks"}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="planLevel">Skill Level</Label>
              <Select
                id="planLevel"
                value={currentLevel}
                onChange={(e) => setCurrentLevel(e.target.value)}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="planHours">Daily Hours</Label>
              <Select
                id="planHours"
                value={String(dailyHours)}
                onChange={(e) => setDailyHours(Number(e.target.value))}
              >
                {[1, 1.5, 2, 3, 4, 6].map((h) => (
                  <option key={h} value={h}>
                    {h} hrs/day
                  </option>
                ))}
              </Select>
            </div>

            <Button type="submit" disabled={generating} className="w-full">
              <RefreshCw className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`} />
              {generating ? "Building..." : plan ? "Regenerate" : "Generate Plan"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {!plan ? (
        <EmptyState
          icon={<CalendarCheck2 className="h-5 w-5" />}
          title="No active study plan yet"
          description="Configure your timeline and daily study availability above to generate an actionable preparation schedule."
        />
      ) : (
        <div className="space-y-6">
          {/* Active Plan Progress */}
          <Card>
            <CardContent className="pt-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-ink">{plan.title}</h2>
                  <p className="text-xs text-ink-muted">
                    {plan.target_role} · {plan.target_company} · {plan.duration_weeks} weeks · {plan.daily_hours}h/day
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-lg font-semibold text-ink tabular-nums">
                    {completionPct}%
                  </span>
                  <p className="text-[11px] text-ink-muted">
                    {completedCount} of {tasks.length} tasks completed
                  </p>
                </div>
              </div>
              <Progress value={completionPct} className="h-2" />

              {plan.weekly_goals.length > 0 && (
                <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4">
                  {plan.weekly_goals.map((wg) => (
                    <div
                      key={wg.week}
                      className="rounded-md border border-line bg-canvas p-3 space-y-1"
                    >
                      <p className="font-mono text-[11px] text-accent">Week {wg.week}</p>
                      <p className="text-xs font-medium text-ink leading-snug">{wg.goal}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Task List + Filters */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Daily & Weekly Tasks ({filteredTasks.length})</CardTitle>
                <CardDescription>Click the circle to mark tasks completed, or edit deadlines.</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={selectedWeek}
                  onChange={(e) => setSelectedWeek(e.target.value)}
                  className="h-8 w-32 text-xs"
                  aria-label="Filter by week"
                >
                  <option value="all">All weeks</option>
                  {Array.from({ length: plan.duration_weeks }, (_, i) => i + 1).map((w) => (
                    <option key={w} value={String(w)}>
                      Week {w}
                    </option>
                  ))}
                </Select>
                <Select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-8 w-44 text-xs"
                  aria-label="Filter by category"
                >
                  <option value="all">All categories</option>
                  {STUDY_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {filteredTasks.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  No tasks match the current week/category filter.
                </p>
              ) : (
                filteredTasks.map((task) => {
                  const done = task.status === "completed";
                  return (
                    <div
                      key={task.id}
                      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-md border border-line bg-canvas px-3.5 py-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task)}
                          aria-label={done ? "Mark task incomplete" : "Mark task complete"}
                          className="mt-0.5 text-ink-muted hover:text-accent cursor-pointer shrink-0"
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-success" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <div className="min-w-0 space-y-0.5">
                          <p
                            className={`text-xs font-medium ${
                              done ? "line-through text-ink-muted" : "text-ink"
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-[11px] text-ink-secondary">{task.description}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-ink-muted">
                            <span>
                              W{task.week_number}·D{task.day_number}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {task.estimated_minutes}m
                            </span>
                            {task.due_date && <span>Due {formatDate(task.due_date)}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <Badge variant="outline" className="capitalize">
                          {task.category.replace(/_/g, " ")}
                        </Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-ink-muted hover:text-ink"
                          onClick={() => openEditTaskModal(task)}
                          aria-label="Edit task"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-ink-muted hover:text-danger"
                          onClick={() => setDeleteTarget(task)}
                          aria-label="Delete task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create / Edit Task Dialog */}
      <Dialog open={taskModalOpen} onOpenChange={setTaskModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTask ? "Edit Study Task" : "Add Study Task"}</DialogTitle>
            <DialogDescription>
              Customize task details, time estimate, and target due date.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTask} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tTitle">Task Title</Label>
              <Input
                id="tTitle"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Revise Graph BFS/DFS patterns"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tDesc">Notes / Description</Label>
              <Textarea
                id="tDesc"
                rows={3}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tCat">Category</Label>
                <Select
                  id="tCat"
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value as StudyCategory)}
                >
                  {STUDY_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tMin">Estimated Minutes</Label>
                <Input
                  id="tMin"
                  type="number"
                  min={5}
                  max={600}
                  value={taskMinutes}
                  onChange={(e) => setTaskMinutes(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {!editingTask && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="tWeek">Week</Label>
                    <Input
                      id="tWeek"
                      type="number"
                      min={1}
                      max={24}
                      value={taskWeek}
                      onChange={(e) => setTaskWeek(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tDay">Day (1-7)</Label>
                    <Input
                      id="tDay"
                      type="number"
                      min={1}
                      max={7}
                      value={taskDay}
                      onChange={(e) => setTaskDay(Number(e.target.value))}
                    />
                  </div>
                </>
              )}
              <div className={editingTask ? "col-span-3 space-y-1.5" : "space-y-1.5"}>
                <Label htmlFor="tDue">Due Date</Label>
                <Input
                  id="tDue"
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTaskModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingTask}>
                {savingTask ? "Saving..." : editingTask ? "Save Changes" : "Add Task"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete study task?</DialogTitle>
            <DialogDescription>
              This permanently removes &ldquo;{deleteTarget?.title}&rdquo; from your study plan.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteTask}>
              Delete Task
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
