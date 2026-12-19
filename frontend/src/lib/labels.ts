/**
 * Degree and distinction are saved as language-independent codes
 * ("engineering", "good"…) and translated only for display.
 * Older diplomas saved as free text ("Engineering degree", "Diplôme d'ingénieur", "Bien"…)
 * are recognised through the aliases below.
 */
import type { Dict } from "@/i18n/translations";

export const DEGREE_CODES = ["engineering", "master", "bachelor", "doctorate"] as const;
export const HONORS_CODES = ["pass", "fairlyGood", "good", "veryGood"] as const;
export type DegreeCode = (typeof DEGREE_CODES)[number];
export type HonorsCode = (typeof HONORS_CODES)[number];

const clean = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/[’']/g, "'");

const DEGREE_ALIASES: Record<string, DegreeCode> = {
  engineering: "engineering",
  "engineering degree": "engineering",
  "state engineering degree": "engineering",
  "diplome d'ingenieur": "engineering",
  "diplome d'ingenieur d'etat": "engineering",
  ingenieur: "engineering",
  master: "master",
  "master's degree": "master",
  bachelor: "bachelor",
  "bachelor's degree": "bachelor",
  licence: "bachelor",
  doctorate: "doctorate",
  doctorat: "doctorate",
  phd: "doctorate",
};

const HONORS_ALIASES: Record<string, HonorsCode> = {
  pass: "pass",
  passable: "pass",
  fairlygood: "fairlyGood",
  "fairly good": "fairlyGood",
  "assez bien": "fairlyGood",
  good: "good",
  bien: "good",
  verygood: "veryGood",
  "very good": "veryGood",
  "tres bien": "veryGood",
};

export const degreeCode = (value: string): DegreeCode | null => DEGREE_ALIASES[clean(value)] ?? null;
export const honorsCode = (value: string): HonorsCode | null => HONORS_ALIASES[clean(value)] ?? null;

/** Translated label; unknown values are shown as they were saved. */
export function degreeLabel(value: string | null | undefined, t: Dict): string | null {
  if (!value) return null;
  const code = degreeCode(value);
  return code ? t.degrees[code] : value;
}

export function honorsLabel(value: string | null | undefined, t: Dict): string | null {
  if (!value) return null;
  const code = honorsCode(value);
  return code ? t.honors[code] : value;
}