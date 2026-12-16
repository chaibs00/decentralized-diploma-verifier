import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";

import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";

const linkBase =
  "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";
const linkActive = "bg-accent font-semibold text-accent-foreground hover:bg-accent";

export function SiteHeader() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const links = (
    <>
      <Link
        to="/"
        className={linkBase}
        activeProps={{ className: linkActive }}
        activeOptions={{ exact: true }}
        onClick={close}
      >
        {t.nav.home}
      </Link>
      <Link
        to="/employer-portal"
        className={linkBase}
        activeProps={{ className: linkActive }}
        onClick={close}
      >
        {t.nav.verify}
      </Link>
      <Link
        to="/student-wallet"
        className={linkBase}
        activeProps={{ className: linkActive }}
        onClick={close}
      >
        {t.nav.graduate}
      </Link>
    </>
  );

  return (
    // Transparent sticky wrapper: only the rounded bar is visible, floating above the page.
    <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl items-center gap-3 rounded-full border bg-card/85 py-2 pr-2 pl-5 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.25)] backdrop-blur-md">
        <Link to="/" aria-label="DiplomaChain" className="shrink-0" onClick={close}>
          <Logo />
        </Link>

        <nav aria-label="Main" className="mx-auto hidden items-center gap-1 md:flex">
          {links}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <LanguageSwitcher />
          <ThemeToggle />
          <Button
            variant="outline"
            size="icon"
            className="rounded-full md:hidden"
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {open && (
        <nav
          aria-label="Mobile"
          className="reveal mx-auto mt-2 flex max-w-6xl flex-col gap-1 rounded-2xl border bg-card p-2 shadow-lg md:hidden"
        >
          {links}
        </nav>
      )}
    </header>
  );
}