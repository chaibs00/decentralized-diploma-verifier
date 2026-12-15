import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-on-brand shadow-card",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor">
        <path
          d="M12 3 19.5 6.2v5c0 4.6-3.1 7.6-7.5 8.8-4.4-1.2-7.500-4.200-7.500-8.800v-5z"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="m8.8 11.8 2.300 2.300 4.200-4.600"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-lg font-extrabold tracking-tight">
        Diploma<span className="text-brand">Chain</span>
      </span>
    </span>
  );
}
