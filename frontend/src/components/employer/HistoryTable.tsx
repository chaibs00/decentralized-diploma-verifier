import { History } from "lucide-react";

import { StatusBadge } from "@/components/credentials/StatusBadge";
import { useI18n } from "@/components/providers/LanguageProvider";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { VerificationResult } from "@/services/verification";

export function HistoryTable({ results }: { results: VerificationResult[] }) {
  const { t, lang } = useI18n();
  const e = t.employer;
  const locale = lang === "fr" ? "fr-FR" : "en-GB";

  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
      <div className="px-6 pt-5 pb-3">
        <h2 className="text-lg font-bold">{e.historyTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{e.historyNote}</p>
      </div>
      {results.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-brand">
            <History className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">{e.historyEmpty}</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-6">{e.table.credential}</TableHead>
              <TableHead>{e.table.issuer}</TableHead>
              <TableHead>{e.table.time}</TableHead>
              <TableHead className="pr-6 text-right">{e.table.result}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((r, i) => (
              <TableRow
                key={`${r.verifiedAt}-${i}`}
                data-testid="history-row"
                className="transition-colors hover:bg-accent/60"
              >
                <TableCell className="pl-6">
                  {r.credential ? (
                    <>
                      <p className="font-semibold whitespace-nowrap">
                        {r.credential.credentialSubject.degree.name}
                      </p>
                      <p className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                        {r.credential.id}
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">{e.unreadableShort}</p>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap">{r.issuer?.name || "—"}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {new Date(r.verifiedAt).toLocaleString(locale)}
                </TableCell>
                <TableCell className="pr-6 text-right">
                  <StatusBadge status={r.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
