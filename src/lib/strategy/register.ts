/**
 * Registers someone for the upcoming Strategy Session from the form on /strategy. The five profile questions
 * are saved exactly as on /member-profile; registering adds the session tags and sends the confirmation.
 */
import * as crm from "@/lib/booking/crm-api";
import type { Profile } from "@/lib/member-profile/questions";
import { saveProfile } from "@/lib/member-profile/submit";
import { COHORT } from "./plan";
import { confirmRegistration, plan } from "./send";

export async function register(profile: Profile, phone: string) {
  // The confirmation carries the thank-you line, so one action gives one email
  const { contactId } = await saveProfile(profile, "hamiltonpinto.com/strategy", { thankYou: false });
  if (phone) await crm.updateContact(contactId, { phone }).catch((e) => console.warn("[strategy] phone:", String(e)));
  await crm.addContactTags(contactId, [plan.registered, COHORT]);
  // The seat is saved by now. If this fails, the scheduled run sends the confirmation.
  await confirmRegistration(contactId).catch((e) => console.error("[strategy] confirmation failed", contactId, String(e)));
}
