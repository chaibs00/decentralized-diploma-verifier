import { ArrowLeft, CheckCircle2, MinusCircle, ShieldAlert, XCircle } from "lucide-react";

import { DemoNotice } from "@/components/credentials/DemoNotice";
import { StatusBadge } from "@/components/credentials/StatusBadge";
import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CheckState, VerificationResult, VerificationStatus } from "@/services/verification";

const TONE: Record<VerificationStatus, { box: string; text: string; Icon: typeof XCircle }> = {
  VALID: { box: "border-success/30 bg-success-soft", text: "text-success", Icon: CheckCircle2 },
  REVOKED: { box: "border-warning/30 bg-warning-soft", text: "text-warning", Icon: ShieldAlert },
  INVALID: {
    box: "border-destructive/30 bg-destructive-soft",
    text: "text-destructive",
    Icon: XCircle,
  },
};

const CHECK: Record<CheckState, { className: string; Icon: typeof XCircle }> = {
  passed: { className: "text-success", Icon: CheckCircle2 },
  failed: { className: "text-destructive", Icon: XCircle },
  not_performed: { className: "text-muted-foreground", Icon: MinusCircle },
};

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 text-sm font-medium", mono && "font-mono text-xs break-all")}>
        {value}
      </dd>
    </div>
  );
}

export function VerificationResultView({
  result,
  onBack,
}: {
  result: VerificationResult;
  onBack: () => void;
}) {
  const { t, lang, formatDate } = useI18n();
  const e = t.employer;
  const tone = TONE[result.status];
  const c = result.credential;
  const checkedAt = new Date(result.verifiedAt).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB");
  const card = "rounded-2xl border bg-card p-6 shadow-card";

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={onBack} className="-ml-3">
        <ArrowLeft />
        {e.back}
      </Button>

      <section
        aria-labelledby="result-heading"
        className={cn("rounded-2xl border p-6 sm:p-8", tone.box)}
      >
        <p id="result-heading" className="text-sm font-medium text-muted-foreground">
          {e.resultTitle}
        </p>
        <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
          <tone.Icon className={cn("size-12", tone.text)} aria-hidden="true" />
          <div className="min-w-0">
            <p
              data-testid="verification-status"
              className={cn(
                "font-display text-4xl font-extrabold tracking-tight uppercase",
                tone.text,
              )}
            >
              {t.status[result.status]}
            </p>
            <p className="mt-2 text-sm text-foreground/80">{e.statusDesc[result.status]}</p>
          </div>
        </div>
      </section>

      {result.mode === "demo" && <DemoNotice>{e.demoDisclaimer}</DemoNotice>}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-lg font-semibold">{e.issuerInfo}</h2>
          {result.issuer ? (
            <dl className="mt-4 grid gap-4">
              <Row label={e.issuerName} value={result.issuer.name || "—"} />
              <Row label={e.issuerDid} value={result.issuer.did} mono />
              <div className="grid grid-cols-2 gap-4">
                <Row label={e.issuerListed} value={result.issuer.trusted ? e.yes : e.no} />
                <Row label={e.country} value={result.issuer.country ?? "—"} />
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">{e.unreadable}</p>
          )}
        </section>

        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{e.credentialInfo}</h2>
            <StatusBadge status={result.status} />
          </div>
          {c ? (
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Row label={e.holder} value={c.credentialSubject.name ?? "—"} />
              <Row label={e.issuedOn} value={formatDate(c.issuanceDate)} />
              <Row label={t.student.fields.degree} value={c.credentialSubject.degree.name ?? "—"} />
              <Row label={t.student.fields.field} value={c.credentialSubject.degree.field ?? "—"} />
              <div className="sm:col-span-2">
                <Row label={e.holderDid} value={c.credentialSubject.id ?? "—"} mono />
              </div>
              <div className="sm:col-span-2">
                <Row label={t.student.credentialId} value={c.id} mono />
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">{e.unreadable}</p>
          )}
        </section>
      </div>

      <section className={card}>
        <h2 className="text-lg font-semibold">{e.details}</h2>
        <ul className="mt-4 divide-y">
          {result.checks.map((check) => {
            const s = CHECK[check.state];
            return (
              <li
                key={check.key}
                data-testid={`check-${check.key}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3"
              >
                <span className="text-sm">{e.checks[check.key]}</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-sm font-medium",
                    s.className,
                  )}
                >
                  <s.Icon className="size-4" aria-hidden="true" />
                  {e.checkState[check.state]}
                </span>
              </li>
            );
          })}
        </ul>
        <dl className="mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2">
          <Row label={e.verifiedAt} value={checkedAt} />
          <Row label={e.mode} value={e.modeDemo} />
        </dl>
      </section>
    </div>
  );
}
