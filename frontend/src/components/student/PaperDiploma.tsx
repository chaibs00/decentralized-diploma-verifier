import { ShieldCheck } from "lucide-react";

const serif = { fontFamily: "'EB Garamond', Georgia, serif" };

export interface PaperDiplomaProps {
  university: string;
  degree: string;
  awardedTo: string;
  holder: string;
  /** Lines under the holder's name, e.g. "Computer Engineering" and "Good · 2026". */
  lines: string[];
}

/** A diploma drawn like a paper certificate, filled with real data. */
export function PaperDiploma({ university, degree, awardedTo, holder, lines }: PaperDiplomaProps) {
  return (
    <div className="rounded-md border border-[#e6dcc3] bg-[#fffdf6] p-3 text-[#1f2937] shadow-[0_28px_56px_-28px_rgba(15,23,42,0.45)]">
      <div className="border-[3px] border-double border-[#b89b5e] px-6 pt-9 pb-7 text-center sm:px-8">
        <p style={serif} className="text-[13px] font-semibold tracking-[0.18em] text-[#7c6a3c] uppercase">
          {university}
        </p>
        <p style={serif} className="mt-4 text-lg text-[#6b5a33] italic">
          {degree}
        </p>
        <p className="mt-2.5 text-xs text-[#6b7280]">{awardedTo}</p>
        <p style={serif} className="mt-1 text-[38px] leading-tight font-semibold text-[#111827]">
          {holder}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
          {lines.map((line, i) => (
            <span key={line}>
              {i > 0 && <br />}
              {line}
            </span>
          ))}
        </p>
        <div className="mt-7 flex justify-end">
          <span
            className="flex size-16 items-center justify-center rounded-full border-2 border-[#b89b5e] text-[#b89b5e]"
            aria-hidden="true"
          >
            <ShieldCheck className="size-[22px]" />
          </span>
        </div>
      </div>
    </div>
  );
}