import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";

export interface DashboardItem<K extends string> {
  key: K;
  label: string;
  icon: LucideIcon;
}

/** Shared dashboard frame: sidebar on desktop, scrollable tab row on phones. */
export function DashboardShell<K extends string>({
  eyebrow,
  title,
  subtitle,
  items,
  active,
  onSelect,
  sidebarFooter,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: DashboardItem<K>[];
  active: K;
  onSelect: (key: K) => void;
  sidebarFooter?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-10">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border bg-card p-2 shadow-card lg:p-3">
          <p className="hidden px-3 pt-2 pb-3 text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase lg:block">
            {eyebrow}
          </p>
          <nav
            aria-label={`${eyebrow} – ${t.nav.sections}`}
            className="flex gap-1 overflow-x-auto lg:flex-col"
          >
            {items.map((item) => {
              const isActive = item.key === active;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSelect(item.key)}
                  className={cn(
                    "group flex shrink-0 cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-brand group-hover:bg-accent",
                    )}
                  >
                    <item.icon className="size-4" aria-hidden="true" />
                  </span>
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
        {sidebarFooter && <div className="mt-4 hidden lg:block">{sidebarFooter}</div>}
      </aside>

      <div className="mt-6 min-w-0 lg:mt-0">
        <header className="mb-6">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">{subtitle}</p>
        </header>
        <div key={active} className="reveal space-y-6">
          {children}
        </div>
      </div>
    </div>
  );
}
