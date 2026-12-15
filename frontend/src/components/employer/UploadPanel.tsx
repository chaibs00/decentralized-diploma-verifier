import { FileJson, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function UploadPanel({
  value,
  onChange,
  onVerify,
  busy,
}: {
  value: string;
  onChange: (raw: string) => void;
  onVerify: () => void;
  busy: boolean;
}) {
  const { t } = useI18n();
  const e = t.employer;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const readFile = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    void file.text().then(onChange);
  };

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-card">
      <h2 className="text-lg font-semibold">{e.uploadTitle}</h2>
      <div
        onDragOver={(ev) => {
          ev.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(ev) => {
          ev.preventDefault();
          setDragging(false);
          readFile(ev.dataTransfer.files[0]);
        }}
        className={cn(
          "mt-4 flex flex-col items-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
          dragging ? "border-brand bg-accent" : "border-input bg-muted/50 hover:border-brand/60",
        )}
      >
        <Upload className="size-7 text-brand" aria-hidden="true" />
        <p className="mt-3 text-sm text-muted-foreground">{e.uploadDesc}</p>
        <Button variant="outline" className="mt-4" onClick={() => inputRef.current?.click()}>
          <FileJson />
          {e.chooseFile}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          aria-label={e.chooseFile}
          data-testid="vc-file-input"
          onChange={(ev) => {
            readFile(ev.target.files?.[0]);
            ev.target.value = "";
          }}
        />
        {fileName && <p className="mt-3 font-mono text-xs text-muted-foreground">{fileName}</p>}
      </div>

      <div className="mt-5">
        <Label htmlFor="vc-json">{e.pasteLabel}</Label>
        <Textarea
          id="vc-json"
          value={value}
          onChange={(ev) => {
            setFileName(null);
            onChange(ev.target.value);
          }}
          placeholder={e.pastePlaceholder}
          rows={7}
          spellCheck={false}
          className="mt-2 font-mono text-xs"
        />
      </div>

      <Button
        size="lg"
        className="mt-5 w-full sm:w-auto"
        onClick={onVerify}
        disabled={busy || value.trim() === ""}
      >
        {busy ? e.verifying : e.verify}
      </Button>
    </section>
  );
}
