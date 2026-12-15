import { CheckCircle2, ShieldAlert, XCircle } from "lucide-react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";

export type StatusKind = "active" | "revoked" | "VALID" | "INVALID" | "REVOKED";

const STYLES: Record<StatusKind, { className: string; Icon: typeof CheckCircle2 }> = {
  active: { className: "bg-success-soft text-success", Icon: CheckCircle2 },
  VALID: { className: "bg-success-soft text-success", Icon: CheckCircle2 },
  revoked: { className: "bg-warning-soft text-warning", Icon: ShieldAlert },
  REVOKED: { className: "bg-warning-soft text-warning", Icon: ShieldAlert },
  INVALID: { className: "bg-destructive-soft text-destructive", Icon: XCircle },
};

export function StatusBadge({ status, className }: { status: StatusKind; className?: string }) {
  const { t } = useI18n();
  const { className: tone, Icon } = STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-current/15 px-2.5 py-1 text-xs font-semibold",
        tone,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {t.status[status]}
    </span>
  );
}
