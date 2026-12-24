import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const load = (path, stubs = {}, env = {}) => {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  const real = createRequire(import.meta.url);
  vm.runInNewContext(compiled, { exports, require: (id) => stubs[id] ?? real(id), process: { env }, console: { log() {}, warn() {}, error() {} }, Intl, Date, fetch: async () => ({ ok: stubs.webhookOk !== false, status: 500 }), AbortSignal });
  return exports;
};
const stages = load('../src/lib/pipeline/stages.ts');
const { plan, STAGE, PIPELINE_ID, outcomeDue, outcomeMarker } = stages;
const { parseCardLead } = load('../src/lib/pipeline/card.ts');
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));

test('a lead gets one deal and never a second', () => {
  same(plan('lead', []), { create: STAGE.newLead });
  same(plan('lead', [{ id: 'd', stageId: STAGE.completed }]), {});
});
test('a booking moves early deals forward and never moves a deal back', () => {
  same(plan('booked', []), { create: STAGE.booked });
  same(plan('booked', [{ id: 'd', stageId: STAGE.newLead }]), { move: { id: 'd', stageId: STAGE.booked } });
  same(plan('booked', [{ id: 'a', stageId: STAGE.newLead }, { id: 'b', stageId: STAGE.qualified }]), { move: { id: 'b', stageId: STAGE.booked } });
  for (const stageId of [STAGE.booked, STAGE.completed, 'proposal']) same(plan('booked', [{ id: 'd', stageId }]), {});
});
test('completed only moves a deal that is waiting in Discovery Call Booked', () => {
  same(plan('completed', []), {});
  same(plan('completed', [{ id: 'd', stageId: STAGE.newLead }]), {});
  same(plan('completed', [{ id: 'd', stageId: STAGE.booked }]), { move: { id: 'd', stageId: STAGE.completed } });
});
test('outcomes: once per status, never before the cutoff, never for future or open sessions', () => {
  const now = Date.parse('2027-01-10T00:00:00Z');
  const a = { id: 'x', status: 'no_show', startTime: '2027-01-08T20:00:00Z' };
  assert.equal(outcomeDue(a, '', now), true);
  assert.equal(outcomeDue(a, `old ${outcomeMarker('x', 'no_show')}`, now), false);
  assert.equal(outcomeDue({ ...a, status: 'completed' }, outcomeMarker('x', 'no_show'), now), true);
  assert.equal(outcomeDue({ ...a, startTime: '2026-12-22T20:00:00Z' }, '', now), false);
  assert.equal(outcomeDue({ ...a, startTime: '2027-01-11T20:00:00Z' }, '', now), false);
  assert.equal(outcomeDue({ ...a, status: 'scheduled' }, '', now), false);
});
test('card form: name, email and phone are required, address is optional', () => {
  const ok = { firstName: ' Ann ', lastName: 'Lee', email: 'Ann@Example.com', phone: '(949) 555-0142' };
  const p = parseCardLead(ok);
  assert.equal(p.ok, true);
  assert.equal(p.lead.firstName, 'Ann');
  assert.equal(p.lead.email, 'ann@example.com');
  for (const bad of [{ firstName: '' }, { lastName: '' }, { email: 'nope' }, { phone: '123' }, { phone: undefined }]) assert.equal(parseCardLead({ ...ok, ...bad }).ok, false);
});

const crmStub = (over = {}) => {
  const calls = [];
  const rec = (name, ret) => async (...a) => (calls.push([name, ...a]), typeof ret === 'function' ? ret(...a) : ret);
  return { calls, crm: { createContact: rec('createContact', { id: 'c1' }), addContactTags: rec('tags', {}), addContactNote: rec('note', {}), listContactNotes: rec('notes', []), listAppointments: rec('appts', []), listOpenOpportunities: rec('open', []), createOpportunity: rec('create', {}), moveOpportunity: rec('move', {}), sendEmail: rec('email', undefined), ...over } };
};
const wire = (crm) => {
  const alert = load('../src/lib/host-alert.ts', { '@/lib/booking/crm-api': crm });
  const deals = load('../src/lib/pipeline/deals.ts', { '@/lib/booking/crm-api': crm, './stages': stages });
  const base = { '@/lib/booking/crm-api': crm, '@/lib/host-alert': alert, './deals': deals, './stages': stages };
  return {
    save: load('../src/lib/pipeline/save-card-lead.ts', base).saveCardLead,
    outcomes: load('../src/lib/pipeline/outcomes.ts', { ...base, '@/lib/booking/config': { calendars: { s: { name: '1:1 Strategy Session', calendarId: 'cal', timezone: 'America/Los_Angeles' } } } }).recordOutcomes,
  };
};
const lead = { firstName: 'Ann', lastName: '<b>Lee', email: 'ann@example.com', phone: '9495550142', address: '' };

