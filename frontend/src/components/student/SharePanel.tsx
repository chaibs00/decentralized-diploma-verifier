import { Download } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

import { DemoNotice } from "@/components/credentials/DemoNotice";
import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { DisclosableField, VerifiableCredential } from "@/types/credential";

const FIELDS: DisclosableField[] = [
  "name",
  "studentId",
  "degree",
  "field",
  "graduationDate",
  "honors",
  "issuer",
];

function valueOf(c: VerifiableCredential, field: DisclosableField): string {
  switch (field) {
    case "name":
      return c.credentialSubject.name;
    case "studentId":
      return c.credentialSubject.studentId;
    case "degree":
      return c.credentialSubject.degree.name;
    case "field":
      return c.credentialSubject.degree.field;
    case "graduationDate":
      return c.credentialSubject.graduationDate;
    case "honors":
      return c.credentialSubject.honors;
    case "issuer":
      return c.issuer.name;
  }
}

/** Builds the QR payload from the chosen fields only. Not a cryptographic presentation. */
export function buildDemoPresentation(c: VerifiableCredential, fields: DisclosableField[]) {
  return {
    type: "DemoPresentation",
    credentialId: c.id,
    disclosed: Object.fromEntries(fields.map((f) => [f, valueOf(c, f)])),
  };
}

function downloadJson(c: VerifiableCredential) {
  const blob = new Blob([JSON.stringify(c, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${c.id.split(":").pop() ?? "credential"}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function SharePanel({ credential }: { credential: VerifiableCredential }) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<DisclosableField[]>(["degree", "field", "issuer"]);

  const toggle = (field: DisclosableField, on: boolean) =>
    setSelected((prev) => (on ? [...prev, field] : prev.filter((f) => f !== field)));

  const ordered = FIELDS.filter((f) => selected.includes(f));
  const payload = JSON.stringify(buildDemoPresentation(credential, ordered));

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-card">
      <h2 className="text-lg font-semibold">{t.student.share}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.student.shareDesc}</p>

      <div className="mt-6 grid gap-8 md:grid-cols-[1fr_auto]">
        <fieldset>
          <legend className="text-sm font-semibold">{t.student.disclosureTitle}</legend>
          <ul className="mt-3 space-y-1">
            {FIELDS.map((field) => {
              const id = `disclose-${field}`;
              return (
                <li key={field}>
                  <label
                    htmlFor={id}
                    className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted"
                  >
                    <Checkbox
                      id={id}
                      checked={selected.includes(field)}
                      onCheckedChange={(v) => toggle(field, v === true)}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{t.student.fields[field]}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {valueOf(credential, field)}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div className="md:w-56">
          <p className="text-sm font-semibold">{t.student.qrTitle}</p>
          <div className="mt-3 flex aspect-square w-full max-w-56 items-center justify-center rounded-xl border bg-background p-4">
            {ordered.length > 0 ? (
              <QRCodeSVG
                value={payload}
                size={256}
                level="L"
                className="h-full w-full"
                title={t.student.qrTitle}
              />
            ) : (
              <p className="text-center text-xs text-muted-foreground">{t.student.qrEmpty}</p>
            )}
          </div>
        </div>
      </div>

      <DemoNotice className="mt-6">{t.student.disclosureNote}</DemoNotice>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t pt-5">
        <Button variant="outline" onClick={() => downloadJson(credential)}>
          <Download />
          {t.student.download}
        </Button>
        <p className="text-xs text-muted-foreground">{t.student.downloadHint}</p>
      </div>
    </section>
  );
}
