import { eq } from "drizzle-orm";
import { db } from "./client.js";
import { initDb } from "./init.js";
import { applications, lorContacts, profile, researchPapers, scholarships, tasks, universityShortlist } from "./schema.js";
import { nowIso, todayInIst } from "../lib/time.js";
import {
  CYCLE_START,
  INTAKE_OPTIONS,
  TARGET_CYCLE_LABEL,
  TARGET_INTAKE_LABEL,
  TARGET_INTAKE_YEAR,
  TEST_PLAN,
  shiftIntoTargetCycle,
} from "../lib/cycle.js";

// Runs last on startup: moves every seeded deadline onto the target intake. Safe to run repeatedly.
initDb();

const now = nowIso();
const today = todayInIst();
const prepYear = TARGET_INTAKE_YEAR - 1;

const profileRow = db.select().from(profile).where(eq(profile.id, 1)).get();
if (profileRow) {
  const research = (profileRow.research ?? {}) as Record<string, unknown>;
  const submission = String(research.target_submission ?? "");
  db.update(profile)
    .set({
      research: {
        ...research,
        target_intake: TARGET_INTAKE_LABEL,
        backup_intake: INTAKE_OPTIONS.find((option) => option.role === "backup")?.label ?? null,
        intake_options: INTAKE_OPTIONS,
        application_cycle: TARGET_CYCLE_LABEL,
        applications_open: CYCLE_START.slice(0, 7),
        target_submission: submission && submission >= today.slice(0, 7) ? submission : `${prepYear}-03`,
      },
      experienceTags: Array.from(
        new Set([
          ...(profileRow.experienceTags ?? []).filter((tag) => !/^Target intake /.test(tag)),
          `Target intake ${TARGET_INTAKE_LABEL}`,
        ]),
      ),
      updatedAt: now,
    })
    .where(eq(profile.id, 1))
    .run();
}

// Awards whose deadline falls more than a year before the intake starts.
const earlyScholarshipDeadlines: Record<string, string> = {
  "Fulbright Foreign Student Program": `${prepYear}-07-15`,
};

for (const row of db.select().from(scholarships).all()) {
  const deadline = earlyScholarshipDeadlines[row.name] ?? shiftIntoTargetCycle(row.deadline);
  if (deadline !== row.deadline) {
    db.update(scholarships).set({ deadline, updatedAt: now }).where(eq(scholarships.id, row.id)).run();
  }
}

for (const row of db.select().from(applications).all()) {
  const deadline = shiftIntoTargetCycle(row.deadline);
  if (deadline !== row.deadline && !row.submittedDate) {
    db.update(applications).set({ deadline, updatedAt: now }).where(eq(applications.id, row.id)).run();
  }
}

for (const row of db.select().from(universityShortlist).all()) {
  const deadline = shiftIntoTargetCycle(row.deadline);
  if (deadline !== row.deadline) {
    db.update(universityShortlist).set({ deadline, updatedAt: now }).where(eq(universityShortlist.id, row.id)).run();
  }
}

for (const row of db.select().from(researchPapers).all()) {
  const finished = ["published", "accepted"].includes(String(row.status));
  if (!finished && row.submissionDate && row.submissionDate < today) {
    db.update(researchPapers).set({ submissionDate: `${prepYear}-03-31`, updatedAt: now }).where(eq(researchPapers.id, row.id)).run();
  }
}

// Ask referees before graduating while they still see you every week; letters are written Sep-Oct.
const lorDeadlines: Record<string, string> = {
  "Research Supervisor": `${prepYear}-04-30`,
  "Internship Mentor": `${prepYear}-05-15`,
};
for (const row of db.select().from(lorContacts).all()) {
  const target = lorDeadlines[row.name];
  if (target && row.status === "not_requested" && row.deadline !== target) {
    db.update(lorContacts).set({ deadline: target, updatedAt: now }).where(eq(lorContacts.id, row.id)).run();
  }
}

const taskDueDates: Record<string, string> = {
  "Finish research paper submission package": `${prepYear}-03-31`,
  "Convert UX Researcher internship into a case study": `${prepYear}-02-28`,
  "Create professor CRM shortlist for UCL, LSE, Bath, Erasmus": `${prepYear}-04-15`,
  "Build Master's in Behavioural Science comparison table": `${prepYear}-06-15`,
};

