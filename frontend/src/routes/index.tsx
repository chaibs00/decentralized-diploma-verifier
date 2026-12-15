import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Ban,
  Building2,
  Check,
  EyeOff,
  FileCheck2,
  Fingerprint,
  GraduationCap,
  ScanLine,
  Share2,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { DemoNotice } from "@/components/credentials/DemoNotice";
import { HeroVisual } from "@/components/home/HeroVisual";
import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: pageMeta(
      "DiplomaChain – Decentralized Academic Credential Verification",
      "Issue, hold and verify university diplomas as W3C Verifiable Credentials, with self-sovereign identity and Ethereum.",
    ),
  }),
  component: Index,
});

const STEP_ICONS = [Building2, Wallet, Share2, ScanLine];
const PILLAR_ICONS = [Fingerprint, FileCheck2, EyeOff, Ban];
const STANDARDS = ["Self-Sovereign Identity", "W3C DID", "W3C Verifiable Credentials", "Ethereum"];

function Eyebrow({ children }: { children: string }) {
  return <p className="text-xs font-bold tracking-[0.16em] text-brand-ink uppercase">{children}</p>;
}

const sectionTitle = "mt-3 max-w-2xl text-3xl leading-tight font-extrabold sm:text-4xl";
const iconTile =
  "flex size-12 items-center justify-center rounded-xl bg-accent text-brand transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground";

function Index() {
  const { t } = useI18n();
  const h = t.home;

  return (
    <>
      <section className="relative overflow-hidden border-b bg-hero">
        <div className="absolute inset-0 grid-lines" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:px-8 lg:py-20">
          <div>
            <p className="reveal inline-flex max-w-full items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-semibold text-brand-ink shadow-card">
              <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              {h.badge}
            </p>
            <h1
              className="reveal mt-5 text-4xl leading-[1.08] font-extrabold text-balance sm:text-5xl lg:text-[3.5rem]"
              style={{ animationDelay: "80ms" }}
            >
              {h.titleLead} <span className="text-gradient-brand">{h.titleAccent}</span>
            </h1>
            <p
              className="reveal mt-5 max-w-xl text-base text-muted-foreground sm:text-lg"
              style={{ animationDelay: "160ms" }}
            >
              {h.subtitle}
            </p>
            <div className="reveal mt-8 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
              <Button asChild size="xl" className="group">
                <Link to="/" hash="portals">
                  {h.getStarted}
                  <ArrowRight className="transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="xl">
                <Link to="/" hash="how-it-works">
                  {h.howLink}
                </Link>
              </Button>
            </div>
            <ul
              className="reveal mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground"
              style={{ animationDelay: "320ms" }}
            >
              {h.heroPoints.map((point) => (
                <li key={point} className="inline-flex items-center gap-2">
                  <span className="flex size-5 items-center justify-center rounded-full bg-accent text-brand">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="reveal" style={{ animationDelay: "200ms" }}>
            <HeroVisual />
          </div>
        </div>
      </section>

      <section id="portals" className="scroll-mt-20 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Eyebrow>{h.portalsEyebrow}</Eyebrow>
          <h2 className={sectionTitle}>{h.portalsTitle}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {[
              {
                to: "/student-wallet" as const,
                Icon: GraduationCap,
                title: h.studentTitle,
                desc: h.studentDesc,
                cta: h.studentCta,
              },
              {
                to: "/employer-portal" as const,
                Icon: ShieldCheck,
                title: h.employerTitle,
                desc: h.employerDesc,
                cta: h.employerCta,
              },
            ].map((portal) => (
              <Link
                key={portal.to}
                to={portal.to}
                className="group card-interactive relative flex flex-col overflow-hidden rounded-3xl border bg-card p-7 shadow-card sm:p-8"
              >
                <span
                  className="absolute -top-16 -right-16 size-44 rounded-full bg-primary/10 transition-transform duration-500 group-hover:scale-125"
                  aria-hidden="true"
                />
                <span className={iconTile}>
                  <portal.Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-6 text-xl font-extrabold sm:text-2xl">{portal.title}</h3>
                <p className="mt-2.5 flex-1 text-muted-foreground">{portal.desc}</p>
                <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-brand-ink">
                  {portal.cta}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 border-y bg-card py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Eyebrow>{h.howEyebrow}</Eyebrow>
          <h2 className={sectionTitle}>{h.howTitle}</h2>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {h.steps.map((step, i) => {
              const Icon = STEP_ICONS[i] ?? Building2;
              return (
                <li
                  key={step.title}
                  className="group card-interactive rounded-2xl border bg-background p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className={iconTile}>
                      <Icon className="size-5.5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-sm font-extrabold text-muted-foreground tabular-nums">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section id="security" className="scroll-mt-20 py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <div>
            <Eyebrow>{h.securityEyebrow}</Eyebrow>
            <h2 className={sectionTitle}>{h.securityTitle}</h2>
            <p className="mt-4 text-muted-foreground">{h.securityDesc}</p>
            <p className="mt-7 text-sm font-semibold">{h.standardsTitle}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {STANDARDS.map((s) => (
                <li
                  key={s}
                  className="rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:text-foreground"
                >
                  {s}
                </li>
              ))}
            </ul>
            <DemoNotice className="mt-7">{t.common.prototypeNote}</DemoNotice>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {h.pillars.map((p, i) => {
              const Icon = PILLAR_ICONS[i] ?? Fingerprint;
              return (
                <article
                  key={p.title}
                  className="group card-interactive rounded-2xl border bg-card p-6 shadow-card"
                >
                  <span className={iconTile}>
                    <Icon className="size-5.5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-bold">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border bg-hero px-6 py-10 shadow-card sm:px-10 lg:flex lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-xl">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{h.ctaTitle}</h2>
            <p className="mt-2 text-muted-foreground">{h.ctaDesc}</p>
          </div>
          <div className="mt-7 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
            <Button asChild size="xl">
              <Link to="/student-wallet">{t.nav.student}</Link>
            </Button>
            <Button asChild variant="outline" size="xl">
              <Link to="/employer-portal">{t.nav.employer}</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
