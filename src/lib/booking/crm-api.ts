/**
 * Server-only client for the Sulus CRM REST API (v1), Hamilton Pinto sub-account key, used by the native booking flow.
 *
 * Env:
 *   CRM_BOOKING_API_KEY  Hamilton Pinto sub-account location API key (sk_live_...) with contacts, calendars and conversations scopes. Never the Mercury CRM key.
 *   CRM_BOOKING_API_URL  optional, defaults to the CRM's REST base
 *
 * A few routes have more than one known spelling across CRM releases, so each call lists its
 * candidates and remembers the first one that is not a 404/405 for the life of the server.
 */
import { asciiHtml } from "@/lib/email-html";

const BASE = (process.env.CRM_BOOKING_API_URL ?? "https://neat-platypus-153.convex.site/api/v1").replace(/\/$/, "");

export class CrmError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function crmConfigured() {
  return !!process.env.CRM_BOOKING_API_KEY;
}

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
type Candidate = { method: Method; path: string; body?: unknown };

const resolved = new Map<string, number>();

/** The CRM limits bursts of calls. A 429 means it did nothing with the call, so wait and send it again. */
async function patientFetch(url: string, init: RequestInit) {
  for (let i = 1; ; i++) {
    const res = await fetch(url, init);
    if (res.status !== 429 || i > 3) return res;
    await new Promise((r) => setTimeout(r, 3000 * i));
  }
}

