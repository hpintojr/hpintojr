/**
 * Saves a website note straight to the Hamilton Pinto CRM sub-account when the CRM's inbound
 * webhook turns it away, so the message is never lost. Same result as the webhook workflow
 * (contact, New Lead deal, note), without its thank-you email.
 */
import * as crm from "@/lib/booking/crm-api";
import { syncDeal } from "./deals";

export type NoteLead = { firstName: string; lastName: string; email: string; phone: string; company: string; topic: string; message: string; source: string };

export async function saveNoteLead(l: NoteLead) {
  const tags = ["HP website contact"];
  const contact = await crm.createContact({
    firstName: l.firstName,
    ...(l.lastName ? { lastName: l.lastName } : {}),
    email: l.email,
    ...(l.phone ? { phone: l.phone } : {}),
    ...(l.company ? { company: l.company } : {}),
    source: l.source,
    tags,
  });
  // The note is the message itself, so a failure here counts as not saved
  await crm.addContactNote(contact.id, ["Website inquiry", `Source: ${l.source}`, `Inquiry type: ${l.topic}`, l.company && `Company: ${l.company}`, `Message: ${l.message}`].filter(Boolean).join("\n"));
  await crm.addContactTags(contact.id, tags).catch((e) => console.warn("[note] tags:", String(e)));
  await syncDeal("lead", { contactId: contact.id, name: `${`${l.firstName} ${l.lastName}`.trim()} - ${l.source}`, source: l.source });
}
