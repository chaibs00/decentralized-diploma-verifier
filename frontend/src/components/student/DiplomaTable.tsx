import { ArrowRight } from "lucide-react";

import { StatusBadge } from "@/components/credentials/StatusBadge";
import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { HeldCredential } from "@/services/credentials";

export function DiplomaTable({
  items,
  onView,
}: {
  /** null while loading. */
  items: HeldCredential[] | null;
  onView: (id: string) => void;
}) {
  const { t, formatDate } = useI18n();
  const h = t.student.table;
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
      <h2 className="px-6 pt-5 pb-3 text-lg font-bold">{t.student.collection}</h2>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-6">{h.diploma}</TableHead>
            <TableHead>{h.issuer}</TableHead>
            <TableHead>{h.issued}</TableHead>
            <TableHead>{h.status}</TableHead>
            <TableHead className="pr-6" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items === null
            ? [0, 1, 2].map((i) => (
                <TableRow key={i}>
                  <TableCell className="pl-6" colSpan={5}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ))
            : items.map(({ credential: c, status }) => (
                <TableRow key={c.id} className="transition-colors hover:bg-accent/60">
                  <TableCell className="pl-6">
                    <p className="font-semibold whitespace-nowrap">
                      {c.credentialSubject.degree.name}
                    </p>
                    <p className="text-xs whitespace-nowrap text-muted-foreground">
                      {c.credentialSubject.degree.field}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{c.issuer.name}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(c.issuanceDate)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={status} />
                  </TableCell>
                  <TableCell className="pr-6 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`${h.view}: ${c.credentialSubject.degree.name}`}
                      onClick={() => onView(c.id)}
                    >
                      {h.view}
                      <ArrowRight />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </section>
  );
}
