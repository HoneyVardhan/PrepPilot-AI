"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <BrandMark href="/" />
          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm text-ink-secondary">
            <Link href="/#features" className="hover:text-ink transition-colors">
              Features
            </Link>
            <Link href="/#workflow" className="hover:text-ink transition-colors">
              How it works
            </Link>
            <Link href="/#architecture" className="hover:text-ink transition-colors">
              Platform
            </Link>
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">Log in</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/signup">Start Preparing</Link>
          </Button>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-sm text-ink-secondary">
            <Link
              href="/#features"
              onClick={() => setMobileOpen(false)}
              className="py-1 hover:text-ink"
            >
              Features
            </Link>
            <Link
              href="/#workflow"
              onClick={() => setMobileOpen(false)}
              className="py-1 hover:text-ink"
            >
              How it works
            </Link>
            <Link
              href="/#architecture"
              onClick={() => setMobileOpen(false)}
              className="py-1 hover:text-ink"
            >
              Platform
            </Link>
            <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
              <Button variant="outline" asChild className="w-full">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild className="w-full">
                <Link href="/signup">Start Preparing</Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
