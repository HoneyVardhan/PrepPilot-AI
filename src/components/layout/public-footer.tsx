import Link from "next/link";
import { BrandMark } from "./brand-mark";

export function PublicFooter() {
  return (
    <footer className="border-t border-line bg-canvas">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <BrandMark href="/" />
          <p className="text-xs text-ink-muted">
            Structured placement readiness for engineering and technical candidates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-ink-muted">
          <Link href="/login" className="hover:text-ink transition-colors">
            Log in
          </Link>
          <Link href="/signup" className="hover:text-ink transition-colors">
            Create account
          </Link>
          <Link href="/privacy" className="hover:text-ink transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-ink transition-colors">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}
