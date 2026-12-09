"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bot,
  CalendarCheck2,
  Code2,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareCode,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";
import { BrandMark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Resume Analyzer", href: "/resume", icon: FileSearch },
  { label: "Mock Interviews", href: "/interviews", icon: MessageSquareCode },
  { label: "Coding Practice", href: "/coding", icon: Code2 },
  { label: "Study Planner", href: "/planner", icon: CalendarCheck2 },
  { label: "AI Career Mentor", href: "/mentor", icon: Bot },
  { label: "Progress Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Profile & Settings", href: "/settings", icon: Settings },
];

export function AppShell({
  profile,
  children,
}: {
  profile: Profile | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const isAdmin = profile?.role === "admin";

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Unable to sign out right now.");
    } finally {
      setSigningOut(false);
    }
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <BrandMark href="/dashboard" />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-ink-muted hover:text-ink lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="space-y-0.5 p-3">
          {STUDENT_NAV.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {isAdmin && (
            <div className="mt-4 pt-4 border-t border-line">
              <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Administration
              </p>
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-accent-soft text-accent"
                    : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                )}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Admin Console</span>
              </Link>
            </div>
          )}
        </nav>
      </div>

      <div className="border-t border-line p-3 space-y-2">
        {profile && (
          <div className="rounded-md bg-surface-subtle px-2.5 py-2">
            <p className="truncate text-xs font-medium text-ink">
              {profile.full_name || "Student"}
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {profile.target_role || profile.email}
            </p>
          </div>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full justify-start text-ink-muted hover:text-ink"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out..." : "Sign out"}</span>
        </Button>
      </div>
    </div>
  );

  const currentLabel =
    STUDENT_NAV.find(
      (n) => pathname === n.href || (n.href !== "/dashboard" && pathname.startsWith(n.href))
    )?.label ||
    (pathname.startsWith("/admin") ? "Admin Console" : "Workspace");

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-line bg-surface lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-line bg-surface">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-canvas/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden h-8 w-8"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium text-ink">{currentLabel}</span>
          </div>

          <div className="flex items-center gap-2">
            {profile?.target_role && (
              <span className="hidden sm:inline-flex items-center rounded-md border border-line bg-surface px-2.5 py-1 text-xs text-ink-secondary">
                Target: {profile.target_role}
              </span>
            )}
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