const cycleTasks = [
  {
    title: `Lock a ${prepYear}-${String(TARGET_INTAKE_YEAR).slice(2)} gap-year role in UX research or behavioural science`,
    category: "portfolio",
    priority: "p1",
    dueDate: `${prepYear}-04-30`,
    notes:
      `You graduate in mid-${prepYear} and start in ${TARGET_INTAKE_LABEL}, so there are about 15 months in between. A paid UX research, behavioural insights or research-assistant role is the biggest profile upgrade: real work evidence for the SOP, a professional referee, and hours towards Chevening's work-experience rule.`,
  },
  {
    title: "Ask referees to commit before graduation",
    category: "network",
    priority: "p1",
    dueDate: `${prepYear}-04-30`,
    notes:
      "Ask the research supervisor and one more academic in person before leaving Christ University. Share the CV and story bank now so letters can be written in September-October.",
  },
  {
    title: "Collect final transcript and degree certificate",
    category: "applications",
    priority: "p2",
    dueDate: `${prepYear}-08-15`,
    notes: "Every application in the cycle asks for the final transcript. Get sealed and digital copies, plus certified translations if a portal asks.",
  },
  {
    title: `Check Chevening work-experience hours for ${TARGET_CYCLE_LABEL}`,
    category: "applications",
    priority: "p1",
    dueDate: `${prepYear}-06-30`,
    notes:
      "Chevening asks for at least two years (2,800 hours) of work experience. Paid, part-time, voluntary and internship work can count. Add up your hours from Mentally Prepare, internships and the gap-year role; if you fall short, focus on Commonwealth, GREAT and university scholarships.",
  },
  {
    title: `Draft SOP and scholarship essays before ${TARGET_CYCLE_LABEL} forms open`,
    category: "applications",
    priority: "p1",
    dueDate: `${prepYear}-07-31`,
    notes: "Chevening and Commonwealth forms open around August-September and close in October. Arrive with essays at final-draft stage.",
  },
  {
    title: `Shortlist February ${TARGET_INTAKE_YEAR} start programmes`,
    category: "universities",
    priority: "p2",
    dueDate: `${prepYear}-05-31`,
    notes:
      "Backup route. Find 4-6 behavioural science, consumer psychology, UX or business analytics masters with a February/January start (Australia Semester 1, UK January starts, Netherlands February, Singapore/Canada January). Confirm each course page lists a spring intake and note its international deadline.",
  },
  {
    title: `Decide September vs February ${TARGET_INTAKE_YEAR} intake`,
    category: "applications",
    priority: "p1",
    dueDate: `${prepYear}-06-30`,
    notes:
      "Compare course fit, scholarship access (Chevening/Commonwealth only fit September) and gap-year plans. February deadlines start around September, so SOP, references and test scores must be final by August if you go for February.",
  },
];

for (const task of cycleTasks) {
  const existing = db.select().from(tasks).where(eq(tasks.title, task.title)).get();
  if (existing) {
    db.update(tasks).set({ ...task, status: existing.status, updatedAt: now }).where(eq(tasks.id, existing.id)).run();
  } else {
    db.insert(tasks).values({ ...task, status: "todo", source: "manual", createdAt: now, updatedAt: now }).run();
  }
}

for (const row of db.select().from(tasks).all()) {
  if (row.status === "done" || !row.dueDate) continue;
  const planned = taskDueDates[row.title];
  if (planned) {
    if (row.dueDate !== planned && row.dueDate < today) {
      db.update(tasks).set({ dueDate: planned, updatedAt: now }).where(eq(tasks.id, row.id)).run();
    }
  } else if (row.dueDate < today && row.dueDate < `${prepYear}-01-01`) {
    // Prep task left over from the old cycle: give it the same slot one year later.
    const dueDate = `${Number(row.dueDate.slice(0, 4)) + 1}${row.dueDate.slice(4)}`;
    db.update(tasks).set({ dueDate, updatedAt: now }).where(eq(tasks.id, row.id)).run();
  }
}

console.log(`Moved Anushka OS to the ${TARGET_INTAKE_LABEL} intake (${TARGET_CYCLE_LABEL} cycle).`);
