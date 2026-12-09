"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/env";
import { EXPERIENCE_LEVELS, TARGET_ROLES } from "@/config/navigation";
import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { toast } from "sonner";

export default function SignupPage() {
  const router = useRouter();
  const supabaseReady = getSupabaseEnv().isConfigured;

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [college, setCollege] = React.useState("");
  const [degree, setDegree] = React.useState("");
  const [branch, setBranch] = React.useState("");
  const [graduationYear, setGraduationYear] = React.useState("2027");
  const [targetRole, setTargetRole] = React.useState<string>(TARGET_ROLES[0]);
  const [experienceLevel, setExperienceLevel] = React.useState<string>(EXPERIENCE_LEVELS[0]);

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [verificationSent, setVerificationSent] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabaseReady) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          data: {
            full_name: fullName.trim(),
            college: college.trim() || null,
            degree: degree.trim() || null,
            branch: branch.trim() || null,
            graduation_year: graduationYear.trim() || null,
            target_role: targetRole,
            experience_level: experienceLevel,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        toast.success("Account created. Welcome to PrepPilot AI.");
        router.push("/dashboard");
        router.refresh();
      } else {
        setVerificationSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="flex h-14 items-center justify-between border-b border-line px-4 sm:px-6">
        <BrandMark href="/" />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-ink">
              Create your student workspace
            </h1>
            <p className="text-xs text-ink-muted">
              Set up your academic and target role profile to personalize your preparation.
            </p>
          </div>

          {!supabaseReady && (
            <div className="rounded-md border border-warning/40 bg-warning-soft p-3 text-xs text-warning">
              Supabase environment variables are missing. Configure{" "}
              <code className="font-mono">.env.local</code> before creating accounts.
            </div>
          )}

          {verificationSent ? (
            <Card>
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-center gap-2 text-success">
                  <CheckCircle2 className="h-5 w-5" />
                  <h2 className="text-sm font-semibold text-ink">Check your email</h2>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  We sent a confirmation link to <span className="font-medium text-ink">{email}</span>. Open that link to activate your account and enter the dashboard.
                </p>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/login">Back to login</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-5">
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <div className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft p-2.5 text-xs text-danger">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="fullName">Full name</Label>
                      <Input
                        id="fullName"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Sharma"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email address</Label>
                      <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@university.edu"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="password">Password (min 8 chars)</Label>
                      <Input
                        id="password"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a strong password"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="college">College / University</Label>
                      <Input
                        id="college"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="NIT / IIT / State University"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="degree">Degree</Label>
                      <Input
                        id="degree"
                        value={degree}
                        onChange={(e) => setDegree(e.target.value)}
                        placeholder="B.Tech / B.E. / MCA"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="branch">Branch / Major</Label>
                      <Input
                        id="branch"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        placeholder="Computer Science"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="gradYear">Graduation year</Label>
                      <Input
                        id="gradYear"
                        type="number"
                        min={2020}
                        max={2035}
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="targetRole">Target role</Label>
                      <Select
                        id="targetRole"
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                      >
                        {TARGET_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="expLevel">Experience level</Label>
                      <Select
                        id="expLevel"
                        value={experienceLevel}
                        onChange={(e) => setExperienceLevel(e.target.value)}
                      >
                        {EXPERIENCE_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Creating account..." : "Create Account"}
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <p className="text-center text-xs text-ink-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-accent hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
