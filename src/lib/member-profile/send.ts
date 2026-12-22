/**
 * Sends the Member Profile emails from the Hamilton Pinto account. schedule.ts holds the switches and dates.
 * Requests go to the Monday cohort only, and stop for a person as soon as they have profile-complete.
 * Each send is recorded as a tag first, so nothing goes out twice.
 */
import { site } from "@/config/site";
import * as crm from "@/lib/booking/crm-api";
import { blocked } from "@/lib/feedback/send";
import { render, requests, thanks } from "./emails";
import { COHORT_TAG, COMPLETE_TAG, REQUESTS_START, THANKS_APPROVED, THANKS_TAG, dueWave, needsWave, peopleToAsk } from "./schedule";

/** Stop early enough that a run is never cut off between recording a tag and sending */
const RUN_BUDGET = 200_000;

export const PROFILE_URL = `${site.url}/member-profile`;

/** Adds the tag, sends, and puts the tags back if the send fails */
async function sendOnce(c: crm.Contact, tag: string, mail: { subject: string; html: string; text: string }) {
  const before = c.tags ?? [];
  await crm.updateContact(c.id, { tags: [...new Set([...before, tag])] });
  try {
    await crm.sendEmail({ to: c.email!, ...mail });
  } catch (err) {
    await crm.updateContact(c.id, { tags: before }).catch(() => {});
    throw err;
  }
}

/** One thank-you per person, however many times they update their profile */
export async function sendThanks(contactId: string, approved = THANKS_APPROVED) {
  if (!approved) return;
  const c = await crm.getContact(contactId);
  if (blocked(c) || (c.tags ?? []).includes(THANKS_TAG)) return;
  await sendOnce(c, THANKS_TAG, render(thanks, "", PROFILE_URL));
}

async function run(now: number, start: string | null) {
  const report = { wave: "", sent: 0, skipped: 0, failed: 0 };
  const wave = dueWave(now, start);
  if (!wave) return report;
  report.wave = wave.id;
  const needs = (c: crm.Contact) => !blocked(c) && needsWave(c.tags ?? [], wave);
  const began = Date.now();
  for (const row of peopleToAsk(await crm.listContactsByTag(COHORT_TAG), await crm.listContactsByTag(COMPLETE_TAG))) {
    if (Date.now() - began > RUN_BUDGET) break; // the next run carries on
    try {
      // Fresh copy, so someone who just finished the form, or an overlapping run, is skipped
      const c = needs(row) ? await crm.getContact(row.id) : null;
      if (!c || !needs(c)) {
        report.skipped++;
        continue;
      }
      await sendOnce(c, wave.tag, render(requests[wave.id], c.firstName ?? "", PROFILE_URL));
      report.sent++;
    } catch (err) {
      report.failed++;
      console.error("[member-profile] email failed", row.id, String(err));
    }
  }
  return report;
}

let current: ReturnType<typeof run> | null = null;

/** One run at a time per server; a call during a run gets that run's result */
export function sendProfileRequests(now = Date.now(), start = REQUESTS_START) {
  current ??= run(now, start).finally(() => {
    current = null;
  });
  return current;
}
