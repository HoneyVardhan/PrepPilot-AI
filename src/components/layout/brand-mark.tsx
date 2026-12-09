import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 text-ink hover:opacity-90", className)}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-md border border-line-strong bg-surface-subtle">
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="text-accent"
        >
          <path
            d="M3 13L8 2.5L13 13L8 10.2L3 13Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="text-sm font-semibold tracking-tight">PrepPilot AI</span>
    </Link>
  );
}
