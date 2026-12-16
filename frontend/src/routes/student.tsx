import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Copy, Download, Link2, TriangleAlert, Wallet } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useState } from "react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { PaperDiploma } from "@/components/student/PaperDiploma";
import { Button } from "@/components/ui/button";
import { api, ApiError, type VerifyResponse } from "@/lib/api";
import { decodeDiploma, looksLikeJwt, type DiplomaClaims } from "@/lib/jwt";
import { degreeLabel, honorsLabel } from "@/lib/labels";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student")({
  head: () => ({
    meta: pageMeta(
      "Graduate space – DiplomaChain",
      "Open your digital diplomas and share them with employers by link or QR code.",
    ),
  }),
  component: StudentPage,
});

type ErrorKey = "empty" | "notFound" | "network" | "generic";
interface Opened {
  id: string;
  jwt: string;
  claims: DiplomaClaims | null;
  check: VerifyResponse;
}

const container = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8";
const card = "rounded-2xl border bg-card p-6 sm:p-8";

/** "https://…/verify/<id>" or "<id>" → "<id>". */
function idFromLink(text: string): string {
  const clean = text.trim().replace(/\/+$/, "");
  return clean.split("/").pop() ?? clean;
}

function StudentPage() {
  const { t } = useI18n();
  const g = t.graduate;

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [opened, setOpened] = useState<Opened | null>(null);

  const open = async () => {
    setError(null);
    if (!input.trim()) return setError("empty");
    setBusy(true);
    try {
      const id = idFromLink(input);
      const { jwt } = await api.getCredential(id);
      const check = await api.verify(jwt);
      setOpened({ id, jwt, claims: looksLikeJwt(jwt) ? decodeDiploma(jwt) : null, check });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.status === 0 ? "network" : e.status === 404 || e.status === 422 ? "notFound" : "generic");
      } else {
        setError("generic");
      }
    } finally {
      setBusy(false);
    }
  };

  if (opened) return <DiplomaView opened={opened} onBack={() => setOpened(null)} />;

  return (
    <div className={`${container} pt-10 pb-20`}>
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{g.title}</h1>
      <p className="mt-2.5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{g.subtitle}</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {/* MetaMask: shown now, connected later */}
        <section className={card}>
          <span className="flex size-13 items-center justify-center rounded-xl bg-warning-soft text-warning">
            <Wallet className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-bold">{g.walletTitle}</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">{g.walletDesc}</p>
          <Button size="lg" className="mt-6 w-full" disabled>
            <Wallet aria-hidden="true" />
            {g.walletButton}
            <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-xs">{g.walletSoon}</span>
          </Button>
          <p className="mt-3 text-[13px] text-muted-foreground">
            {g.walletInstall}{" "}
            <a
              href="https://metamask.io/download/"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-brand-ink underline-offset-2 hover:underline"
            >
              {g.walletInstallLink}
            </a>
          </p>
        </section>

        {/* Open by link or ID: works now */}
        <section className={card}>
          <span className="flex size-13 items-center justify-center rounded-xl bg-accent text-brand">
            <Link2 className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-bold">{g.openTitle}</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">{g.openDesc}</p>
          <label htmlFor="g-id" className="mt-5 block text-sm font-semibold">
            {g.openLabel}
          </label>
          <input
            id="g-id"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void open()}
            placeholder={g.openPlaceholder}
            className="mt-2 h-12 w-full rounded-xl border border-input bg-background px-3.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {error && (
            <p
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl bg-destructive-soft px-4 py-3 text-sm text-destructive"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {g.errors[error]}
            </p>
          )}
          <Button size="lg" variant="outline" className="mt-4 w-full" disabled={busy} onClick={() => void open()}>
            {busy ? g.opening : g.openButton}
          </Button>
        </section>
      </div>
    </div>
  );
}

const STATUS_PILL = {
  valid: "bg-success-soft text-success",
  revoked: "bg-warning-soft text-warning",
  invalid: "bg-destructive-soft text-destructive",
} as const;

function DiplomaView({ opened, onBack }: { opened: Opened; onBack: () => void }) {
  const { t } = useI18n();
  const g = t.graduate;
  const { id, jwt, claims: c, check } = opened;
  const [copied, setCopied] = useState(false);

  const shareLink = `${window.location.origin}/verify/${id}`;
  const degree = degreeLabel(c?.degree, t) ?? "—";
  const title = c?.field ? `${degree} · ${c.field}` : degree;
  const meta = [honorsLabel(c?.honors, t), c?.graduationYear != null ? String(c.graduationYear) : null]
    .filter(Boolean)
    .join(" · ");

  const copy = async () => {
    await navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const download = (href: string, filename: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.click();
  };

  const downloadQr = () => {
    const canvas = document.getElementById("share-qr") as HTMLCanvasElement | null;
    if (canvas) download(canvas.toDataURL("image/png"), `diploma-${id}-qr.png`);
  };

  const downloadDiploma = () => {
    const url = URL.createObjectURL(new Blob([jwt], { type: "text/plain" }));
    download(url, `diploma-${id}.jwt`);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`${container} pt-10 pb-20`}>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {g.back}
      </button>

      <div className="mt-3.5 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        <span className={cn("rounded-full px-3 py-1 text-[13px] font-semibold", STATUS_PILL[check.result])}>
          {g.status[check.result]}
        </span>
      </div>

      <div className="mt-7 flex flex-wrap items-start gap-7">
        {/* Diploma + technical details */}
        <div className="min-w-0 flex-[999_1_520px]">
          <PaperDiploma
            university={check.issuer?.name ?? "—"}
            degree={degree}
            awardedTo={g.awardedTo}
            holder={c?.name ?? "—"}
            lines={[c?.field, meta].filter((l): l is string => Boolean(l))}
          />
          <details className="mt-6 rounded-2xl border bg-card px-6 py-4">
            <summary className="cursor-pointer font-semibold">{g.techTitle}</summary>
            <dl className="mt-3.5 space-y-2.5 text-[13px]">
              {(
                [
                  [g.tech.holderDid, c?.holderDid],
                  [g.tech.issuerDid, c?.issuerDid],
                  [g.tech.id, id],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex flex-wrap gap-x-4 gap-y-0.5">
                  <dt className="w-44 text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 font-mono break-all">{value ?? "—"}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>

        {/* Share panel */}
        <aside className="flex-[1_1_320px] rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-bold">{g.shareTitle}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{g.shareDesc}</p>
          <div className="mt-5 flex justify-center rounded-xl border bg-white p-4">
            <QRCodeCanvas id="share-qr" value={shareLink} size={176} marginSize={1} />
          </div>
          <label htmlFor="g-link" className="mt-5 block text-[13px] font-semibold">
            {g.linkLabel}
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="g-link"
              readOnly
              value={shareLink}
              onFocus={(e) => e.target.select()}
              className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 font-mono text-[13px]"
            />
            <Button className="h-11" onClick={() => void copy()}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? g.copied : g.copy}
            </Button>
          </div>
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11" onClick={downloadQr}>
              <Download aria-hidden="true" />
              {g.downloadQr}
            </Button>
            <Button variant="outline" className="h-11" onClick={downloadDiploma}>
              <Download aria-hidden="true" />
              {g.downloadDiploma}
            </Button>
          </div>
          {/* Opens the public result page (/verify/<id>), built next. */}
          <a
            href={`/verify/${id}`}
            className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent/80"
          >
            {g.employerView}
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>
        </aside>
      </div>
    </div>
  );
}