import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Building2, Check, Copy, ExternalLink, Plus, Search, ShieldCheck, TriangleAlert, Wallet } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";

import { useI18n } from "@/components/providers/LanguageProvider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { adminApi, ApiError, authApi, type CredentialSummary, type IssueResponse, type IssuerInfo } from "@/lib/api";
import { addressUrl, txUrl } from "@/lib/chain";
import { DEGREE_CODES, HONORS_CODES, degreeCode, degreeLabel } from "@/lib/labels";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { connectWallet, signMessage, WalletError, type WalletErrorKey } from "@/lib/wallet";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      ...pageMeta("University space – DiplomaChain", "Issue and revoke diplomas."),
      // Keep the admin page out of search engines without listing it in robots.txt.
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

// The API key, or "Bearer <token>" after a MetaMask sign-in
const KEY_STORAGE = "diplomachain-admin-key";
const container = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8";
const card = "rounded-2xl border bg-card";
const inputCls =
  "mt-2 h-12 w-full rounded-xl border border-input bg-background px-3.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring";

type View = "list" | "form" | "success";
type ErrorKey = "badKey" | "notUniversity" | "network" | "invalidAddress" | "required" | "generic";

function toErrorKey(e: unknown): ErrorKey {
  if (e instanceof ApiError) {
    if (e.status === 0) return "network";
    if (e.status === 401 || e.status === 403) return "badKey";
  }
  return "generic";
}

const shareLinkFor = (id: string) => `${window.location.origin}/verify/${id}`;

function AdminPage() {
  const [apiKey, setApiKey] = useState<string | null>(null);

  // The key lives only in sessionStorage: it disappears when the tab is closed.
  useEffect(() => {
    try {
      setApiKey(sessionStorage.getItem(KEY_STORAGE));
    } catch {
      /* storage unavailable: stay logged out */
    }
  }, []);

  const login = (key: string) => {
    try {
      sessionStorage.setItem(KEY_STORAGE, key);
    } catch {
      /* ignore */
    }
    setApiKey(key);
  };
  const logout = () => {
    try {
      sessionStorage.removeItem(KEY_STORAGE);
    } catch {
      /* ignore */
    }
    setApiKey(null);
  };

  return (
    <div className={`${container} pt-10 pb-20`}>
      {apiKey ? <Dashboard apiKey={apiKey} onLogout={logout} /> : <Login onLogin={login} />}
    </div>
  );
}

/* ---------------------------------- Login ---------------------------------- */

