import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";

import { ConnectWalletButton } from "@/components/layout/ConnectWalletButton";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useI18n } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";

const linkBase =
  "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";
const linkActive = "bg-accent text-accent-foreground";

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
        to="/student-wallet"
        className={linkBase}
        activeProps={{ className: linkActive }}
        onClick={close}
      >
        {t.nav.student}
      </Link>
      <Link
        to="/employer-portal"
        className={linkBase}
        activeProps={{ className: linkActive }}
        onClick={close}
      >
        {t.nav.employer}
      </Link>
      <Link
        to="/about"
        className={linkBase}
        activeProps={{ className: linkActive }}
        onClick={close}
      >
        {t.nav.about}
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="DiplomaChain" className="shrink-0" onClick={close}>
          <Logo />
        </Link>
        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
          {links}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
          <div className="hidden sm:block">
            <ConnectWalletButton />
          </div>
          <Button
            variant="outline"
            size="icon"
            className="lg:hidden"
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <div className="reveal border-t bg-card lg:hidden">
          <nav
            aria-label="Mobile"
            className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6"
          >
            {links}
            <div className="pt-2 sm:hidden">
              <ConnectWalletButton />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
