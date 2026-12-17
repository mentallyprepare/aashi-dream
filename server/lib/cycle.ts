// Single source of truth for which intake Anushka is applying for.
// Change TARGET_INTAKE_YEAR and restart the API to move every seeded date to that cycle.

export const TARGET_INTAKE_YEAR = 2028;

/** Academic year label for the intake, e.g. "2028/29". */
export const TARGET_CYCLE_LABEL = `${TARGET_INTAKE_YEAR}/${String(TARGET_INTAKE_YEAR + 1).slice(2)}`;
export const TARGET_INTAKE_LABEL = `September ${TARGET_INTAKE_YEAR}`;

/**
 * Application deadlines for a September intake fall between September of the previous
 * year and the end of August of the intake year. Anything earlier belongs to an old cycle.
 */
export const CYCLE_START = `${TARGET_INTAKE_YEAR - 1}-09-01`;
export const CYCLE_END = `${TARGET_INTAKE_YEAR}-08-31`;

/** Tests are booked so scores exist before the first scholarship forms open. */
export const TEST_PLAN = {
  ieltsMonth: `${TARGET_INTAKE_YEAR - 1}-08`,
  greMonth: `${TARGET_INTAKE_YEAR - 1}-08`,
  windowLabel: `July-August ${TARGET_INTAKE_YEAR - 1}`,
  bookBy: `${TARGET_INTAKE_YEAR - 1}-05-31`,
};

function addYears(isoDate: string, years: number) {
  const [year, rest] = [Number(isoDate.slice(0, 4)), isoDate.slice(4)];
  return `${year + years}${rest}`;
}

/** Number of whole years a date must move forward to land inside the target cycle. */
export function yearsToTargetCycle(isoDate?: string | null) {
  if (!isoDate || !/^\d{4}-\d{2}/.test(isoDate)) return 0;
  let years = 0;
  while (addYears(isoDate, years).slice(0, 10) < CYCLE_START) years += 1;
  return years;
}

/** Moves a deadline forward by whole years until it falls inside the target cycle. Idempotent. */
export function shiftIntoTargetCycle(isoDate: string): string;
export function shiftIntoTargetCycle(isoDate?: string | null): string | null | undefined;
export function shiftIntoTargetCycle(isoDate?: string | null) {
  if (!isoDate) return isoDate;
  const years = yearsToTargetCycle(isoDate);
  return years ? addYears(isoDate, years) : isoDate;
}

export function shiftByYears(isoDate: string | undefined, years: number) {
  return isoDate && years ? addYears(isoDate, years) : isoDate;
}

/** Rewrites cycle labels written for an older intake, e.g. "2027/28" -> "2028/29", "Fall 2027" -> "Fall 2028". */
export function relabelCycleText(text: string, years: number) {
  if (!years) return text;
  return text
    .replace(/\b(20\d{2})\/(\d{2})\b/g, (_m, a: string, b: string) => `${Number(a) + years}/${String(Number(b) + years).padStart(2, "0")}`)
    .replace(/\b(20\d{2})-(20\d{2})\b/g, (_m, a: string, b: string) => `${Number(a) + years}-${Number(b) + years}`)
    .replace(/\b(Fall|Autumn|September|Spring) (20\d{2})\b/g, (_m, season: string, year: string) => `${season} ${Number(year) + years}`)
    .replace(/\b(20\d{2}) (cohort|entry)\b/g, (_m, year: string, word: string) => `${Number(year) + years} ${word}`);
}

export type IntakeOption = {
  key: string;
  label: string;
  role: "primary" | "backup";
  starts: string;
  applyWindow: string;
  regions: string[];
  pros: string[];
  cons: string[];
};

/**
 * Intakes Anushka is considering. September is the main plan; February is the earlier backup route.
 * Regional timings are typical patterns, not verified course dates: confirm each course page.
 */
export const INTAKE_OPTIONS: IntakeOption[] = [
  {
    key: "sep",
    label: TARGET_INTAKE_LABEL,
    role: "primary",
    starts: `${TARGET_INTAKE_YEAR}-09`,
    applyWindow: `Sep ${TARGET_INTAKE_YEAR - 1} - spring ${TARGET_INTAKE_YEAR} (scholarships from Oct ${TARGET_INTAKE_YEAR - 1})`,
    regions: [
      "UK (LSE, UCL, Warwick, Bath)",
      "USA (CMU, Penn, NYU)",
      "Netherlands (Erasmus)",
      "Europe",
      "Singapore (NUS August, NTU July, JCU September)",
      "Canada (Toronto UX, Guelph, Waterloo; deadlines mid Jan - 1 Feb 2028)",
    ],
    pros: [
      "All current top-choice behavioural science courses start in September",
      "Chevening, Commonwealth and most university scholarships are built around this intake",
      "About 15 months after graduating for a gap-year job and a stronger SOP",
    ],
    cons: ["Later start: one more year before the degree", "Gap year needs a real plan or it weakens the story"],
  },
  {
    key: "feb",
    label: `February ${TARGET_INTAKE_YEAR}`,
    role: "backup",
    starts: `${TARGET_INTAKE_YEAR}-02`,
    applyWindow: `Jun - Nov ${TARGET_INTAKE_YEAR - 1}; many international deadlines fall Sep - Oct ${TARGET_INTAKE_YEAR - 1}`,
    regions: [
      "Australia (Semester 1, late Feb / early Mar)",
      "UK January-start MScs (mostly marketing, business analytics, psychology conversion)",
      "Netherlands February / Germany April summer-semester starts",
      "Singapore (JCU February trimester, SMU January)",
      "Canada: almost no relevant January-start master's",
    ],
    pros: ["Starts seven months earlier", "Shorter gap after graduation", "Same July-August 2027 test window still works"],
    cons: [
      "Few behavioural science MScs start in February; check each course offers a spring intake",
      "Chevening and Commonwealth fund autumn starts, so funding is mostly university-level",
      "SOP, references and test scores must be ready by August 2027",
    ],
  },
];
