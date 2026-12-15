import { createFileRoute } from "@tanstack/react-router";
import {
  Building2,
  CircleCheck,
  GraduationCap,
  LayoutDashboard,
  Share2,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";

import { CopyButton } from "@/components/credentials/CopyButton";
import { DemoNotice } from "@/components/credentials/DemoNotice";
import { DashboardShell, type DashboardItem } from "@/components/dashboard/DashboardShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { ConnectWalletButton } from "@/components/layout/ConnectWalletButton";
import { useI18n } from "@/components/providers/LanguageProvider";
import { useWallet } from "@/components/providers/WalletProvider";
import { DiplomaCard } from "@/components/student/DiplomaCard";
import { DiplomaDetails } from "@/components/student/DiplomaDetails";
import { DiplomaTable } from "@/components/student/DiplomaTable";
import { SharePanel } from "@/components/student/SharePanel";
import { Skeleton } from "@/components/ui/skeleton";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { credentialRepository, type HeldCredential } from "@/services/credentials";

const VIEWS = ["overview", "credentials", "share"] as const;
type StudentView = (typeof VIEWS)[number];

export const Route = createFileRoute("/student-wallet")({
  validateSearch: (search: Record<string, unknown>): { view?: StudentView } => {
    const view = VIEWS.find((v) => v === search["view"]);
    return view ? { view } : {};
  },
  head: () => ({
    meta: pageMeta(
      "Student Wallet – DiplomaChain",
      "Hold your university diplomas as verifiable credentials, check their status and share them with selective disclosure.",
    ),
  }),
  component: StudentWallet,
});

function StudentWallet() {
  const { t } = useI18n();
  const { account } = useWallet();
  const s = t.student;
  const view = Route.useSearch().view ?? "overview";
  const navigate = Route.useNavigate();
  const go = (next: StudentView) => void navigate({ to: ".", search: { view: next } });

  const [items, setItems] = useState<HeldCredential[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Credentials depend on the connected wallet, which exists only in the browser.
  useEffect(() => {
    if (!account) {
      setItems(null);
      setSelectedId(null);
      return;
    }
    let cancelled = false;
    void credentialRepository.listForHolder(account.did).then((list) => {
      if (cancelled) return;
      setItems(list);
      setSelectedId(list[0]?.credential.id ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [account]);

  const selected = items?.find((i) => i.credential.id === selectedId) ?? null;
  const count = (status: HeldCredential["status"]) =>
    items ? items.filter((i) => i.status === status).length : null;
  const issuers = items ? new Set(items.map((i) => i.credential.issuer.id)).size : null;

  const nav: DashboardItem<StudentView>[] = [
    { key: "overview", label: s.views.overview, icon: LayoutDashboard },
    { key: "credentials", label: s.views.credentials, icon: GraduationCap },
    { key: "share", label: s.views.share, icon: Share2 },
  ];

  return (
    <DashboardShell
      eyebrow={s.eyebrow}
      title={s.title}
      subtitle={s.subtitle}
      items={nav}
      active={view}
      onSelect={go}
      sidebarFooter={<DemoNotice>{t.common.prototypeNote}</DemoNotice>}
    >
      {!account ? (
        <section className="relative overflow-hidden rounded-3xl border bg-hero p-8 text-center shadow-card sm:p-12">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-gradient text-on-brand shadow-lift">
            <Wallet className="size-7" aria-hidden="true" />
          </div>
          <h2 className="mt-6 text-xl font-extrabold">{s.connectTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{s.connectDesc}</p>
          <div className="mt-7 flex justify-center">
            <ConnectWalletButton size="xl" />
          </div>
        </section>
      ) : (
        <>
          {view === "overview" && (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <StatCard
                  label={s.stats.total}
                  value={items ? items.length : null}
                  icon={GraduationCap}
                  testId="stat-total"
                />
                <StatCard
                  label={s.stats.active}
                  value={count("active")}
                  icon={CircleCheck}
                  tone="success"
                />
                <StatCard
                  label={s.stats.revoked}
                  value={count("revoked")}
                  icon={ShieldAlert}
                  tone="warning"
                />
                <StatCard label={s.stats.issuers} value={issuers} icon={Building2} />
              </div>

              <section className="rounded-2xl border bg-card p-6 shadow-card">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{s.didLabel}</p>
                    <p className="mt-1 font-mono text-sm break-all" data-testid="student-did">
                      {account.did}
                    </p>
                  </div>
                  <CopyButton value={account.did} />
                </div>
              </section>

              <DiplomaTable
                items={items}
                onView={(id) => {
                  setSelectedId(id);
                  go("credentials");
                }}
              />
            </>
          )}

          {view === "credentials" && (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items === null
                  ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-48 rounded-2xl" />)
                  : items.map((item) => (
                      <DiplomaCard
                        key={item.credential.id}
                        item={item}
                        selected={item.credential.id === selectedId}
                        onSelect={() => setSelectedId(item.credential.id)}
                      />
                    ))}
              </div>
              {selected && <DiplomaDetails item={selected} />}
            </>
          )}

          {view === "share" && (
            <>
              <section className="rounded-2xl border bg-card p-6 shadow-card">
                <h2 className="text-sm font-semibold">{s.chooseDiploma}</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {items === null ? (
                    <Skeleton className="h-9 w-64 rounded-full" />
                  ) : (
                    items.map(({ credential: c }) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={c.id === selectedId}
                        onClick={() => setSelectedId(c.id)}
                        className={cn(
                          "cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                          c.id === selectedId
                            ? "border-primary bg-primary text-primary-foreground"
                            : "bg-card text-muted-foreground hover:border-brand/50 hover:bg-accent hover:text-accent-foreground",
                        )}
                      >
                        {c.credentialSubject.degree.name}
                      </button>
                    ))
                  )}
                </div>
              </section>
              {selected && (
                <SharePanel key={selected.credential.id} credential={selected.credential} />
              )}
            </>
          )}
        </>
      )}
    </DashboardShell>
  );
}
