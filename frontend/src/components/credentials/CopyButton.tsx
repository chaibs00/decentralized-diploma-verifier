import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";

export function CopyButton({ value }: { value: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      className="shrink-0"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        });
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? t.common.copied : t.common.copy}
    </Button>
  );
}
