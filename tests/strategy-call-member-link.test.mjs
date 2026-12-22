import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const nodeRequire = createRequire(import.meta.url);
const load = (rel) => {
  const source = readFileSync(new URL(`../src/${rel}.ts`, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, {
    exports, process, Buffer,
    require: (id) => (id.startsWith('@/') ? load(id.slice(2)) : id.startsWith('./') ? load(`${rel.replace(/[^/]+$/, '')}${id.slice(2)}`) : nodeRequire(id)),
  });
  return exports;
};
process.env.CRM_BOOKING_API_KEY = 'test-key';
const { memberToken, verifyMemberToken, missingQuestions, savedProfile, linkEmail, memberUrl } = load('lib/strategy-call/member-link');

const id = 'rx7ey8a56gea2edn10fc7137zn8mhczw';

test('a fresh link verifies and names its contact', () => {
  const t = memberToken(id);
  const r = verifyMemberToken(t);
  assert.equal(r.status, 'ok');
  assert.equal(r.contactId, id);
  assert.ok(Date.parse(r.expiresAt) - Date.now() > 71 * 3600e3);
  assert.match(memberUrl(id), /^https:\/\/hamiltonpinto\.com\/strategy-call\?m=/);
});

test('links expire after 72 hours by default', () => {
  const t = memberToken(id, Date.now() - 73 * 3600e3);
  assert.equal(verifyMemberToken(t).status, 'expired');
  assert.equal(verifyMemberToken(memberToken(id, Date.now() - 71 * 3600e3)).status, 'ok');
});

test('tampered, swapped or junk links are invalid, and never reported as expired', () => {
  const [cid, exp, sig] = memberToken(id).split('.');
  assert.equal(verifyMemberToken(`${'a'.repeat(32)}.${exp}.${sig}`).status, 'invalid', 'other contact');
  assert.equal(verifyMemberToken(`${cid}.${(parseInt(exp, 36) + 99999).toString(36)}.${sig}`).status, 'invalid', 'longer expiry');
  assert.equal(verifyMemberToken(`${cid}.1.${sig}`).status, 'invalid', 'expired-looking forgery');
  for (const junk of [undefined, '', 'abc', `${cid}.${exp}`, `${cid}.${exp}.${sig}.x`, 'x'.repeat(200)]) assert.equal(verifyMemberToken(junk).status, 'invalid');
});

test('another secret makes old links invalid', () => {
  const t = memberToken(id);
  process.env.STRATEGY_CALL_LINK_SECRET = 'rotated';
  assert.equal(verifyMemberToken(t).status, 'invalid');
  delete process.env.STRATEGY_CALL_LINK_SECRET;
  assert.equal(verifyMemberToken(t).status, 'ok');
});

test('only missing or outdated profile answers are asked again', () => {
  const full = { id, phone: '+19515550101', company: 'Acme', customFields: { sc_role: 'Owner or Founder', industry: 'Other', sc_team_size: '11 to 50', sc_focus: 'Sales Follow Up' } };
  assert.equal(JSON.stringify(missingQuestions(full)), JSON.stringify([]));
  assert.equal(JSON.stringify(missingQuestions({ ...full, phone: null, customFields: { ...full.customFields, sc_team_size: '1 to 10' } })), JSON.stringify(['hasTeam', 'phone']));
  const legacy = { id, company: '', customFields: { sc_role: 'Agency owner', sc_team_size: '2 to 9', sc_focus: 'Missed calls, booking and follow-up' } };
  assert.equal(JSON.stringify(missingQuestions(legacy)), JSON.stringify(['company', 'role', 'industry', 'teamSize', 'focus', 'hasTeam', 'phone']));
  assert.equal(savedProfile(legacy).role, '', 'old wording is not reused');
});

test('the link email carries no saved answers', () => {
  const m = linkEmail('Alex', 'https://hamiltonpinto.com/strategy-call?m=X');
  assert.equal(m.subject, 'Your Strategy Call link');
  assert.match(m.text, /3 days/);
  assert.match(m.html, /strategy-call\?m=X/);
});
