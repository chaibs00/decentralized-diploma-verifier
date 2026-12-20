import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, TriangleAlert, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { ResultView, type Outcome } from "@/components/verify/ResultView";
import { api, ApiError } from "@/lib/api";
import { decodeDiploma, looksLikeJwt } from "@/lib/jwt";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { verifyJwt } from "@/lib/verifyLocal";

export const Route = createFileRoute("/verify")({
  head: () => ({
    meta: pageMeta(
      "Verify a diploma – DiplomaChain",
      "Check in seconds whether a diploma is authentic, recorded on Ethereum and not revoked.",
    ),
  }),
  component: VerifyPage,
});

type Tab = "link" | "jwt" | "file";
type ErrorKey = "empty" | "notFound" | "unreadable" | "network" | "generic";

const container = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8";
const card = "rounded-2xl border bg-card p-6 sm:p-7";
const inputBase =
  "mt-2 w-full rounded-xl border border-input bg-background px-3.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** "https://…/verify/<id>" or "<id>" → "<id>". */
function idFromLink(text: string): string {
  const clean = text.trim().replace(/\/+$/, "");
  return clean.split("/").pop() ?? clean;
}

/** A .json file may wrap the JWT ({ "jwt": "eyJ…" }); a .jwt file is the JWT itself. */
function jwtFromFile(text: string): string {
  try {
    const parsed = JSON.parse(text) as { jwt?: unknown };
    if (typeof parsed.jwt === "string") return parsed.jwt;
  } catch {
    /* not JSON: use the raw text */
  }
  return text.trim();
}

function VerifyPage() {
  const { t } = useI18n();
  const v = t.verify;

  const [tab, setTab] = useState<Tab>("link");
  const [link, setLink] = useState("");
  const [jwt, setJwt] = useState("");
  const [fileText, setFileText] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const readFile = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    void file.text().then(setFileText);
  };

  const run = async () => {
    setError(null);
    try {
      let token: string;
      if (tab === "link") {
        if (!link.trim()) return setError("empty");
        // A pasted JWT in the link field is accepted too.
        token = looksLikeJwt(link) ? link.trim() : (await api.getCredential(idFromLink(link))).jwt;
      } else if (tab === "jwt") {
        if (!jwt.trim()) return setError("empty");
        token = jwt.trim();
      } else {
        if (!fileText) return setError("empty");
        token = jwtFromFile(fileText);
      }
      if (!looksLikeJwt(token)) return setError("unreadable");

      setBusy(true);
      const response = await verifyJwt(token);
      setOutcome({ response, claims: decodeDiploma(token) });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.status === 0 ? "network" : e.status === 404 ? "notFound" : e.status < 500 ? "unreadable" : "generic");
      } else {
        setError("generic");
      }
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setOutcome(null);
    setError(null);
    setLink("");
    setJwt("");
    setFileText(null);
    setFileName(null);
  };

  return (
    <div className={`${container} pt-10 pb-20`}>
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{v.title}</h1>
      <p className="mt-2.5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{v.subtitle}</p>

      {outcome ? (
        <ResultView outcome={outcome} onReset={reset} />
      ) : (
        <div className="mt-8 flex flex-wrap items-start gap-6">
          {/* Input card */}
          <div className={cn(card, "min-w-0 flex-[999_1_560px]")}>
            <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
              {(["link", "jwt", "file"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => {
                    setTab(id);
                    setError(null);
                  }}
                  className={cn(
                    "cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
                    tab === id
                      ? "bg-card text-brand-ink shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {v.tabs[id]}
                </button>
              ))}
            </div>

            {tab === "link" && (
              <div className="mt-6">
                <label htmlFor="v-link" className="text-sm font-semibold">
                  {v.linkLabel}
                </label>
                <input
                  id="v-link"
                  type="text"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void run()}
                  placeholder={v.linkPlaceholder}
                  className={cn(inputBase, "h-12")}
                />
                <p className="mt-2 text-[13px] text-muted-foreground">{v.linkHint}</p>
              </div>
            )}

            {tab === "jwt" && (
              <div className="mt-6">
                <label htmlFor="v-jwt" className="text-sm font-semibold">
                  {v.jwtLabel}
                </label>
                <textarea
                  id="v-jwt"
                  rows={5}
                  value={jwt}
                  onChange={(e) => setJwt(e.target.value)}
                  placeholder={v.jwtPlaceholder}
                  className={cn(inputBase, "resize-y py-3 font-mono text-sm")}
                />
                <p className="mt-2 text-[13px] text-muted-foreground">{v.jwtHint}</p>
              </div>
            )}

            {tab === "file" && (
              <div
                className="mt-6 rounded-2xl border-2 border-dashed border-input bg-background px-6 py-9 text-center"
                onDragOver={(e: DragEvent) => e.preventDefault()}
                onDrop={(e: DragEvent) => {
                  e.preventDefault();
                  readFile(e.dataTransfer.files[0]);
                }}
              >
                <span className="inline-flex size-12 items-center justify-center rounded-xl bg-accent text-brand">
                  <Upload className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-3 font-semibold">{v.fileTitle}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">{v.fileHint}</p>
                <input
                  ref={fileInput}
                  type="file"
                  accept=".jwt,.json,.txt"
                  className="hidden"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => readFile(e.target.files?.[0])}
                />
                <Button variant="outline" className="mt-4" onClick={() => fileInput.current?.click()}>
                  {v.fileChoose}
                </Button>
                {fileName && (
                  <p className="mt-3 text-sm">
                    {v.fileSelected} <span className="font-medium">{fileName}</span>
                  </p>
                )}
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-xl bg-destructive-soft px-4 py-3 text-sm text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {v.errors[error]}
              </p>
            )}

            <Button size="lg" className="mt-6 w-full" disabled={busy} onClick={() => void run()}>
              <ShieldCheck aria-hidden="true" />
              {busy ? v.verifying : v.submit}
            </Button>
          </div>

          {/* Help box */}
          <aside className="flex-[1_1_280px] rounded-2xl border bg-accent/40 p-6">
            <h2 className="text-base font-bold">{v.helpTitle}</h2>
            <ol className="mt-3.5 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed">
              {v.help.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
            <p className="mt-4 text-[13px] text-muted-foreground">{v.helpNote}</p>
          </aside>
        </div>
      )}
    </div>
  );
}