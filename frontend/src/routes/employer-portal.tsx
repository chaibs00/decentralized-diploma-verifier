import { createFileRoute } from "@tanstack/react-router";
import {
  CircleCheck,
  CircleX,
  ClipboardCheck,
  FileSearch,
  History,
  ScanLine,
  ShieldAlert,
} from "lucide-react";
import { useMemo, useState } from "react";

import { DemoNotice } from "@/components/credentials/DemoNotice";
import { DashboardShell, type DashboardItem } from "@/components/dashboard/DashboardShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { HistoryTable } from "@/components/employer/HistoryTable";
import { ScannerPanel } from "@/components/employer/ScannerPanel";
import { UploadPanel } from "@/components/employer/UploadPanel";
import { VerificationResultView } from "@/components/employer/VerificationResultView";
import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { pageMeta } from "@/lib/seo";
import { getVerificationSamples } from "@/services/credentials";
import {
  credentialVerifier,
  type VerificationResult,
  type VerificationStatus,
} from "@/services/verification";

const VIEWS = ["verify", "scan", "history"] as const;
type EmployerView = (typeof VIEWS)[number];

export const Route = createFileRoute("/employer-portal")({
  validateSearch: (search: Record<string, unknown>): { view?: EmployerView } => {
    const view = VIEWS.find((v) => v === search["view"]);
    return view ? { view } : {};
  },
  head: () => ({
    meta: pageMeta(
      "Employer Portal – DiplomaChain",
      "Upload a verifiable credential or scan a QR code to check a candidate's diploma, issuer and revocation status.",
    ),
  }),
  component: EmployerPortal,
});

function EmployerPortal() {
  const { t } = useI18n();
  const e = t.employer;
  const view = Route.useSearch().view ?? "verify";
  const navigate = Route.useNavigate();
  const go = (next: EmployerView) => void navigate({ to: ".", search: { view: next } });

  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  // Checks made during this visit only; nothing is stored or sent anywhere.
  const [history, setHistory] = useState<VerificationResult[]>([]);

  const samples = useMemo(() => getVerificationSamples(), []);
  const sampleLabels = { valid: e.sampleValid, revoked: e.sampleRevoked, invalid: e.sampleInvalid };
  const count = (status: VerificationStatus) => history.filter((r) => r.status === status).length;

  const verify = async () => {
    setBusy(true);
    try {
      const next = await credentialVerifier.verify(raw);
      setResult(next);
      setHistory((prev) => [next, ...prev]);
      window.scrollTo({ top: 0 });
    } finally {
      setBusy(false);
    }
  };

  const nav: DashboardItem<EmployerView>[] = [
    { key: "verify", label: e.views.verify, icon: FileSearch },
    { key: "scan", label: e.views.scan, icon: ScanLine },
    { key: "history", label: e.views.history, icon: History },
  ];

  return (
    <DashboardShell
      eyebrow={e.eyebrow}
      title={e.title}
      subtitle={e.subtitle}
      items={nav}
      active={view}
      onSelect={go}
      sidebarFooter={<DemoNotice>{t.common.prototypeNote}</DemoNotice>}
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label={e.stats.total}
          value={history.length}
          icon={ClipboardCheck}
          testId="stat-checks"
        />
        <StatCard label={e.stats.valid} value={count("VALID")} icon={CircleCheck} tone="success" />
        <StatCard
          label={e.stats.revoked}
          value={count("REVOKED")}
          icon={ShieldAlert}
          tone="warning"
        />
        <StatCard
          label={e.stats.invalid}
          value={count("INVALID")}
          icon={CircleX}
          tone="destructive"
        />
      </div>

      {view === "verify" &&
        (result ? (
          <VerificationResultView result={result} onBack={() => setResult(null)} />
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <UploadPanel value={raw} onChange={setRaw} onVerify={() => void verify()} busy={busy} />
            {samples.length > 0 && (
              <section className="self-start rounded-2xl border bg-card p-6 shadow-card">
                <h2 className="text-lg font-bold">{e.samplesTitle}</h2>
                <div className="mt-4 flex flex-col gap-2">
                  {samples.map((sample) => (
                    <Button
                      key={sample.kind}
                      variant="outline"
                      className="justify-start"
                      onClick={() => setRaw(sample.json)}
                    >
                      {sampleLabels[sample.kind]}
                    </Button>
                  ))}
                </div>
              </section>
            )}
          </div>
        ))}

      {view === "scan" && (
        <div className="mx-auto max-w-xl">
          <ScannerPanel />
        </div>
      )}

      {view === "history" && <HistoryTable results={history} />}
    </DashboardShell>
  );
}
