"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { EXPERIENCE_LEVELS, TARGET_ROLES } from "@/config/navigation";
import type { Profile } from "@/types/database";
import { useTheme } from "@/components/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { toast } from "sonner";

export function SettingsClient({ profile }: { profile: Profile | null }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const [fullName, setFullName] = React.useState(profile?.full_name || "");
  const [college, setCollege] = React.useState(profile?.college || "");
  const [degree, setDegree] = React.useState(profile?.degree || "");
  const [branch, setBranch] = React.useState(profile?.branch || "");
  const [graduationYear, setGraduationYear] = React.useState(
    profile?.graduation_year ? String(profile.graduation_year) : "2027"
  );
  const [targetRole, setTargetRole] = React.useState(
    profile?.target_role || TARGET_ROLES[0]
  );
  const [experienceLevel, setExperienceLevel] = React.useState(
    profile?.experience_level || EXPERIENCE_LEVELS[0]
  );
  const [preferredCompaniesText, setPreferredCompaniesText] = React.useState(
    (profile?.preferred_companies || []).join(", ")
  );
  const [saving, setSaving] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const companies = preferredCompaniesText
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 12);

      const gradNum = graduationYear.trim() ? Number(graduationYear) : null;

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          college: college || null,
          degree: degree || null,
          branch: branch || null,
          graduation_year: gradNum && Number.isFinite(gradNum) ? gradNum : null,
          target_role: targetRole,
          experience_level: experienceLevel,
          preferred_companies: companies,
          onboarding_completed: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to update profile.");
        return;
      }
      toast.success("Profile updated.");
      router.refresh();
    } catch {
      toast.error("Network error saving profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Profile & Settings</h1>
        <p className="mt-1 text-xs text-ink-muted">
          Keep your academic details and placement target up to date to personalize AI mentoring and study plans.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Student Profile</CardTitle>
            <CardDescription>{profile?.email}</CardDescription>
          </div>
          <Badge variant="outline" className="capitalize">
            Role: {profile?.role || "student"}
          </Badge>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input
                  id="fullName"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="college">College / University</Label>
                <Input
                  id="college"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="degree">Degree</Label>
                <Input
                  id="degree"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="branch">Branch / Specialization</Label>
                <Input
                  id="branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gradYear">Graduation Year</Label>
                <Input
                  id="gradYear"
                  type="number"
                  min={2000}
                  max={2040}
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="targetRole">Target Role</Label>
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

              <div className="space-y-1.5">
                <Label htmlFor="expLevel">Experience Level</Label>
                <Select
                  id="expLevel"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                >
                  {EXPERIENCE_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prefCompanies">
                  Preferred Companies (comma-separated)
                </Label>
                <Input
                  id="prefCompanies"
                  value={preferredCompaniesText}
                  onChange={(e) => setPreferredCompaniesText(e.target.value)}
                  placeholder="Google, Stripe, Atlassian, Razorpay"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Profile"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose your preferred interface theme.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Button
            type="button"
            variant={theme === "dark" ? "default" : "outline"}
            size="sm"
            onClick={() => setTheme("dark")}
          >
            Dark Theme
          </Button>
          <Button
            type="button"
            variant={theme === "light" ? "default" : "outline"}
            size="sm"
            onClick={() => setTheme("light")}
          >
            Light Theme
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