test('card lead: contact, deal without a value, and one escaped email that goes only to Hamilton', async () => {
  const { calls, crm } = crmStub();
  const r = await wire(crm).save(lead);
  assert.equal(r.deal, 'created');
  const deal = calls.find((c) => c[0] === 'create')[1];
  assert.equal(deal.stageId, STAGE.newLead);
  assert.equal('value' in deal, false);
  const mails = calls.filter((c) => c[0] === 'email').map((c) => c[1]);
  assert.equal(mails.length, 1);
  assert.equal(mails[0].to, 'hpintojr@gmail.com');
  assert.equal(mails[0].html.includes('<b>Lee'), false);
});
test('card lead: a failed deal or alert never loses the sign-up, and the alert says so', async () => {
  const boom = async () => { throw new Error('down'); };
  let mail;
  const a = crmStub({ listOpenOpportunities: boom, sendEmail: async (m) => { mail = m; } });
  assert.equal((await wire(a.crm).save(lead)).deal, 'failed');
  assert.match(mail.text, /Not created, please check the CRM/);
  const b = crmStub({ sendEmail: boom });
  assert.equal((await wire(b.crm).save(lead)).alerted, false);
});
test('outcomes: completed moves the deal, no-show tags the contact, the guest is never emailed', async () => {
  const now = Date.parse('2027-01-10T00:00:00Z');
  const appt = (id, status) => ({ id, status, contactId: `c-${id}`, startTime: '2027-01-08T20:00:00Z', contact: { firstName: 'Ann', email: 'ann@example.com' } });
  const { calls, crm } = crmStub({
    listAppointments: async () => [appt('a', 'completed'), appt('b', 'no_show'), appt('c', 'scheduled')],
    listOpenOpportunities: async (contactId) => [{ id: 'd1', contactId, pipelineId: PIPELINE_ID, stageId: STAGE.booked }],
  });
  const r = await wire(crm).outcomes(now);
  same(r.map((x) => [x.appointmentId, x.status]), [['a', 'completed'], ['b', 'no_show']]);
  same(calls.filter((c) => c[0] === 'move'), [['move', 'd1', STAGE.completed]]);
  same(calls.filter((c) => c[0] === 'tags'), [['tags', 'c-b', ['discovery-no-show']]]);
  assert.ok(calls.filter((c) => c[0] === 'email').every((c) => c[1].to === 'hpintojr@gmail.com'));
});

test('website note: Hamilton is emailed after delivery, and a failed alert does not show an error', async () => {
  const data = () => { const d = new FormData(); for (const [k, v] of Object.entries({ name: 'Ann Lee', email: 'ann@example.com', message: 'Please call me about CRM.', topic: 'Consulting', page: 'contact' })) d.set(k, v); return d; };
  const env = { CRM_WEBHOOK_URL: 'https://crm.example.test/intake', CRM_WEBHOOK_SECRET: 's', CRM_BOOKING_API_KEY: 'k' };
  const seen = [];
  const good = load('../src/app/actions/lead.ts', { '@/lib/host-alert': { alertHost: async (o) => seen.push(o) } }, env);
  assert.equal((await good.submitLead({}, data())).status, 'success');
  assert.equal(seen.length, 1);
  assert.match(seen[0].subject, /Ann Lee/);
  const bad = load('../src/app/actions/lead.ts', { '@/lib/host-alert': { alertHost: async () => { throw new Error('down'); } } }, env);
  assert.equal((await bad.submitLead({}, data())).status, 'success');
});

test('website note: when the CRM webhook fails, the message is saved directly, and only then counts as sent', async () => {
  const data = () => { const d = new FormData(); for (const [k, v] of Object.entries({ name: 'Ann Lee', email: 'ann@example.com', message: 'Please call me about CRM.', topic: 'Other', page: 'contact' })) d.set(k, v); return d; };
  const env = { CRM_WEBHOOK_URL: 'https://crm.example.test/intake', CRM_WEBHOOK_SECRET: 's', CRM_BOOKING_API_KEY: 'k' };
  const run = async (over) => {
    const { calls, crm } = crmStub(over);
    const deals = load('../src/lib/pipeline/deals.ts', { '@/lib/booking/crm-api': crm, './stages': stages });
    const note = load('../src/lib/pipeline/save-note-lead.ts', { '@/lib/booking/crm-api': crm, './deals': deals });
    const alerts = [];
    const lead = load('../src/app/actions/lead.ts', { webhookOk: false, '@/lib/pipeline/save-note-lead': note, '@/lib/host-alert': { alertHost: async (o) => alerts.push(o) } }, env);
    return { calls, alerts, status: (await lead.submitLead({}, data())).status };
  };
  const ok = await run();
  assert.equal(ok.status, 'success');
  assert.equal(ok.alerts.length, 1);
  assert.match(ok.calls.find((c) => c[0] === 'note')[2], /Please call me about CRM/);
  assert.equal(ok.calls.find((c) => c[0] === 'create')[1].stageId, STAGE.newLead);
  const lost = await run({ addContactNote: async () => { throw new Error('down'); } });
  assert.equal(lost.status, 'error');
  assert.equal(lost.alerts.length, 0);
});

test('moving a deal: a reply that leaves the deal in place does not count, and the next way is tried', async () => {
  const run = async (moves) => {
    const seen = [];
    const source = readFileSync(new URL('../src/lib/booking/crm-api.ts', import.meta.url), 'utf8');
    const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const exports = {};
    const fetch = async (url, init) => {
      seen.push(init.method);
      const stageId = moves === init.method ? JSON.parse(init.body).stageId : 'old';
      return { status: 200, ok: true, text: async () => JSON.stringify({ data: { id: 'd1', stageId } }) };
    };
    vm.runInNewContext(compiled, { exports, require: () => ({ asciiHtml: (x) => x }), process: { env: { CRM_BOOKING_API_KEY: 'k', CRM_BOOKING_API_URL: 'https://crm.example.test' } }, console, fetch });
    return { seen, result: await exports.moveOpportunity('d1', 'new').then(() => 'moved', () => 'failed') };
  };
  same(await run('POST'), { seen: ['POST'], result: 'moved' });
  same(await run('PATCH'), { seen: ['POST', 'PUT', 'PATCH'], result: 'moved' });
  assert.equal((await run('none')).result, 'failed');
});
