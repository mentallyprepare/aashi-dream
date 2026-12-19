import { eq } from "drizzle-orm";
import { db } from "./client.js";
import { applications, universities } from "./schema.js";
import { nowIso } from "../lib/time.js";

// The seed gave every application the same made-up deadline. Replace it with the
// official date researched on each course page (checked 2026-12-19). These are
// projected one year forward from the published September 2027 dates, so treat
// them as expected until the 2028 pages go live. A date the user set is never touched.
const PLACEHOLDER_DEADLINE = "2028-01-15";
const SEEDED_NOTE = "Seeded from Anushka OS shortlist.";

const officialDeadlines: Record<string, { deadline: string | null; note: string }> = {
  "University of Pennsylvania": {
    deadline: "2027-12-01",
    note: "Expected deadline 1 Dec 2027 (from the MBDS Fall 2028 form record). Check the Penn MBDS page when the 2028 cycle opens.",
  },
  UCL: {
    deadline: "2028-03-22",
    note: "Expected close 22 Mar 2028 for applicants who need a visa (2027 entry: 19 Oct 2026 - 22 Mar 2027). Rolling review from November, and the 2027 course already showed as closed in December 2026, so apply in Oct-Nov 2027. Needs 1 reference; £90 fee; max two UCL courses per cycle.",
  },
  "London School of Economics": {
    deadline: null,
    note: "No fixed deadline: rolling admissions, closes when full. Apply soon after the portal opens (expected 7 Oct 2027). To be considered for LSE funding, submit everything by the funding deadline.",
  },
  "University of Amsterdam": {
    deadline: "2028-03-01",
    note: "Expected 1 Mar 2028: September applications run 1 Oct - 1 Mar via Studielink plus UvA SIS. English test certificate must also be in by 1 Mar.",
  },
  "University of Bath": {
    deadline: "2028-07-31",
    note: "Expected overseas deadline 31 Jul 2028 (2027 entry: 31 Jul 2027). Bath may close early if the course fills, so apply early, ideally before Feb 2028.",
  },
  "Erasmus University Rotterdam": {
    deadline: "2028-04-01",
    note: "Expected 1 Apr 2028 (from the Erasmus Studielink form record). Check the 2028 non-EEA date when the page updates.",
  },
};

for (const row of db.select().from(applications).all()) {
  if (row.deadline !== PLACEHOLDER_DEADLINE || row.submittedDate) continue;
  const university = db.select().from(universities).where(eq(universities.id, row.universityId)).get();
  const official = university ? officialDeadlines[university.name] : undefined;
  if (!official) continue;
  db.update(applications)
    .set({
      deadline: official.deadline,
      notes: row.notes === SEEDED_NOTE || !row.notes ? official.note : `${row.notes}\n${official.note}`,
      updatedAt: nowIso(),
    })
    .where(eq(applications.id, row.id))
    .run();
  console.log(`Set official deadline for ${university!.name}: ${official.deadline ?? "rolling"}`);
}
