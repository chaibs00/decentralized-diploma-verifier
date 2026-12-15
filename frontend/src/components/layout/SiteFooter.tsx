import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/layout/Logo";
import { useI18n } from "@/components/providers/LanguageProvider";

export function SiteFooter() {
  const { t } = useI18n();
  const link = "text-sm text-muted-foreground transition-colors hover:text-foreground";
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between lg:px-8">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-sm text-muted-foreground">{t.footer.tagline}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/" className={link}>
            {t.nav.home}
          </Link>
          <Link to="/student-wallet" className={link}>
            {t.nav.student}
          </Link>
          <Link to="/employer-portal" className={link}>
            {t.nav.employer}
          </Link>
          <Link to="/about" className={link}>
            {t.nav.about}
          </Link>
        </nav>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
          © 2026 DiplomaChain · {t.footer.rights} {t.common.prototypeNote}
        </p>
      </div>
    </footer>
  );
}
