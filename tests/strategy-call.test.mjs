import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/lib/strategy-call/questions.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const exports = {};
vm.runInNewContext(compiled, { exports });
const { parseAnswers, assess } = exports;

const base = {
  role: 'Founder, CEO or owner',
  teamSize: '10 to 49',
  focus: ['Missed calls, booking and follow-up'],
  bottleneck: 'We miss calls after 5 PM and leads go cold.',
  hoursLost: '10 to 20',
  timeline: 'Within 30 days',
  budget: '$5K to $10K',
  decisionMaker: 'I make the decision',
};
const run = (over = {}) => {
  const p = parseAnswers({ ...base, ...over });
  assert.equal(p.ok, true, p.error);
  return assess(p.answers);
};

test('rejects missing, made-up or junk answers', () => {
  assert.equal(parseAnswers({ ...base, role: 'CEO of Earth' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'help us please' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'asdfghjkl qwrtzxcvbnm sdfghjklqwe' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'asdf asdf asdf asdf asdf' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'test test test test test' }).ok, false);
  assert.equal(parseAnswers({ ...base, focus: [] }).ok, false);
  assert.equal(parseAnswers({ ...base, budget: '$25K or more' }).ok, false);
});

test('founder with a small team, a sprint budget and a start date qualifies', () => {
  const r = run();
  assert.equal(r.result, 'qualified');
  assert.ok(r.score >= 60 && r.score <= 100, String(r.score));
  assert.equal(run({ teamSize: '2 to 9', budget: '$2,500 to $5K' }).result, 'qualified');
});

test("Hamilton's test case (just me, big budget, someone else decides) does not see the calendar", () => {
  assert.equal(run({ teamSize: 'Just me', budget: '$10K or more', decisionMaker: "No, I'd bring it to someone else" }).result, 'nurture');
});

test('an employee who brings the decision makers qualifies; one who does not is nurtured', () => {
  assert.equal(run({ role: 'Employee exploring AI for my company', decisionMaker: 'Yes, the decision makers will join' }).result, 'qualified');
  assert.equal(run({ role: 'Employee exploring AI for my company', decisionMaker: "No, I'd bring it to someone else" }).result, 'nurture');
});

test('students, free-only and just-researching never see the calendar', () => {
  assert.equal(run({ role: 'Student, job seeker or just learning', budget: '$10K or more' }).result, 'not_fit');
  assert.equal(run({ budget: 'Looking for free resources for now' }).result, 'not_fit');
  assert.equal(run({ timeline: 'Just researching for now' }).result, 'nurture');
  assert.equal(run({ budget: 'Under $2,500', focus: ['Reporting, P&L or dashboards'] }).result, 'nurture');
  assert.equal(run({ hoursLost: 'Under 5', focus: ['Reporting, P&L or dashboards'] }).result, 'nurture');
});

test('agency owners under $5K and solo front-desk owners go to Mercury CRM', () => {
  assert.equal(run({ role: 'Agency owner', budget: '$2,500 to $5K' }).result, 'mercury');
  assert.equal(run({ role: 'Agency owner', budget: '$10K or more' }).result, 'qualified');
  assert.equal(run({ teamSize: 'Just me' }).result, 'mercury');
  assert.equal(run({ budget: 'Under $2,500' }).result, 'mercury');
  assert.equal(run({ teamSize: 'Just me', focus: ['Training my team to use AI'] }).result, 'nurture');
});
