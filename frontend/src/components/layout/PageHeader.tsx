import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b bg-hero">
      <div className="absolute inset-0 grid-lines" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8 lg:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.16em] text-brand-ink uppercase">{eyebrow}</p>
          <h1 className="mt-3 text-3xl leading-tight font-extrabold sm:text-4xl">{title}</h1>
          <p className="mt-3 text-base text-muted-foreground">{subtitle}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
