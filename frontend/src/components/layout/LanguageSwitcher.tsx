import { useI18n } from "@/components/providers/LanguageProvider";
import type { Lang } from "@/i18n/translations";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Lang; label: string; name: string }[] = [
  { value: "en", label: "EN", name: "English" },
  { value: "fr", label: "FR", name: "Français" },
];

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t.nav.language}
      className="inline-flex shrink-0 items-center rounded-full border bg-secondary p-0.5"
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-label={o.name}
          aria-pressed={lang === o.value}
          onClick={() => setLang(o.value)}
          className={cn(
            "cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
            lang === o.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
