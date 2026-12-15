import { StatusBadge } from "@/components/credentials/StatusBadge";
import { useI18n } from "@/components/providers/LanguageProvider";
import type { HeldCredential } from "@/services/credentials";

export function DiplomaDetails({ item }: { item: HeldCredential }) {
  const { t, formatDate } = useI18n();
  const { credential: c, status } = item;
  const f = t.student.fields;
  const rows = [
    { label: f.name, value: c.credentialSubject.name },
    { label: f.studentId, value: c.credentialSubject.studentId },
    { label: f.degree, value: c.credentialSubject.degree.name },
    { label: f.field, value: c.credentialSubject.degree.field },
    { label: f.graduationDate, value: formatDate(c.credentialSubject.graduationDate) },
    { label: f.honors, value: c.credentialSubject.honors },
    { label: f.issuer, value: c.issuer.name },
  ];
  return (
    <section className="self-start rounded-2xl border bg-card p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t.student.details}</h2>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {t.student.statusLabel}
          <StatusBadge status={status} />
        </div>
      </div>
      <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{r.label}</dt>
            <dd className="mt-0.5 text-sm font-medium">{r.value}</dd>
          </div>
        ))}
        <div className="min-w-0 sm:col-span-2">
          <dt className="text-xs text-muted-foreground">{t.student.credentialId}</dt>
          <dd className="mt-0.5 font-mono text-xs break-all">{c.id}</dd>
        </div>
      </dl>
    </section>
  );
}
