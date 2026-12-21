import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

// Transpile a src/lib file and run it, resolving the "@/lib/..." imports it uses
const load = (rel) => {
  const source = readFileSync(new URL(`../src/${rel}.ts`, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, { exports, require: (id) => load(id.replace(/^@\//, '')) });
  return exports;
};
const { parseAnswers, assess } = load('lib/strategy-call/questions');

const base = {
  company: 'Acme Plumbing',
  role: 'Owner or Founder',
  industry: 'Real Estate and Construction',
  teamSize: '11 to 50',
  focus: 'Operations and Workflows',
  bottleneck: 'Every Monday someone spends half a day building the job report by hand.',
  hoursLost: '10 to 20',
  timeline: 'Within 30 days',
  budget: '$5,000 to $10,000',
  decisionMaker: 'I decide',
};
const run = (over = {}) => {
  const p = parseAnswers({ ...base, ...over });
  assert.equal(p.ok, true, p.error);
  return assess(p.answers);
};

test('rejects missing, made-up or junk answers', () => {
  assert.equal(parseAnswers({ ...base, role: 'CEO of Earth' }).ok, false);
  assert.equal(parseAnswers({ ...base, company: '' }).ok, false);
  assert.equal(parseAnswers({ ...base, industry: undefined }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'help us please' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'asdfghjkl qwrtzxcvbnm sdfghjklqwe' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'asdf asdf asdf asdf asdf' }).ok, false);
  assert.equal(parseAnswers({ ...base, bottleneck: 'test test test test test' }).ok, false);
  assert.equal(parseAnswers({ ...base, budget: '$5K to $10K' }).ok, false, 'old wording is refused');
});

test('follow-up questions are required only when they are shown', () => {
  assert.equal(parseAnswers({ ...base, teamSize: '1 to 10' }).ok, false);
  assert.equal(parseAnswers({ ...base, teamSize: '1 to 10', hasTeam: 'Yes, I have a team' }).ok, true);
  assert.equal(parseAnswers({ ...base, decisionMaker: 'I decide with a partner' }).ok, false);
  const p = parseAnswers({ ...base, hasTeam: 'Just me', signerJoins: 'Not this time' });
  assert.equal(p.ok, true);
  assert.equal(p.answers.hasTeam, '', 'ignored above 1 to 10');
  assert.equal(p.answers.signerJoins, '', 'ignored when they decide alone');
});

test('a team of 2+, a sprint budget, the signer and a start date qualifies', () => {
  const r = run();
  assert.equal(r.result, 'qualified');
  assert.ok(r.score >= 60 && r.score <= 100, String(r.score));
  assert.equal(run({ teamSize: '1 to 10', hasTeam: 'Yes, I have a team', budget: '$2,500 to $5,000' }).result, 'qualified');
  assert.equal(run({ teamSize: '1,000+', timeline: '1 to 3 months' }).result, 'qualified');
  assert.equal(run({ role: 'Manager', decisionMaker: 'Committee or procurement', signerJoins: "Yes, they'll join" }).result, 'qualified');
});

test('solo owners and absent signers do not see the calendar', () => {
  assert.equal(run({ teamSize: '1 to 10', hasTeam: 'Just me', budget: '$10,000+' }).result, 'nurture');
  assert.equal(run({ decisionMaker: 'Someone else decides', signerJoins: 'Not this time' }).result, 'nurture');
  assert.equal(run({ decisionMaker: 'I decide with a partner', signerJoins: 'Not this time' }).result, 'nurture');
});

test('later starts, unset or small budgets and small tasks are nurtured, never "not a fit"', () => {
  for (const over of [
    { timeline: 'Just exploring' }, { timeline: '3+ months' }, { budget: 'Not sure yet' },
    { budget: 'Under $2,500' }, { hoursLost: 'Under 5' }, { role: 'Individual Contributor', timeline: 'Just exploring', budget: 'Not sure yet' },
  ]) assert.equal(run(over).result, 'nurture', JSON.stringify(over));
});

test('sales follow-up for solo owners or small budgets goes to Mercury CRM', () => {
  assert.equal(run({ focus: 'Sales Follow Up', teamSize: '1 to 10', hasTeam: 'Just me' }).result, 'mercury');
  assert.equal(run({ focus: 'Sales Follow Up', budget: 'Under $2,500' }).result, 'mercury');
  assert.equal(run({ focus: 'Sales Follow Up' }).result, 'qualified');
  assert.equal(run({ focus: 'Sales Follow Up', budget: 'Under $2,500', timeline: 'Just exploring' }).result, 'nurture');
});
