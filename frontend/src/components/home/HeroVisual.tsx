import { GraduationCap, ShieldCheck } from "lucide-react";

import { useI18n } from "@/components/providers/LanguageProvider";

const serif = { fontFamily: "'EB Garamond', Georgia, serif" };

/** Small sample paper diploma shown in the hero (demo data only). */
export function HeroVisual() {
  const { t } = useI18n();
  const d = t.home.diploma;

  return (
    <div className="mx-auto w-full max-w-[520px] rounded-md border border-[#e6dcc3] bg-[#fffdf6] p-3 text-[#1f2937] shadow-[0_28px_56px_-28px_rgba(15,23,42,0.45)]">
      <div className="border-[3px] border-double border-[#b89b5e] px-8 pt-7 pb-6 text-center">
        {/* University */}
        <div className="flex items-center justify-center gap-2 text-[#7c6a3c]">
          <GraduationCap className="size-[18px]" aria-hidden="true" />
          <span style={serif} className="text-[13px] font-semibold tracking-[0.18em] uppercase">
            {d.university}
          </span>
        </div>

        {/* Degree and holder */}
        <p style={serif} className="mt-4 text-[17px] text-[#6b5a33] italic">
          {d.degree}
        </p>
        <p className="mt-2.5 text-xs text-[#6b7280]">{d.awardedTo}</p>
        <p style={serif} className="mt-1 text-[34px] leading-tight font-semibold text-[#111827]">
          {d.holder}
        </p>
        <p className="mt-2 text-[13px] leading-normal text-[#4b5563]">
          {d.details}
          <br />
          {d.honorsDate}
        </p>

        {/* Signature, seal, QR */}
        <div className="mt-6 flex items-end justify-between gap-4">
          <div className="text-left">
            <div style={serif} className="w-[120px] border-b border-[#9ca3af] text-xl text-[#374151] italic">
              R. Whitmore
            </div>
            <p className="mt-1 text-[11px] text-[#6b7280]">{d.president}</p>
          </div>
          <div
            className="flex size-16 items-center justify-center rounded-full border-2 border-[#b89b5e] text-[#b89b5e]"
            aria-hidden="true"
          >
            <div className="flex size-[50px] items-center justify-center rounded-full border border-dashed border-[#b89b5e]">
              <ShieldCheck className="size-[22px]" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <svg
              width="52"
              height="52"
              viewBox="0 0 21 21"
              role="img"
              aria-label={d.verify}
              shapeRendering="crispEdges"
            >
              <rect width="21" height="21" fill="#ffffff" />
              <path fill="#1f2937" d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z" />
              <path fill="#ffffff" d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z" />
              <path
                fill="#1f2937"
                d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2zM8 1h1v2H8zM10 0h2v1h-2zM9 4h2v2H9zM12 3h1v3h-1zM8 8h2v1H8zM11 8h3v2h-3zM15 8h2v1h-2zM18 9h3v1h-3zM0 9h2v2H0zM3 8h2v2H3zM9 10h1v3H9zM12 11h2v1h-2zM15 11h1v3h-1zM17 12h3v1h-3zM8 14h3v1H8zM12 14h2v2h-2zM16 15h2v2h-2zM19 15h2v1h-2zM9 16h2v2H9zM13 17h2v1h-2zM8 19h2v2H8zM11 19h3v1h-3zM17 18h1v3h-1zM19 19h2v2h-2z"
              />
            </svg>
            <span className="text-[10px] text-[#6b7280]">{d.verify}</span>
          </div>
        </div>
      </div>
    </div>
  );
}