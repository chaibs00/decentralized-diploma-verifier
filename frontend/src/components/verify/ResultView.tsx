import { Check, ExternalLink, RotateCcw, TriangleAlert, X } from "lucide-react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import type { VerifyResponse, VerifyResult } from "@/lib/api";
import { addressUrl } from "@/lib/chain";
import type { DiplomaClaims } from "@/lib/jwt";
import { degreeLabel, honorsLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** What the result screen shows: the verification answer + the fields read from the JWT. */
export type Outcome = { response: VerifyResponse; claims: DiplomaClaims | null };

const card = "rounded-2xl border bg-card p-6 sm:p-7";

const STATUS_STYLE: Record<VerifyResult, { box: string; dot: string; Icon: typeof Check }> = {
  valid: { box: "border-success/30 bg-success-soft text-success", dot: "bg-success", Icon: Check },
  revoked: { box: "border-warning/30 bg-warning-soft text-warning", dot: "bg-warning", Icon: TriangleAlert },
  invalid: {
    box: "border-destructive/30 bg-destructive-soft text-destructive",
    dot: "bg-destructive",
    Icon: X,
  },
};

const CHECK_KEYS = ["signature", "onChain", "trustedIssuer", "notRevoked"] as const;

export function ResultView({ outcome, onReset }: { outcome: Outcome; onReset: () => void }) {
  const { t, formatDate } = useI18n();
  const v = t.verify;
  const { response: r, claims: c } = outcome;
  const style = STATUS_STYLE[r.result];
  const text = v.status[r.result];

  const fields: [string, string | null][] = [
    [v.fields.holder, c?.name ?? null],
    [v.fields.degree, degreeLabel(c?.degree, t)],
    [v.fields.field, c?.field ?? null],
    [v.fields.honors, honorsLabel(c?.honors, t)],
    [v.fields.year, c?.graduationYear != null ? String(c.graduationYear) : null],
    [v.fields.university, r.issuer?.name ?? null],
  ];
  // [label, value, Etherscan link]
  const tech: [string, string | null, string?][] = [
    [v.tech.issuerDid, c?.issuerDid ?? null],
    [v.tech.issuerAddress, r.issuer?.address ?? null, r.issuer ? addressUrl(r.issuer.address) : undefined],
    [v.tech.holderDid, c?.holderDid ?? null],
    [v.tech.credentialId, c?.credentialId ?? null],
    [v.tech.issuedAt, r.issuedAt ? formatDate(r.issuedAt) : null],
  ];

  return (
    <div className="mt-8">
      {/* Status banner */}
      <div className={cn("flex items-start gap-4 rounded-2xl border px-6 py-6 sm:px-7", style.box)}>
        <span
          className={cn("flex size-12 shrink-0 items-center justify-center rounded-full text-white", style.dot)}
        >
          <style.Icon className="size-6" strokeWidth={2.5} aria-hidden="true" />
        </span>
        <div>
          <p className="font-display text-2xl font-extrabold">{text.title}</p>
          <p className="mt-1.5 leading-relaxed">{text.desc}</p>
          {r.via && <p className="mt-2 text-[13px] opacity-80">{v.via[r.via]}</p>}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Diploma details */}
        <section className={card}>
          <h2 className="text-base font-bold">{v.diplomaTitle}</h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 font-semibold">{value ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Checks */}
        <section className={card}>
          <h2 className="text-base font-bold">{v.checksTitle}</h2>
          <ul className="mt-2">
            {CHECK_KEYS.map((key) => {
              const ok = r.checks[key];
              return (
                <li key={key} className="flex items-center justify-between gap-4 border-b py-3 last:border-b-0">
                  <div>
                    <p className="font-semibold">{v.checks[key].label}</p>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">{v.checks[key].hint}</p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold",
                      ok ? "bg-success-soft text-success" : "bg-destructive-soft text-destructive",
                    )}
                  >
                    {ok ? <Check className="size-3.5" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />}
                    {ok ? v.passed : v.failed}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Technical details */}
      <details className={cn(card, "mt-6 py-4")}>
        <summary className="cursor-pointer font-semibold">{v.techTitle}</summary>
        <dl className="mt-3.5 space-y-2.5 text-[13px]">
          {tech.map(([label, value, href]) => (
            <div key={label} className="flex flex-wrap gap-x-4 gap-y-0.5">
              <dt className="w-48 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 font-mono break-all">
                {value && href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-brand-ink underline-offset-2 hover:underline"
                  >
                    {value}
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  (value ?? "—")
                )}
              </dd>
            </div>
          ))}
        </dl>
      </details>

      <Button variant="outline" size="lg" className="mt-7" onClick={onReset}>
        <RotateCcw aria-hidden="true" />
        {v.again}
      </Button>
    </div>
  );
}