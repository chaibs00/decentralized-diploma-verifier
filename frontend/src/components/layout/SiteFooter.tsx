import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/layout/Logo";
import { useI18n } from "@/components/providers/LanguageProvider";

export function SiteFooter() {
  const { t } = useI18n();
  const f = t.footer;
  const link = "text-sm text-muted-foreground transition-colors hover:text-foreground";

  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <Logo />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/employer-portal" className={link}>
            {f.verify}
          </Link>
          <Link to="/student-wallet" className={link}>
            {f.graduate}
          </Link>
          {/* University page doesn't exist yet: points home for now. */}
          <Link to="/" className={link}>
            {f.university}
          </Link>
        </nav>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
          © 2026 DiplomaChain · {f.rights}
        </p>
      </div>
    </footer>
  );
}