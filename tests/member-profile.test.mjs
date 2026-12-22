import test from "node:test";
import assert from "node:assert/strict";
import { isSprintProspect, parseProfile } from "../src/lib/member-profile/questions.ts";

const good = {
  firstName: " Ana ", lastName: "Lee", email: "Ana@Example.com", company: "Acme",
  role: "VP or Director", industry: "Other", companySize: "11 to 50", focus: "Sales Follow Up",
};

test("accepts a full profile and cleans it", () => {
  const r = parseProfile(good);
  assert.equal(r.ok, true);
  assert.equal(r.profile.firstName, "Ana");
  assert.equal(r.profile.email, "ana@example.com");
});

test("every field is required and dropdowns only take listed options", () => {
  for (const k of Object.keys(good)) assert.equal(parseProfile({ ...good, [k]: "" }).ok, false, k);
  for (const k of ["role", "industry", "companySize", "focus"]) assert.equal(parseProfile({ ...good, [k]: "Nope" }).ok, false, k);
});

test("sprint prospect needs a senior role and 11 to 200 people", () => {
  assert.equal(isSprintProspect({ role: "VP or Director", companySize: "11 to 50" }), true);
  assert.equal(isSprintProspect({ role: "Owner or Founder", companySize: "51 to 200" }), true);
  assert.equal(isSprintProspect({ role: "Manager", companySize: "11 to 50" }), false);
  assert.equal(isSprintProspect({ role: "VP or Director", companySize: "201 to 1,000" }), false);
  assert.equal(isSprintProspect({ role: "Owner or Founder", companySize: "1 to 10" }), false);
});

const { COMPLETE_TAG, THANKS_APPROVED, WAVES, dueWave, needsWave, peopleToAsk } = await import("../src/lib/member-profile/schedule.ts");
const { render, requests, thanks } = await import("../src/lib/member-profile/emails.ts");
const START = "2027-01-05T10:00:00-08:00";
const at = (hours) => Date.parse(START) + hours * 3600_000;

test("requests go out only on the dates Hamilton approved: Dec 29, 30 and 31 at 10 AM Pacific", () => {
  assert.equal(THANKS_APPROVED, true);
  assert.equal(dueWave(Date.parse("2026-12-28T10:30:00-08:00")), null);
  assert.equal(dueWave(Date.parse("2026-12-29T09:59:00-08:00")), null);
  assert.equal(dueWave(Date.parse("2026-12-29T10:00:00-08:00")).id, "request");
  assert.equal(dueWave(Date.parse("2026-12-30T10:00:00-08:00")).id, "reminder1");
  assert.equal(dueWave(Date.parse("2026-12-31T10:00:00-08:00")).id, "reminder2");
  assert.equal(dueWave(Date.parse("2027-01-01T10:00:00-08:00")), null);
  assert.equal(dueWave(Date.now(), null), null);
});

test("each request email has its own two-hour window, a day apart", () => {
  assert.deepEqual([-1, 0, 1.9, 2, 24, 48, 50, 72].map((h) => dueWave(at(h), START)?.id ?? null), [
    null, "request", "request", null, "reminder1", "reminder2", null, null,
  ]);
});

test("finishing the form stops every later email, and reminders need the email before them", () => {
  const [w0, w1, w2] = WAVES;
  assert.equal(needsWave([], w0), true);
  assert.equal(needsWave([w0.tag], w0), false);
  assert.equal(needsWave([], w1), false);
  assert.equal(needsWave([w0.tag], w1), true);
  assert.equal(needsWave([w0.tag, w1.tag], w2), true);
  for (const w of WAVES) assert.equal(needsWave([w0.tag, w1.tag, COMPLETE_TAG].filter((t) => t !== w.tag), w), false);
});

test("a person with two records gets one email, and none if either record is complete", () => {
  const a = { id: "1", firstName: "Ana", lastName: "Lee", email: "a@x.com", tags: ["one"] };
  const b = { id: "2", firstName: "ana", lastName: "Lee ", email: "b@x.com", tags: ["one", "two"] };
  assert.deepEqual(peopleToAsk([a, b], []).map((c) => c.id), ["2"]);
  assert.deepEqual(peopleToAsk([a], [b]), []);
});

test("emails escape the name; requests carry the link and unsubscribe line", () => {
  for (const mail of Object.values(requests)) {
    const out = render(mail, "<b>Eve</b>", "https://hamiltonpinto.com/member-profile");
    assert.ok(!out.html.includes("<b>Eve</b>"));
    assert.ok(out.html.includes('href="https://hamiltonpinto.com/member-profile"'));
    assert.match(out.text, /unsubscribe/);
    assert.match(out.text, /Riverside, CA 92508/);
  }
  assert.ok(!render(thanks, "Eve", "").html.includes("Eve"));
});

const { profileSource } = await import("../src/lib/member-profile/source.ts");

test("a profile from the QR code is labeled and tagged; unknown links are not", () => {
  assert.deepEqual(profileSource({ medium: "qr", campaign: "lab_2027_01_04" }), {
    source: "hamiltonpinto.com/member-profile (qr lab_2027_01_04)", tags: ["profile-via-qr"],
  });
  const plain = { source: "hamiltonpinto.com/member-profile", tags: [] };
  for (const u of [undefined, null, "qr", {}, { medium: "sprint-prospect" }, { medium: ["qr"] }]) assert.deepEqual(profileSource(u), plain);
  assert.equal(profileSource({ medium: "qr", campaign: "<b>x</b>" }).source, "hamiltonpinto.com/member-profile (qr)");
});

const { asciiHtml } = await import("../src/lib/email-html.ts");

test("emails carry the signature logo and reach Gmail as plain ASCII", () => {
  for (const mail of [...Object.values(requests), thanks]) {
    const html = asciiHtml(render(mail, "José 🎉", "https://hamiltonpinto.com/member-profile").html);
    assert.match(html, /hamilton-signature-white\.png" alt="Hamilton Pinto Jr\."/);
    assert.match(html, /&#183;/);
    assert.doesNotMatch(html, /[^\x00-\x7F]/);
  }
  assert.equal(asciiHtml("José 🎉 · <b>"), "Jos&#233; &#127881; &#183; <b>");
});
