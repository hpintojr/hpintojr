import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const load = (path, base = import.meta.url) => {
  const url = new URL(path, base);
  const source = readFileSync(url, 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, { exports, require: (id) => load(id, url) });
  return exports;
};
const { parseFeedback, mayPublish, DID_NOT_ATTEND } = load('../src/lib/feedback/questions.ts');
const { render, groupInvite, oneOnOneInvite, reminder } = load('../src/lib/feedback/emails.ts');

const base = {
  workedWith: 'Monday group Strategy Sessions',
  rating: 4,
  takeaway: 'Skills over prompts.',
  changed: 'I built two skills and save 5 hours a week.',
  review: 'Practical and generous.',
  permission: 'Yes, first name only',
  interview: 'Yes',
};

test('accepts a complete answer', () => {
  const p = parseFeedback(base);
  assert.equal(p.ok, true);
  assert.equal(p.answers.rating, 4);
  assert.equal(mayPublish(p.answers), true);
});

test('rejects bad ratings, made-up options and empty written answers', () => {
  assert.equal(parseFeedback({ ...base, rating: 6 }).ok, false);
  assert.equal(parseFeedback({ ...base, rating: 2.5 }).ok, false);
  assert.equal(parseFeedback({ ...base, workedWith: 'Paid bootcamp' }).ok, false);
  assert.equal(parseFeedback({ ...base, permission: 'Sure' }).ok, false);
  assert.equal(parseFeedback({ ...base, takeaway: ' ', changed: '', review: '' }).ok, false);
});

test('people who did not attend skip rating and review', () => {
  const p = parseFeedback({ workedWith: DID_NOT_ATTEND, rating: 1, review: 'x' });
  assert.equal(p.ok, true);
  assert.equal(p.answers.rating, undefined);
  assert.equal(p.answers.review, '');
});

test('"No" permission is never publishable, and text is capped', () => {
  const p = parseFeedback({ ...base, permission: 'No, this is just for Hamilton', review: 'a'.repeat(5000) });
  assert.equal(mayPublish(p.answers), false);
  assert.equal(p.answers.review.length, 600);
});

test('emails escape the name, carry the link, unsubscribe and address', () => {
  for (const mail of [groupInvite, oneOnOneInvite, reminder]) {
    const out = render(mail, '<b>Eve</b>', 'https://hamiltonpinto.com/feedback?t=abc.def');
    assert.ok(!out.html.includes('<b>Eve</b>'));
    assert.ok(out.html.includes('&lt;b&gt;Eve'));
    assert.ok(out.html.includes('feedback?t=abc.def'));
    assert.match(out.html, /unsubscribe/i);
    assert.match(out.text, /Riverside, CA 92508/);
    assert.ok(out.text.includes('https://hamiltonpinto.com/feedback?t=abc.def'));
  }
});
