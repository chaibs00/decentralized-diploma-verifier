import { CameraOff } from "lucide-react";

import { useI18n } from "@/components/providers/LanguageProvider";

/** Scanner layout only: a camera/decoder integration plugs in here later. */
export function ScannerPanel() {
  const { t } = useI18n();
  const corner = "absolute size-7 border-brand";
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-card">
      <h2 className="text-lg font-semibold">{t.employer.scanTitle}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.employer.scanDesc}</p>
      <div className="relative mx-auto mt-5 flex aspect-square w-full max-w-64 items-center justify-center rounded-xl border bg-muted text-foreground">
        <span className={`${corner} top-4 left-4 rounded-tl-lg border-t-2 border-l-2`} />
        <span className={`${corner} top-4 right-4 rounded-tr-lg border-t-2 border-r-2`} />
        <span className={`${corner} bottom-4 left-4 rounded-bl-lg border-b-2 border-l-2`} />
        <span className={`${corner} right-4 bottom-4 rounded-br-lg border-r-2 border-b-2`} />
        <CameraOff className="size-9 text-muted-foreground" aria-hidden="true" />
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">{t.employer.scanUnavailable}</p>
    </section>
  );
}
