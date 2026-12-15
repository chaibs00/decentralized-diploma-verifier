import { Boxes, FileCheck2, Fingerprint, GraduationCap } from "lucide-react";

import { StatusBadge } from "@/components/credentials/StatusBadge";
import { useI18n } from "@/components/providers/LanguageProvider";
import { shortDid } from "@/lib/format";
import { getShowcaseCredential } from "@/services/credentials";

const NODES: [number, number][] = [
  [40, 60],
  [150, 20],
  [300, 50],
  [420, 120],
  [380, 300],
  [230, 370],
  [70, 300],
  [20, 180],
];
const LINKS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 0],
  [1, 7],
  [2, 4],
  [0, 6],
];

function Chip({
  icon: Icon,
  label,
  className,
  delay,
}: {
  icon: typeof Boxes;
  label: string;
  className: string;
  delay: string;
}) {
  return (
    <span
      className={`floaty absolute z-10 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-semibold shadow-lift ${className}`}
      style={{ animationDelay: delay }}
    >
      <Icon className="size-3.5 text-brand" aria-hidden="true" />
      {label}
    </span>
  );
}

/** Decorative: an abstract network behind a sample credential card. */
export function HeroVisual() {
  const { t, formatDate } = useI18n();
  const c = getShowcaseCredential();
  if (!c) return null;
  const rows = [
    { label: t.home.cardHolder, value: c.credentialSubject.name },
    { label: t.home.cardIssuer, value: c.issuer.name },
    { label: t.home.cardIssued, value: formatDate(c.issuanceDate) },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md px-2 py-6 sm:px-6">
      <svg
        viewBox="0 0 440 400"
        className="absolute inset-0 h-full w-full"
        fill="none"
        aria-hidden="true"
      >
        {LINKS.map(([a, b]) => {
          const p = NODES[a];
          const q = NODES[b];
          if (!p || !q) return null;
          return (
            <line
              key={`${a}-${b}`}
              x1={p[0]}
              y1={p[1]}
              x2={q[0]}
              y2={q[1]}
              className="stroke-brand/25"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
          );
        })}
        {NODES.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="9" className="fill-primary/20" />
            <circle cx={x} cy={y} r="4" className="fill-primary" />
          </g>
        ))}
      </svg>

      <Chip icon={Fingerprint} label="DID" className="-top-1 left-2 sm:left-0" delay="0s" />
      <Chip icon={Boxes} label="Ethereum" className="top-24 -right-1 sm:-right-3" delay="1.5s" />
      <Chip icon={FileCheck2} label="W3C VC" className="-bottom-1 left-8" delay="3s" />

      <div className="relative rounded-3xl border bg-card p-6 shadow-lift">
        <div className="flex items-start justify-between gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-on-brand">
            <GraduationCap className="size-5.5" aria-hidden="true" />
          </div>
          <StatusBadge status="active" />
        </div>
        <p className="mt-5 text-xs font-bold tracking-[0.14em] text-brand-ink uppercase">
          {t.home.cardTitle}
        </p>
        <p className="mt-1.5 font-display text-2xl font-extrabold tracking-tight">
          {c.credentialSubject.degree.name}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">{c.credentialSubject.degree.field}</p>
        <dl className="mt-5 space-y-2.5 border-t pt-4 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted-foreground">{r.label}</dt>
              <dd className="min-w-0 truncate text-right font-medium">{r.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2">
          <span className="min-w-0 truncate font-mono text-xs text-muted-foreground">
            {shortDid(c.credentialSubject.id)}
          </span>
          <span className="shrink-0 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
            {t.common.demoData}
          </span>
        </div>
      </div>
    </div>
  );
}
