import type { LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const TONES = {
  brand: "bg-accent text-brand",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  destructive: "bg-destructive-soft text-destructive",
} as const;

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "brand",
  testId,
}: {
  label: string;
  /** null shows a loading placeholder. */
  value: number | null;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  testId?: string;
}) {
  return (
    <div className="card-interactive rounded-2xl border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm text-muted-foreground">{label}</p>
        <span
          className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", TONES[tone])}
        >
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
      </div>
      {value === null ? (
        <Skeleton className="mt-3 h-9 w-14" />
      ) : (
        <p className="mt-2 font-display text-3xl font-extrabold tabular-nums" data-testid={testId}>
          {value}
        </p>
      )}
    </div>
  );
}