async function call<T = unknown>(op: string, candidates: Candidate[], envelope = false): Promise<T> {
  const key = process.env.CRM_BOOKING_API_KEY;
  if (!key) throw new CrmError(503, "CRM_BOOKING_API_KEY is not set");
  const start = resolved.get(op) ?? 0;
  const order = [...candidates.slice(start), ...candidates.slice(0, start)];
  let last: CrmError | null = null;
  for (const c of order) {
    const res = await patientFetch(`${BASE}${c.path}`, {
      method: c.method,
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
        ...(c.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: c.body !== undefined ? JSON.stringify(c.body) : undefined,
      cache: "no-store",
    });
    const text = await res.text();
    if (res.status === 404 && /no matching routes|not found/i.test(text) && !/appointment not found|contact not found/i.test(text)) {
      last = new CrmError(404, `${c.method} ${c.path}: ${text.slice(0, 200)}`);
      continue;
    }
    if (res.status === 405) {
      last = new CrmError(405, `${c.method} ${c.path}: method not allowed`);
      continue;
    }
    if (!res.ok) throw new CrmError(res.status, `${op} ${c.method} ${c.path} → ${res.status}: ${text.slice(0, 300)}`);
    resolved.set(op, candidates.indexOf(c));
    if (!text) return {} as T;
    const json = JSON.parse(text);
    if (envelope) return json as T;
    return (json && typeof json === "object" && "data" in json ? json.data : json) as T;
  }
  throw last ?? new CrmError(500, `${op}: no route`);
}

const q = (o: Record<string, string | number | undefined>) =>
  "?" + Object.entries(o).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&");

export type Slot = { start: string; end: string };

export async function getAvailability(appointmentTypeId: string, date: string): Promise<Slot[]> {
  const qs = q({ appointmentTypeId, date });
  const data = await call<Slot[] | { slots: Slot[] }>("availability", [
    { method: "GET", path: `/calendars/availability${qs}` },
    { method: "GET", path: `/calendars/types/${appointmentTypeId}/availability${q({ date })}` },
    { method: "GET", path: `/calendars/slots${qs}` },
    { method: "GET", path: `/calendars/free-slots${qs}` },
  ]);
  return Array.isArray(data) ? data : data?.slots ?? [];
}

export type CreatedAppointment = { appointmentId: string; startTime: number; endTime: number; title?: string };

export async function createAppointment(body: {
  appointmentTypeId: string;
  startTime: number;
  endTime: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  notes?: string;
  formData?: Record<string, string>;
}): Promise<CreatedAppointment> {
  return call<CreatedAppointment>("createAppointment", [
    { method: "POST", path: `/calendars/appointments`, body },
    { method: "POST", path: `/calendars/book`, body },
    { method: "POST", path: `/calendars/types/${body.appointmentTypeId}/book`, body },
  ]);
}

export type Appointment = {
  id: string;
  appointmentTypeId: string;
  calendarId: string;
  contactId: string;
  contact?: { id: string; email?: string | null; firstName?: string | null; lastName?: string | null; phone?: string | null };
  startTime: string;
  endTime: string;
  status: string;
  notes?: string | null;
  title?: string;
};

export async function getAppointment(id: string): Promise<Appointment> {
  return call<Appointment>("getAppointment", [
    { method: "GET", path: `/calendars/appointments/${id}` },
    { method: "GET", path: `/appointments/${id}` },
  ]);
}

export async function listAppointments(o: { calendarId: string; startDate: number; endDate: number; status?: string }): Promise<Appointment[]> {
  const qs = q({ calendarId: o.calendarId, startDate: o.startDate, endDate: o.endDate, status: o.status, limit: 100 });
  const data = await call<Appointment[]>("listAppointments", [
    { method: "GET", path: `/calendars/appointments${qs}` },
    { method: "GET", path: `/calendars/events${qs}` },
  ]);
  return Array.isArray(data) ? data : [];
}

export async function rescheduleAppointment(id: string, startTime: number, endTime: number) {
  const body = { startTime, endTime, notifyAttendees: false };
  return call("updateAppointment", [
    { method: "PATCH", path: `/calendars/appointments/${id}`, body },
    { method: "PUT", path: `/calendars/appointments/${id}`, body },
    { method: "PATCH", path: `/appointments/${id}`, body },
  ]);
}

export async function updateAppointmentNotes(id: string, notes: string) {
  const body = { notes };
  return call("updateAppointment", [
    { method: "PATCH", path: `/calendars/appointments/${id}`, body },
    { method: "PUT", path: `/calendars/appointments/${id}`, body },
    { method: "PATCH", path: `/appointments/${id}`, body },
  ]);
}

export async function cancelAppointment(id: string, reason: string) {
  return call("cancelAppointment", [
    { method: "DELETE", path: `/calendars/appointments/${id}${q({ reason })}`, body: { reason } },
    { method: "POST", path: `/calendars/appointments/${id}/cancel`, body: { reason } },
    { method: "DELETE", path: `/appointments/${id}`, body: { reason } },
  ]);
}

export type Contact = {
  id: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  company?: string | null;
  tags?: string[];
  customFields?: Record<string, unknown> | null;
  deletedAt?: string | number | null;
};

/** Everyone with a tag (the CRM returns 100 per page) */
export async function listContactsByTag(tag: string): Promise<Contact[]> {
  type Page = { data?: Contact[]; meta?: { cursor?: string | null; hasMore?: boolean } };
  const all: Contact[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 20; page++) {
    const res = await call<Page>("listContacts", [{ method: "GET", path: `/contacts${q({ tags: tag, limit: 100, cursor })}` }], true);
    if (Array.isArray(res?.data)) all.push(...res.data);
    cursor = res?.meta?.hasMore ? (res.meta.cursor ?? undefined) : undefined;
    if (!cursor) break;
  }
  return all;
}

/** Contacts that submitted a form since a moment (newest 100 submissions) */
export async function listFormContactIds(formId: string, since: number): Promise<string[]> {
  type Sub = { contactId?: string | null; submittedAt: string | number };
  try {
    const data = await call<Sub[]>("formSubmissions", [
      { method: "GET", path: `/forms/${formId}/submissions${q({ limit: 100 })}` },
      { method: "GET", path: `/form-submissions${q({ formId, limit: 100 })}` },
    ]);
    if (!Array.isArray(data)) return [];
    return data.filter((s) => s.contactId && new Date(s.submittedAt).getTime() >= since).map((s) => s.contactId!);
  } catch (err) {
    // Key without the forms scope: fall back to contacts the form created
    console.warn("[crm] form submissions unavailable, using contacts by source form:", String(err));
    const data = await call<(Contact & { sourceFormId?: string | null })[]>("formContacts", [
      { method: "GET", path: `/contacts${q({ createdAfter: since, limit: 100 })}` },
    ]);
    return Array.isArray(data) ? data.filter((c) => c.sourceFormId === formId).map((c) => c.id) : [];
  }
}

/** Plain transactional email, not tied to a contact */
export async function sendEmail(o: { to: string; subject: string; html: string; text: string }) {
  await call("sendEmail", [{ method: "POST", path: `/emails/send`, body: { to: [o.to], subject: o.subject, bodyHtml: asciiHtml(o.html), bodyText: o.text } }]);
}

/** Exact email lookup. Returns null when nobody has that email. */
export async function findContactByEmail(email: string): Promise<Contact | null> {
  const data = await call<Contact[]>("findContactByEmail", [{ method: "GET", path: `/contacts${q({ email, limit: 1 })}` }]);
  return Array.isArray(data) && data[0] ? data[0] : null;
}

export async function getContact(id: string): Promise<Contact> {
  return call<Contact>("getContact", [{ method: "GET", path: `/contacts/${id}` }]);
}

export async function updateContact(id: string, body: Record<string, unknown>) {
  return call("updateContact", [
    { method: "PATCH", path: `/contacts/${id}`, body },
    { method: "PUT", path: `/contacts/${id}`, body },
  ]);
}

/**
 * Adds tags without removing any. PATCH /contacts/{id} with `tags` REPLACES the whole list, so the
 * current tags are read first and the union is written back. (Dec 20, 2026: the old fallback sent
 * only the new tags and wiped every other tag on the contact.)
 */
export async function addContactTags(id: string, tags: string[]) {
  const current = (await getContact(id)).tags ?? [];
  const merged = [...new Set([...current, ...tags])];
  if (merged.length === current.length) return {};
  return updateContact(id, { tags: merged });
}

type Note = { id: string; content?: string; body?: string };

export async function listContactNotes(id: string): Promise<Note[]> {
  const data = await call<Note[]>("listNotes", [{ method: "GET", path: `/contacts/${id}/notes` }]);
  return Array.isArray(data) ? data : [];
}

export async function addContactNote(id: string, content: string) {
  return call("addNote", [{ method: "POST", path: `/contacts/${id}/notes`, body: { content } }]);
}

/**
 * Email the contact from the location's sender. Sent inside the contact's email conversation so it
 * shows on their CRM record; falls back to the plain transactional route if that fails.
 */
export async function sendContactEmail(o: { contactId: string; to: string; subject: string; html: string; text: string }) {
  try {
    const conv = await call<{ id?: string; conversationId?: string; conversation?: { id: string } }>("openConversation", [
      { method: "POST", path: `/conversations`, body: { contactId: o.contactId, channel: "email", subject: o.subject } },
    ]);
    const convId = conv?.id ?? conv?.conversationId ?? conv?.conversation?.id;
    if (!convId) throw new CrmError(500, "no conversation id");
    const body = { channel: "email", toAddress: o.to, subject: o.subject, bodyText: o.text, bodyHtml: asciiHtml(o.html), confirm: true };
    await call("sendMessage", [
      { method: "POST", path: `/conversations/${convId}/messages`, body },
      { method: "POST", path: `/conversations/${convId}/send`, body },
    ]);
    return { via: "conversation" as const };
  } catch (err) {
    console.warn("[booking] conversation email failed, using transactional send:", String(err));
    await call("sendEmail", [{ method: "POST", path: `/emails/send`, body: { to: [o.to], subject: o.subject, bodyHtml: asciiHtml(o.html), bodyText: o.text } }]);
    return { via: "transactional" as const };
  }
}

/**
 * Creates a contact. When the email already exists the CRM merges into that contact instead
 * (tags are unioned, empty fields are filled, custom fields are set), so this is an upsert by email.
 */
export async function createContact(body: {
  firstName: string;
  lastName?: string;
  email: string;
  phone?: string;
  company?: string;
  source?: string;
  tags?: string[];
  customFields?: Record<string, string | number | boolean>;
}): Promise<Contact & { merged?: boolean }> {
  return call("createContact", [{ method: "POST", path: `/contacts`, body }]);
}

export type Opportunity = { id: string; contactId: string; pipelineId: string; stageId: string; status?: string; tags?: string[] };

/** Ensures one open deal for the contact on the pipeline: updates it if it exists, creates it otherwise */
export async function upsertOpportunity(body: {
  pipelineId: string;
  stageId: string;
  contactId: string;
  name: string;
  value?: number;
  source?: string;
  tags?: string[];
}): Promise<Opportunity> {
  return call("upsertOpportunity", [
    { method: "POST", path: `/opportunities/upsert`, body },
    { method: "PUT", path: `/opportunities/upsert`, body },
  ]);
}

export async function listOpenOpportunities(contactId: string, pipelineId: string): Promise<Opportunity[]> {
  const data = await call<Opportunity[]>("listOpportunities", [
    { method: "GET", path: `/opportunities${q({ contactId, pipelineId, status: "open", limit: 20 })}` },
  ]);
  return Array.isArray(data) ? data : [];
}

export async function createOpportunity(body: Parameters<typeof upsertOpportunity>[0]): Promise<Opportunity> {
  return call("createOpportunity", [{ method: "POST", path: `/opportunities`, body }]);
}

/**
 * Moves a deal to another stage of its pipeline. Seen live on Dec 24, 2026: PATCH /opportunities/{id}/stage
 * answers 200 and returns the deal unmoved, so each way is checked against the stage the CRM returns.
 */
export async function moveOpportunity(id: string, stageId: string) {
  const ways: Candidate[] = [
    { method: "POST", path: `/opportunities/${id}/stage`, body: { stageId } },
    { method: "PUT", path: `/opportunities/${id}/stage`, body: { stageId } },
    { method: "PATCH", path: `/opportunities/${id}`, body: { stageId } },
  ];
  const tried: string[] = [];
  for (const way of ways) {
    try {
      const deal = await call<Partial<Opportunity>>(`moveOpportunity ${way.method}`, [way]);
      if (deal?.stageId === stageId) return deal;
      tried.push(`${way.method}: accepted but not moved`);
    } catch (err) {
      tried.push(`${way.method}: ${err instanceof CrmError ? err.status : String(err)}`);
    }
  }
  throw new CrmError(502, `Deal ${id} did not move to ${stageId} (${tried.join(", ")})`);
}
