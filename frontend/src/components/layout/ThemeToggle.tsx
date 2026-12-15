import { Moon, Sun } from "lucide-react";

import { useI18n } from "@/components/providers/LanguageProvider";
import { useTheme } from "@/components/providers/ThemeProvider";

/** Sliding switch. Position follows the `dark` class, so it is right before hydration too. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const label = theme === "dark" ? t.nav.themeToLight : t.nav.themeToDark;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === "dark"}
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className="group relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border bg-secondary hover:border-brand/50"
    >
      <Sun
        className="absolute left-1.5 size-4 text-warning opacity-0 transition-opacity duration-300 dark:opacity-60"
        aria-hidden="true"
      />
      <Moon
        className="absolute right-1.5 size-4 text-brand opacity-60 transition-opacity duration-300 dark:opacity-0"
        aria-hidden="true"
      />
      <span className="absolute left-0.5 flex size-6.5 items-center justify-center rounded-full bg-card shadow-card transition-transform duration-300 ease-out group-hover:scale-105 dark:translate-x-6">
        <Sun className="size-3.5 text-warning dark:hidden" aria-hidden="true" />
        <Moon className="hidden size-3.5 text-brand dark:block" aria-hidden="true" />
      </span>
    </button>
  );
}
