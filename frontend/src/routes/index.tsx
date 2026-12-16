import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Ban,
  Building2,
  Fingerprint,
  GraduationCap,
  ScanLine,
  ShieldCheck,
} from "lucide-react";

import { HeroVisual } from "@/components/home/HeroVisual";
import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: pageMeta(
      "DiplomaChain – Digital diplomas, easy to share and verify",
      "Universities issue signed digital diplomas recorded on Ethereum. Graduates share them, employers verify them in seconds.",
    ),
  }),
  component: Index,
});

// Pages are renamed later; for now each step links to what exists.
const STEPS = [
  { icon: Building2, to: "/" as const },
  { icon: GraduationCap, to: "/student-wallet" as const },
  { icon: ScanLine, to: "/verify" as const },
];
const CHAIN_ICONS = [Fingerprint, ShieldCheck, Ban];

const container = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8";
const h2 = "font-display text-3xl font-extrabold tracking-tight sm:text-4xl";

function Index() {
  const { t } = useI18n();
  const h = t.home;

  return (
    <>
      {/* 1. Hero: tinted background with a grid */}
      <section className="relative overflow-hidden border-b bg-secondary">
        <div className="absolute inset-0 grid-lines" aria-hidden="true" />
        <div
          className={`relative grid items-center gap-16 py-20 lg:grid-cols-2 lg:py-24 ${container}`}
        >
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-card px-3.5 py-1.5 text-xs font-semibold text-brand-ink">
              <GraduationCap className="size-3.5" aria-hidden="true" />
              {h.badge}
            </p>
            <h1 className="mt-5 font-display text-4xl leading-[1.1] font-extrabold tracking-tight sm:text-5xl">
              {h.title}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              {h.subtitle}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/verify">
                  {h.ctaVerify}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/student-wallet">{h.ctaGraduate}</Link>
              </Button>
            </div>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* 2. Three actors, one diploma */}
      <section className="border-b bg-card py-20">
        <div className={container}>
          <h2 className={h2}>{h.howTitle}</h2>
          <ol className="mt-10 flex flex-wrap items-stretch gap-4">
            {h.steps.map((step, i) => {
              const { icon: Icon, to } = STEPS[i] ?? { icon: Building2, to: "/" as const };
              return (
                <li key={step.title} className="contents">
                  {i > 0 && (
                    <ArrowRight
                      className="hidden size-6 self-center text-muted-foreground lg:block"
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex min-w-[260px] flex-1 flex-col rounded-2xl border bg-background p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex size-12 items-center justify-center rounded-xl bg-brand-solid text-on-brand">
                        <Icon className="size-6" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-bold text-gold-ink">{step.step}</span>
                    </div>
                    <h3 className="mt-5 text-xl font-bold">{step.title}</h3>
                    <p className="mt-2 flex-1 leading-relaxed text-muted-foreground">{step.desc}</p>
                    <Button asChild className="mt-6 self-start">
                      <Link to={to}>
                        {step.cta}
                        <ArrowRight aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 3. Secured by blockchain */}
      <section className="border-b bg-accent/40 py-20">
        <div className={container}>
          <h2 className={h2}>{h.chainTitle}</h2>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {h.chainDesc}
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {h.chainPoints.map((point, i) => {
              const Icon = CHAIN_ICONS[i] ?? Fingerprint;
              return (
                <div key={point.title} className="rounded-2xl border bg-card p-6">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-brand">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{point.title}</h3>
                  <p className="mt-1.5 leading-relaxed text-muted-foreground">{point.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Final call to action */}
      <section className="py-20">
        <div className={container}>
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-brand-solid px-8 py-12 text-on-brand sm:px-12">
            <h2 className="font-display text-2xl font-extrabold sm:text-3xl">{h.finalTitle}</h2>
            <Button asChild size="lg" variant="outline" className="border-transparent bg-white text-[#172554] hover:bg-white/90">
              <Link to="/verify">
                {h.finalCta}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}