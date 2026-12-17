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
