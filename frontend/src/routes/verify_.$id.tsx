import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { ResultView, type Outcome } from "@/components/verify/ResultView";
import { api, ApiError } from "@/lib/api";
import { decodeDiploma } from "@/lib/jwt";
import { pageMeta } from "@/lib/seo";
import { verifyJwt } from "@/lib/verifyLocal";

// "verify_" (with the underscore) makes /verify/<id> its own page, not a child of /verify.
export const Route = createFileRoute("/verify_/$id")({
  head: () => ({
    meta: pageMeta(
      "Verification result – DiplomaChain",
      "Result of the verification of a diploma shared by link or QR code.",
    ),
  }),
  component: PublicResultPage,
});

type ErrorKey = "notFound" | "network" | "generic";

function PublicResultPage() {
  const { id } = Route.useParams();
  const { t } = useI18n();
  const v = t.verify;
  const navigate = useNavigate();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [error, setError] = useState<ErrorKey | null>(null);

  // Runs in the browser only: fetch the diploma by its ID, then verify it on the blockchain.
  useEffect(() => {
    let cancelled = false;
    setOutcome(null);
    setError(null);
    void (async () => {
      try {
        const { jwt } = await api.getCredential(id);
        const response = await verifyJwt(jwt);
        if (!cancelled) setOutcome({ response, claims: decodeDiploma(jwt) });
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError) {
          setError(e.status === 0 ? "network" : e.status === 404 || e.status === 422 ? "notFound" : "generic");
        } else {
          setError("generic");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const goToVerify = () => void navigate({ to: "/verify" });

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{v.publicTitle}</h1>
      <p className="mt-2.5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{v.publicSubtitle}</p>

      {outcome ? (
        <ResultView outcome={outcome} onReset={goToVerify} />
      ) : error ? (
        <div className="mt-8">
          <p
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive-soft px-5 py-4 text-destructive"
          >
            <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            {v.errors[error]}
          </p>
          <Button variant="outline" size="lg" className="mt-6" onClick={goToVerify}>
            {v.again}
          </Button>
        </div>
      ) : (
        <div className="mt-8 flex items-center gap-3 rounded-2xl border bg-card px-6 py-6 text-muted-foreground">
          <span
            className="size-5 animate-spin rounded-full border-2 border-brand border-t-transparent"
            aria-hidden="true"
          />
          {v.loading}
        </div>
      )}
    </div>
  );
}