function Login({ onLogin }: { onLogin: (key: string) => void }) {
  const { t } = useI18n();
  const a = t.admin;
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [walletError, setWalletError] = useState<WalletErrorKey | null>(null);

  // MetaMask: connect, sign the backend's message, get a session token
  const walletLogin = async () => {
    setError(null);
    setWalletError(null);
    setBusy(true);
    try {
      const address = await connectWallet();
      const { message } = await authApi.nonce(address);
      const signature = await signMessage(address, message);
      const { token } = await authApi.login(address, signature);
      onLogin(`Bearer ${token}`);
    } catch (err) {
      if (err instanceof WalletError) setWalletError(err.key);
      else if (err instanceof ApiError && err.status === 403) setError("notUniversity");
      else setError(toErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!key.trim()) return setError("required");
    setBusy(true);
    setError(null);
    try {
      await adminApi.list(key.trim()); // checks the key
      onLogin(key.trim());
    } catch (err) {
      setError(toErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className={cn(card, "mx-auto mt-6 max-w-md p-8 sm:p-9")}>
      <span className="flex size-13 items-center justify-center rounded-xl bg-accent text-brand">
        <Building2 className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight">{a.title}</h1>
      <p className="mt-2 leading-relaxed text-muted-foreground">{a.loginDesc}</p>

      <Button type="button" size="lg" className="mt-6 w-full" disabled={busy} onClick={() => void walletLogin()}>
        <Wallet aria-hidden="true" />
        {busy ? a.walletSigning : a.walletLogin}
      </Button>
      <p className="mt-2.5 text-[13px] text-muted-foreground">{a.walletNote}</p>
      {walletError && <ErrorBox>{t.graduate.walletErrors[walletError]}</ErrorBox>}

      <div className="my-6 flex items-center gap-3 text-[13px] text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {a.or}
        <span className="h-px flex-1 bg-border" />
      </div>

      <label htmlFor="a-key" className="block text-sm font-semibold">
        {a.keyLabel}
      </label>
      <input
        id="a-key"
        type="password"
        autoComplete="off"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        className={inputCls}
      />
      {error && <ErrorBox>{a.errors[error]}</ErrorBox>}
      <Button type="submit" size="lg" variant="outline" className="mt-5 w-full" disabled={busy}>
        {busy ? a.signingIn : a.login}
      </Button>
      <p className="mt-3.5 text-[13px] text-muted-foreground">{a.keyNote}</p>
    </form>
  );
}

/* -------------------------------- Dashboard -------------------------------- */

function Dashboard({ apiKey, onLogout }: { apiKey: string; onLogout: () => void }) {
  const { t, formatDate } = useI18n();
  const a = t.admin;
  const [view, setView] = useState<View>("list");
  const [rows, setRows] = useState<CredentialSummary[] | null>(null);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [degree, setDegree] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [issuer, setIssuer] = useState<IssuerInfo | null>(null);
  const [issued, setIssued] = useState<IssueResponse | null>(null);
  const [toRevoke, setToRevoke] = useState<CredentialSummary | null>(null);
  const [revoking, setRevoking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = async () => {
    try {
      setRows(await adminApi.list(apiKey));
      setError(null);
    } catch (e) {
      const key = toErrorKey(e);
      if (key === "badKey") return onLogout();
      setError(key);
    }
  };

  useEffect(() => {
    void load();
    // The university card needs GET /issuer; if the backend doesn't have it yet, the card stays hidden.
    adminApi.issuer(apiKey).then(setIssuer, () => setIssuer(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  // Options come from the diplomas actually issued.
  const years = useMemo(
    () => [...new Set((rows ?? []).map((r) => r.graduationYear))].sort((x, y) => y - x),
    [rows],
  );
  // Same degree saved in two languages ("Engineering degree" / "Diplôme d'ingénieur") counts once.
  const degreeKey = (value: string) => degreeCode(value) ?? value;
  const degrees = useMemo(() => [...new Set((rows ?? []).map((r) => degreeKey(r.degree)))].sort(), [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? [])
      .filter((r) => r.name.toLowerCase().includes(q))
      .filter((r) => !year || String(r.graduationYear) === year)
      .filter((r) => !degree || degreeKey(r.degree) === degree)
      .filter((r) => !status || r.status === status)
      .sort((x, y) => {
        const diff = new Date(x.issuedAt).getTime() - new Date(y.issuedAt).getTime();
        return sort === "newest" ? -diff : diff;
      });
  }, [rows, query, year, degree, status, sort]);

  const hasFilters = Boolean(query || year || degree || status || sort !== "newest");
  const resetFilters = () => {
    setQuery("");
    setYear("");
    setDegree("");
    setStatus("");
    setSort("newest");
  };

  const count = (s?: CredentialSummary["status"]) =>
    rows ? rows.filter((r) => !s || r.status === s).length : "—";

  const copy = async (id: string) => {
    await navigator.clipboard.writeText(shareLinkFor(id));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const confirmRevoke = async () => {
    if (!toRevoke) return;
    setRevoking(true);
    try {
      await adminApi.revoke(apiKey, toRevoke.id);
      setToRevoke(null);
      await load();
    } catch (e) {
      setError(toErrorKey(e));
      setToRevoke(null);
    } finally {
      setRevoking(false);
    }
  };

  if (view === "form") {
    return (
      <IssueForm
        apiKey={apiKey}
        onCancel={() => setView("list")}
        onIssued={(res) => {
          setIssued(res);
          setView("success");
          void load();
        }}
      />
    );
  }

  if (view === "success" && issued) {
    return (
      <Success
        issued={issued}
        onBack={() => setView("list")}
        onAnother={() => setView("form")}
      />
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight">{a.title}</h1>
          <p className="mt-1.5 text-lg text-muted-foreground">{a.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" size="lg" onClick={onLogout}>
            {a.logout}
          </Button>
          <Button size="lg" onClick={() => setView("form")}>
            <Plus aria-hidden="true" />
            {a.issueCta}
          </Button>
        </div>
      </div>

      {issuer && (
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border bg-accent/40 px-6 py-5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-brand-solid font-display text-lg font-extrabold text-on-brand">
            {issuer.name.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-64 flex-1">
            <p className="text-lg font-bold">{issuer.name}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-semibold",
                  issuer.trusted ? "text-success" : "text-destructive",
                )}
              >
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {issuer.trusted ? a.issuer.trusted : a.issuer.notTrusted}
              </span>
              <span className="font-mono break-all">{issuer.did}</span>
              <a
                href={addressUrl(issuer.address)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline"
              >
                Etherscan
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              {issuer.network && (
                <span>
                  {a.issuer.network} : {issuer.network}
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-3 gap-4">
        {(
          [
            [a.stats.total, count(), ""],
            [a.stats.valid, count("valid"), "text-success"],
            [a.stats.revoked, count("revoked"), "text-warning"],
          ] as const
        ).map(([label, value, color]) => (
          <div key={label} className={cn(card, "px-5 py-5")}>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={cn("mt-1.5 font-display text-3xl font-extrabold", color)}>{value}</p>
          </div>
        ))}
      </div>

      {error && <ErrorBox>{a.errors[error]}</ErrorBox>}

      <section className={cn(card, "mt-6 overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-5">
          <h2 className="text-lg font-bold">{a.listTitle}</h2>
          <label className="flex h-11 min-w-64 items-center gap-2 rounded-lg border border-input bg-background px-3 text-muted-foreground">
            <Search className="size-4" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={a.search}
              aria-label={a.search}
              className="flex-1 bg-transparent text-sm text-foreground outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b bg-background px-6 py-3.5">
          {(
            [
              [a.filters.year, year, setYear, a.filters.allF, years.map(String)],
              [a.filters.degree, degree, setDegree, a.filters.allM, degrees],
              [a.filters.status, status, setStatus, a.filters.allM, ["valid", "revoked"]],
            ] as const
          ).map(([label, value, set, all, options]) => (
            <label key={label} className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              {label}
              <select
                value={value}
                onChange={(e) => set(e.target.value)}
                className="h-10 rounded-lg border border-input bg-card px-2.5 text-sm text-foreground"
              >
                <option value="">{all}</option>
                {options.map((o) => (
                  <option key={o} value={o}>
                    {o === "valid" || o === "revoked"
                      ? a.status[o]
                      : label === a.filters.degree
                        ? degreeLabel(o, t)
                        : o}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            {a.filters.sort}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "oldest")}
              className="h-10 rounded-lg border border-input bg-card px-2.5 text-sm text-foreground"
            >
              <option value="newest">{a.filters.newest}</option>
              <option value="oldest">{a.filters.oldest}</option>
            </select>
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto cursor-pointer text-[13px] font-semibold text-brand-ink hover:underline"
            >
              {a.filters.reset}
            </button>
          )}
        </div>

        {rows === null ? (
          <p className="px-6 py-10 text-center text-muted-foreground">{a.loading}</p>
        ) : filtered.length === 0 ? (
          <p className="px-6 py-10 text-center text-muted-foreground">
            {rows.length === 0 ? a.empty : a.noMatch}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="text-left text-[13px] text-muted-foreground">
                  <th className="px-6 py-3 font-semibold">{a.cols.holder}</th>
                  <th className="px-3 py-3 font-semibold">{a.cols.degree}</th>
                  <th className="px-3 py-3 font-semibold">{a.cols.year}</th>
                  <th className="px-3 py-3 font-semibold">{a.cols.status}</th>
                  <th className="px-3 py-3 font-semibold">{a.cols.date}</th>
                  <th className="px-6 py-3 text-right font-semibold">{a.cols.actions}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="px-6 py-3.5 font-semibold">{r.name}</td>
                    <td className="px-3 py-3.5">
                      {degreeLabel(r.degree, t)}
                      {r.field && <span className="block text-[13px] text-muted-foreground">{r.field}</span>}
                    </td>
                    <td className="px-3 py-3.5">{r.graduationYear}</td>
                    <td className="px-3 py-3.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-semibold",
                          r.status === "valid" ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
                        )}
                      >
                        {a.status[r.status]}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-muted-foreground">{formatDate(r.issuedAt)}</td>
                    <td className="px-6 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => void copy(r.id)}>
                          {copiedId === r.id ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                          {copiedId === r.id ? a.copied : a.copyLink}
                        </Button>
                        {r.status === "valid" && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-destructive/30 text-destructive hover:bg-destructive-soft hover:text-destructive"
                            onClick={() => setToRevoke(r)}
                          >
                            {a.revoke}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AlertDialog open={toRevoke !== null} onOpenChange={(open) => !open && setToRevoke(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{a.revokeTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {a.revokeDescPrefix} <strong>{toRevoke?.name}</strong> {a.revokeDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revoking}>{a.cancel}</AlertDialogCancel>
            <AlertDialogAction
              disabled={revoking}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault(); // keep the dialog open until the transaction is done
                void confirmRevoke();
              }}
            >
              {revoking ? a.revoking : a.revoke}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/* ------------------------------- Issue form -------------------------------- */

function IssueForm({
  apiKey,
  onCancel,
  onIssued,
}: {
  apiKey: string;
  onCancel: () => void;
  onIssued: (res: IssueResponse) => void;
}) {
  const { t } = useI18n();
  const a = t.admin;
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  // Codes are saved, not translated text, so the language of the form doesn't matter.
  const [degree, setDegree] = useState<string>("engineering");
  const [field, setField] = useState("");
  const [honors, setHonors] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setDetail(null);
    if (!name.trim() || !address.trim() || !degree || !field.trim() || !year) return setError("required");
    if (!/^0x[a-fA-F0-9]{40}$/.test(address.trim())) return setError("invalidAddress");
    setBusy(true);
    try {
      const res = await adminApi.issue(apiKey, {
        name: name.trim(),
        studentAddress: address.trim(),
        degree,
        field: field.trim(),
        ...(honors ? { honors } : {}),
        graduationYear: Number(year),
      });
      onIssued(res);
    } catch (err) {
      setError(toErrorKey(err));
      // A 422 from FastAPI carries a list of field errors: show the backend's message as is.
      if (err instanceof ApiError && err.status === 422) setDetail(err.message);
    } finally {
      setBusy(false);
    }
  };

  const label = "text-sm font-semibold";

  return (
    <>
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {a.backToList}
      </button>
      <h1 className="mt-3.5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{a.formTitle}</h1>
      <p className="mt-2 text-lg text-muted-foreground">{a.formDesc}</p>

      <form
        onSubmit={(e) => void submit(e)}
        className={cn(card, "mt-7 grid max-w-3xl gap-x-6 gap-y-5 p-7 sm:grid-cols-2 sm:p-8")}
      >
        <div className="sm:col-span-2">
          <label htmlFor="f-name" className={label}>
            {a.form.name}
          </label>
          <input id="f-name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="f-addr" className={label}>
            {a.form.address}
          </label>
          <input
            id="f-addr"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="0x…"
            className={cn(inputCls, "font-mono text-sm")}
          />
          <p className="mt-1.5 text-[13px] text-muted-foreground">{a.form.addressHint}</p>
        </div>
        <div>
          <label htmlFor="f-degree" className={label}>
            {a.form.degree}
          </label>
          <select id="f-degree" value={degree} onChange={(e) => setDegree(e.target.value)} className={inputCls}>
            {DEGREE_CODES.map((code) => (
              <option key={code} value={code}>
                {t.degrees[code]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-field" className={label}>
            {a.form.field}
          </label>
          <input id="f-field" value={field} onChange={(e) => setField(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="f-honors" className={label}>
            {a.form.honors} <span className="font-normal text-muted-foreground">{a.form.optional}</span>
          </label>
          <select id="f-honors" value={honors} onChange={(e) => setHonors(e.target.value)} className={inputCls}>
            <option value="">{a.honorsNone}</option>
            {HONORS_CODES.map((code) => (
              <option key={code} value={code}>
                {t.honors[code]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-year" className={label}>
            {a.form.year}
          </label>
          <input
            id="f-year"
            type="number"
            min={1950}
            max={2100}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={inputCls}
          />
        </div>

        {error && (
          <div className="sm:col-span-2">
            <ErrorBox>
              {a.errors[error]}
              {detail && <span className="mt-1 block font-mono text-xs break-all">{detail}</span>}
            </ErrorBox>
          </div>
        )}

        <div className="flex justify-end gap-2.5 border-t pt-5 sm:col-span-2">
          <Button type="button" variant="outline" size="lg" onClick={onCancel} disabled={busy}>
            {a.cancel}
          </Button>
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? a.submitting : a.submit}
          </Button>
        </div>
      </form>
    </>
  );
}

/* --------------------------------- Success --------------------------------- */

function Success({
  issued,
  onBack,
  onAnother,
}: {
  issued: IssueResponse;
  onBack: () => void;
  onAnother: () => void;
}) {
  const a = useI18n().t.admin;
  const [copied, setCopied] = useState(false);
  const link = shareLinkFor(issued.id);

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn(card, "mx-auto max-w-xl p-8 text-center sm:p-9")}>
      <span className="mx-auto flex size-15 items-center justify-center rounded-full bg-success text-white">
        <Check className="size-7" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-3xl font-extrabold">{a.successTitle}</h1>
      <p className="mt-2 text-muted-foreground">
        {a.successDesc} <strong className="text-foreground">{issued.name}</strong>.
      </p>
      <dl className="mt-6 space-y-3 rounded-xl border bg-background px-5 py-4 text-left text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{a.successId}</dt>
          <dd className="min-w-0 font-mono break-all">{issued.id}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{a.successTx}</dt>
          <dd className="min-w-0 font-mono break-all">
            <a
              href={txUrl(issued.txHash)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-brand-ink underline-offset-2 hover:underline"
            >
              {issued.txHash}
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          </dd>
        </div>
      </dl>
      <label htmlFor="s-link" className="mt-5 block text-left text-[13px] font-semibold">
        {a.successLink}
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="s-link"
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
          className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 font-mono text-[13px]"
        />
        <Button className="h-11" onClick={() => void copy()}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? a.copied : a.copy}
        </Button>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button variant="outline" size="lg" onClick={onBack}>
          {a.backToList}
        </Button>
        <Button size="lg" onClick={onAnother}>
          {a.issueAnother}
        </Button>
      </div>
    </div>
  );
}

function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="mt-4 flex items-start gap-2 rounded-xl bg-destructive-soft px-4 py-3 text-left text-sm text-destructive"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}