import * as React from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { getAuthContext } from "@/lib/supabase/server";
import { AppShell } from "./app-shell";
import { BrandMark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Profile } from "@/types/database";

async function AuthenticatedContent({
  requireAdmin = false,
  render,
}: {
  requireAdmin?: boolean;
  render: (ctx: { userId: string; email: string | null; profile: Profile | null }) => Promise<React.ReactNode> | React.ReactNode;
}) {
  await io();
  const auth = await getAuthContext();

  if (!auth.supabaseConfigured) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas text-ink">
        <header className="flex h-14 items-center justify-between border-b border-line px-4 sm:px-6">
          <BrandMark href="/" />
          <ThemeToggle />
        </header>
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 py-12">
          <Card className="w-full">
            <CardHeader>
              <div className="flex items-center gap-2 text-warning">
                <AlertTriangle className="h-4 w-4" />
                <CardTitle>Supabase Configuration Required</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs text-ink-secondary leading-relaxed">
              <p>
                This workspace requires Supabase PostgreSQL and Authentication credentials before loading student records.
              </p>
              <div className="rounded-md border border-line bg-surface-subtle p-3 font-mono text-[11px] text-ink">
                NEXT_PUBLIC_SUPABASE_URL=...
                <br />
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
                <br />
                GEMINI_API_KEY=...
                <br />
                JUDGE0_API_URL=...
              </div>
              <p>
                Copy <code className="font-mono">.env.example</code> to{" "}
                <code className="font-mono">.env.local</code>, run the SQL migrations in{" "}
                <code className="font-mono">supabase/migrations/</code>, and restart the server.
              </p>
              <Button variant="outline" size="sm" asChild>
                <Link href="/">Back to landing page</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (!auth.userId) {
    redirect("/login");
  }

  if (requireAdmin && auth.profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const content = await render({
    userId: auth.userId,
    email: auth.email,
    profile: auth.profile,
  });

  return <AppShell profile={auth.profile}>{content}</AppShell>;
}

export function AuthenticatedPage({
  requireAdmin = false,
  render,
}: {
  requireAdmin?: boolean;
  render: (ctx: { userId: string; email: string | null; profile: Profile | null }) => Promise<React.ReactNode> | React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen bg-canvas p-6">
          <div className="mx-auto w-full max-w-5xl space-y-4 animate-pulse">
            <div className="h-8 w-48 rounded bg-surface-subtle" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="h-24 rounded-lg bg-surface-subtle" />
              <div className="h-24 rounded-lg bg-surface-subtle" />
              <div className="h-24 rounded-lg bg-surface-subtle" />
              <div className="h-24 rounded-lg bg-surface-subtle" />
            </div>
            <div className="h-64 rounded-lg bg-surface-subtle" />
          </div>
        </div>
      }
    >
      <AuthenticatedContent requireAdmin={requireAdmin} render={render} />
    </React.Suspense>
  );
}
