import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COHORT, nextMail, onePerPerson, planFor, tagsFor } from "../src/lib/strategy/plan.ts";
import { render } from "../src/lib/strategy/emails.ts";

const jan4 = {
  slug: "2027-01-04", status: "upcoming", dateLabel: "Monday, Jan 4", longDate: "Monday, January 4, 2027", shortDate: "Jan 4",
  timeLabel: "3:00 to 5:00 PM PT", etLabel: "6:00 to 8:00 PM ET", startUtc: "2027-01-04T23:00:00Z", endUtc: "2027-01-05T01:00:00Z",
  inviteAt: "2026-12-29T10:00:00-08:00", meetUrl: "https://meet.google.com/pnf-bhve-vek", ticketNote: "Study session, then open Q&A",
  hourOne: { title: "One", body: "A" }, hourTwo: { title: "Two", body: "B" },
};
const plan = planFor(jan4);
const at = (iso) => Date.parse(iso);
const quiet = at("2026-12-24T12:00:00-08:00");

test("reminders follow Hamilton's schedule: Friday 6 PM, 24 hours, 8 AM and 15 minutes before", () => {
  assert.deepEqual(plan.reminders.map((r) => [r.id, r.at]), [
    ["invite", at("2026-12-29T10:00:00-08:00")],
    ["fri", at("2027-01-01T18:00:00-08:00")],
    ["24h", at("2027-01-03T15:00:00-08:00")],
    ["8am", at("2027-01-04T08:00:00-08:00")],
    ["15m", at("2027-01-04T14:45:00-08:00")],
  ]);
});

test("a new registrant gets one confirmation, then nothing until a reminder is due", () => {
  const tags = [plan.registered, COHORT];
  assert.equal(nextMail(tags, plan, quiet), "confirm");
  const after = [...tags, ...tagsFor("confirm", plan, quiet)];
  assert.equal(nextMail(after, plan, quiet), null);
  assert.equal(nextMail(after, plan, at("2026-12-29T10:05:00-08:00")), null); // no "seat saved" email on top
  assert.equal(nextMail(after, plan, at("2027-01-01T18:05:00-08:00")), "fri");
});

test("past registrants keep their seat: reminders, but no confirmation", () => {
  const old = [COHORT, "strategy-dec21-registered", "strategy-dec21-sent-confirm"];
  assert.equal(nextMail(old, plan, quiet), null);
  for (const r of plan.reminders) {
    assert.equal(nextMail(old, plan, r.at), r.id);
    assert.equal(nextMail([...old, ...tagsFor(r.id, plan, r.at)], plan, r.at), null);
    assert.equal(nextMail(old, plan, r.at - 1), null);
  }
});

test("registering just before a reminder gives one email, not two", () => {
  const now = at("2027-01-04T14:30:00-08:00");
  const tags = [plan.registered, ...tagsFor("confirm", plan, now)];
  assert.equal(nextMail(tags, plan, at("2027-01-04T14:46:00-08:00")), null);
});

test("strangers, stopped addresses and finished sessions get nothing", () => {
  const due = plan.reminders[1].at;
  assert.equal(nextMail(["profile-complete"], plan, due), null);
  assert.equal(nextMail([COHORT, plan.failed], plan, due), null);
  assert.equal(nextMail([plan.registered], plan, plan.end), null);
});

test("someone who registers with a second email address isn't emailed at both", () => {
  const a = { firstName: "Ana", lastName: "Lee", tags: [COHORT] };
  const b = { firstName: "ana", lastName: "Lee ", tags: [plan.registered] };
  assert.deepEqual(onePerPerson([a, b], plan), [b]);
  assert.deepEqual(onePerPerson([a], plan), [a]);
});

test("every email has its subject, the Meet link and no leftover Dec 21 text; names can't inject anything", () => {
  const subjects = ["confirm", ...plan.reminders.map((r) => r.id)].map((id) => {
    const m = render(id, jan4, "<b>evil.com</b>", true);
    assert.ok(m.html.includes(jan4.meetUrl) && m.text.includes(jan4.meetUrl), id);
    assert.ok(!/evil|undefined|Dec(ember)? 21/.test(m.html + m.text + m.subject), id);
    return m.subject;
  });
  assert.deepEqual(subjects, [
    "You're in | Strategy Session, Monday, January 4, 3 PM PT",
    "Your seat is saved | Strategy Session, Monday, January 4, 3 PM PT",
    "Monday, 3 PM PT | Strategy Session, January 4",
    "Tomorrow, 3 PM PT | Strategy Session, Monday, January 4",
    "Today, 3 PM PT | Strategy Session, Monday, January 4",
    "Starting in 15 minutes | Strategy Session, Monday, January 4",
  ]);
});

test("the published page matches sessions.json and archives keep their old look", () => {
  const { sessions } = JSON.parse(readFileSync("scripts/strategy/sessions.json", "utf8"));
  const next = sessions.filter((s) => s.status === "upcoming");
  assert.equal(next.length, 1);
  const page = readFileSync("public/strategy/index.html", "utf8");
  assert.ok(page.includes(next[0].dateLabel) && page.includes('action="/api/strategy/register"'));
  for (const s of sessions.filter((x) => x.status === "completed")) {
    assert.ok(!readFileSync(`public/strategy/archive/${s.slug}/index.html`, "utf8").includes("reg-form"), s.slug);
  }
});
