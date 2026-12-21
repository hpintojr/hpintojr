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
