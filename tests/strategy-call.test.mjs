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
  revenue: '$1M to $5M',
  focus: ['Missed calls, booking and follow-up'],
  bottleneck: 'We miss calls after 5 PM and leads go cold.',
  hoursLost: '10 to 20',
  aiStage: 'Using tools, no real system',
  timeline: 'Within 30 days',
  budget: '$10K to $25K',
  decisionMaker: 'I make the decision',
};
const run = (over = {}) => {
  const p = parseAnswers({ ...base, ...over });
  assert.equal(p.ok, true, p.error);
  return assess(p.answers);
};

test('rejects missing or made-up answers', () => {
  assert.equal(parseAnswers({ ...base, role: 'CEO of Earth' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'help' }).ok, false);
  assert.equal(parseAnswers({ ...base, focus: [] }).ok, false);
});

test('founder with a team, budget and a start date qualifies', () => {
  const r = run();
  assert.equal(r.result, 'qualified');
  assert.ok(r.score >= 60 && r.score <= 100, String(r.score));
});

test('an employee who brings the decision makers qualifies; one who does not is nurtured', () => {
  assert.equal(run({ role: 'Employee exploring AI for my company', decisionMaker: 'Yes, the decision makers will join' }).result, 'qualified');
  assert.equal(run({ role: 'Employee exploring AI for my company', decisionMaker: "No, I'd bring it to someone else" }).result, 'nurture');
});

test('hard disqualifiers never see the calendar', () => {
  assert.equal(run({ role: 'Student, job seeker or just learning' }).result, 'not_fit');
  assert.equal(run({ budget: 'Looking for free resources for now' }).result, 'not_fit');
});

test('wrong moment goes to nurture', () => {
  assert.equal(run({ timeline: 'Just researching for now' }).result, 'nurture');
  assert.equal(run({ revenue: 'Pre-revenue' }).result, 'nurture');
  assert.equal(run({ budget: 'Under $5K', focus: ['Reporting, P&L or dashboards'] }).result, 'nurture');
});

test('agency owners and small front-desk teams go to Mercury CRM unless they bring a consulting budget', () => {
  assert.equal(run({ role: 'Agency owner', budget: '$5K to $10K' }).result, 'mercury');
  assert.equal(run({ role: 'Agency owner', budget: '$25K or more' }).result, 'qualified');
  assert.equal(run({ teamSize: '2 to 9', budget: 'Under $5K' }).result, 'mercury');
  assert.equal(run({ teamSize: '2 to 9', focus: ['Training my team to use AI'] }).result, 'nurture');
});
