import { eq } from "drizzle-orm";
import { db } from "./client.js";
import { initDb } from "./init.js";
import { profile, tasks } from "./schema.js";
import { nowIso } from "../lib/time.js";
import { TEST_PLAN } from "../lib/cycle.js";

initDb();

const now = nowIso();
const profileRow = db.select().from(profile).where(eq(profile.id, 1)).get();

if (profileRow) {
  db.update(profile)
    .set({
      ielts: {
        ...profileRow.ielts,
        planned_date: TEST_PLAN.ieltsMonth,
        target: profileRow.ielts?.target ?? 7.5,
        gre: {
          planned_date: TEST_PLAN.greMonth,
          window_label: TEST_PLAN.windowLabel,
          target_total: 320,
          quant_target: 160,
          verbal_target: 160,
          awa_target: 4,
          current_total: null,
          status: `planning_for_${TEST_PLAN.windowLabel.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
          strategy:
            "Use GRE for USA routes such as Penn MBDS or other programmes that require it. Keep UK and Europe decisions IELTS/programme-led unless a course explicitly asks for GRE.",
        },
      },
      experienceTags: Array.from(new Set([...(profileRow.experienceTags ?? []).filter((tag) => !/^GRE .* plan$/.test(tag)), `GRE ${TEST_PLAN.windowLabel} plan`, "USA test strategy"])),
      updatedAt: now,
    })
    .where(eq(profile.id, 1))
    .run();
}

const taskSeeds = [
  {
    title: `Book GRE and IELTS for ${TEST_PLAN.windowLabel}`,
    legacyTitles: ["Book GRE and IELTS for first week of November 2026"],
    category: "tests",
    priority: "p1",
    status: "todo",
    dueDate: TEST_PLAN.bookBy,
    source: "manual",
    notes: "Choose test dates at least three days apart, confirm passport-name match, request dyslexia accommodations early, and add Penn MBDS score-code planning.",
  },
  {
    title: "Start 8-week dyslexia-friendly GRE and IELTS sprint",
    legacyTitles: [],
    category: "tests",
    priority: "p1",
    status: "todo",
    dueDate: `${TEST_PLAN.greMonth.slice(0, 4)}-05-15`,
    source: "manual",
    notes: "Use 25-minute blocks, official ETS/Cambridge material, one error notebook, weekly review and gradual timed practice.",
  },
  {
    title: "Decide USA GRE-required shortlist",
    legacyTitles: [],
    category: "applications",
    priority: "p1",
    status: "todo",
    dueDate: `${TEST_PLAN.greMonth.slice(0, 4)}-04-30`,
    source: "manual",
    notes: "Mark Penn MBDS as GRE-required unless waiver applies. Verify CMU MHCI, NYU MA Psychology, Berkeley MIMS and other USA routes one by one.",
  },
];

for (const { legacyTitles, ...task } of taskSeeds) {
  const existing =
    db.select().from(tasks).where(eq(tasks.title, task.title)).get() ??
    legacyTitles.map((title) => db.select().from(tasks).where(eq(tasks.title, title)).get()).find(Boolean);
  const values = {
    ...task,
    status: existing?.status ?? task.status,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  if (existing) {
    db.update(tasks).set(values).where(eq(tasks.id, existing.id)).run();
  } else {
    db.insert(tasks).values(values).run();
  }
}

console.log(`Repaired GRE and IELTS ${TEST_PLAN.windowLabel} planning profile and tasks.`);
